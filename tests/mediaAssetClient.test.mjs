import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isCanonicalSurfaceEnabled,
  uploadViaCanonicalLifecycle,
} from '../src/lib/mediaAssetClient.js';
import { uploadMediaWithSurfaceFlag } from '../src/lib/callerMediaUploadAdapters.js';

test('A3 frontend surface flags default to false', () => {
  assert.equal(isCanonicalSurfaceEnabled('notes', {}), false);
  assert.equal(isCanonicalSurfaceEnabled('chat', {}), false);
  assert.equal(isCanonicalSurfaceEnabled('posts', {}), false);
  assert.equal(isCanonicalSurfaceEnabled('stories', {}), false);
  assert.equal(
    isCanonicalSurfaceEnabled('notes', { NEXT_PUBLIC_MEDIA_A3_NOTES: 'true' }),
    true,
  );
});

test('uploadViaCanonicalLifecycle initiates with Idempotency-Key, puts bytes, completes, polls VERIFIED, and returns authorized deliveryPath', async () => {
  const calls = [];
  const apiClient = {
    async post(url, body, config) {
      calls.push({ method: 'POST', url, body, config });
      if (url === '/assets/uploads') {
        return {
          data: {
            uploadId: 'up-web-1',
            transferMode: 'single',
            uploadUrl: 'https://s3.test/put-url',
            requiredHeaders: { 'Content-Type': 'application/pdf' },
          },
        };
      }
      if (url === '/assets/uploads/up-web-1/complete') {
        return { data: { uploadId: 'up-web-1', status: 'VERIFYING' } };
      }
      throw new Error(`Unexpected POST ${url}`);
    },
    async get(url) {
      calls.push({ method: 'GET', url });
      return {
        data: {
          uploadId: 'up-web-1',
          status: 'VERIFIED',
          asset: { assetId: 'asset-web-1', visibility: 'private' },
        },
      };
    },
  };

  const progressValues = [];
  const fakeFile = new Blob(['%PDF-1.7\n%%EOF\n'], { type: 'application/pdf' });
  Object.defineProperty(fakeFile, 'name', { value: 'lecture.pdf' });

  const result = await uploadViaCanonicalLifecycle({
    apiClient,
    file: fakeFile,
    purpose: 'course_material',
    idempotencyKey: 'web-idem-1',
    pollIntervalMs: 1,
    onProgress: (pct) => progressValues.push(pct),
    putTransport: async ({ onProgress }) => {
      onProgress(fakeFile.size, fakeFile.size);
      return { etag: '"etag-1"' };
    },
  });

  assert.equal(result.assetId, 'asset-web-1');
  assert.equal(result.status, 'VERIFIED');
  assert.equal(result.visibility, 'private');
  assert.equal(result.deliveryPath, '/api/v1/files/asset-web-1/content');
  assert.equal(calls[0].config.headers['Idempotency-Key'], 'web-idem-1');
  assert.equal(progressValues[progressValues.length - 1], 100);
});

test('uploadViaCanonicalLifecycle throws if server rejects asset during verification', async () => {
  const apiClient = {
    async post(url) {
      if (url === '/assets/uploads') {
        return {
          data: {
            uploadId: 'up-bad-1',
            transferMode: 'single',
            uploadUrl: 'https://s3.test/put-url',
          },
        };
      }
      return { data: { uploadId: 'up-bad-1', status: 'REJECTED' } };
    },
    async get() {
      return { data: { status: 'REJECTED' } };
    },
  };

  const fakeFile = new Blob(['bad'], { type: 'application/pdf' });
  Object.defineProperty(fakeFile, 'name', { value: 'bad.pdf' });

  await assert.rejects(
    () =>
      uploadViaCanonicalLifecycle({
        apiClient,
        file: fakeFile,
        purpose: 'course_material',
        pollIntervalMs: 1,
        putTransport: async () => ({ etag: '"e1"' }),
      }),
    /Asset verification did not complete \(REJECTED\)/,
  );
});

test('uploadMediaWithSurfaceFlag falls back to legacy /upload/media when flag is false', async () => {
  let postedUrl = null;
  const apiClient = {
    async post(url) {
      postedUrl = url;
      return { data: { url: 'https://cdn.example.test/legacy.png' } };
    },
  };
  const res = await uploadMediaWithSurfaceFlag({
    apiClient,
    surface: 'chat',
    purpose: 'chat_attachment',
    file: new Blob(['img'], { type: 'image/png' }),
    legacyFolder: 'chat',
  });
  assert.equal(postedUrl, '/upload/media');
  assert.equal(res.url, 'https://cdn.example.test/legacy.png');
});

// ── Direct video chunking (flag off by default, resumable multipart) ───────

import {
  isDirectVideoChunkingEnabled,
  uploadVideoDirect,
  cancelDirectUpload,
  directUploadFingerprint,
  loadPersistedDirectUpload,
  savePersistedDirectUpload,
  listPersistedDirectUploads,
  isVideoFile,
  VIDEO_PURPOSE_BY_SURFACE,
} from '../src/lib/mediaAssetClient.js';

function memoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function videoFile(size = 40, name = 'clip.mp4') {
  const f = new Blob([new Uint8Array(size)], { type: 'video/mp4' });
  Object.defineProperty(f, 'name', { value: name });
  Object.defineProperty(f, 'lastModified', { value: 123456 });
  return f;
}

// Multipart fake backend: 40-byte file, 10-byte parts => 4 parts.
function multipartApi({ failPartsOnce = new Set(), calls = [] } = {}) {
  const failed = new Set();
  return {
    calls,
    async post(url, body, config) {
      calls.push({ url, body, config });
      if (url === '/assets/uploads') {
        return { data: { uploadId: 'up-mp-1', transferMode: 'multipart', partSize: 10, partCount: 4, status: 'INITIATED' } };
      }
      if (url === '/assets/uploads/up-mp-1/parts') {
        return { data: { parts: body.partNumbers.map((pn) => ({ partNumber: pn, uploadUrl: `https://s3.test/part-${pn}` })) } };
      }
      if (url === '/assets/uploads/up-mp-1/complete') {
        return { data: { uploadId: 'up-mp-1', status: 'VERIFIED', asset: { assetId: 'asset-mp-1', visibility: 'private' } } };
      }
      throw new Error(`Unexpected POST ${url}`);
    },
    async get() { return { data: { status: 'VERIFIED', asset: { assetId: 'asset-mp-1' } } }; },
    async delete(url) { calls.push({ url, method: 'DELETE' }); return { data: { status: 'ABORTED' } }; },
    putTransport: async ({ url, blob, onProgress }) => {
      const pn = Number(url.split('-').pop());
      calls.push({ url, method: 'PUT', pn });
      if (failPartsOnce.has(pn) && !failed.has(pn)) {
        failed.add(pn);
        const err = new Error('S3 upload failed with HTTP 503');
        err.status = 503;
        throw err;
      }
      onProgress(blob.size, blob.size);
      return { etag: `"etag-${pn}"` };
    },
  };
}

test('direct video chunking flag defaults OFF and purposes map per surface', () => {
  assert.equal(isDirectVideoChunkingEnabled({}), false);
  assert.equal(isDirectVideoChunkingEnabled({ NEXT_PUBLIC_MEDIA_DIRECT_VIDEO_CHUNKING: 'false' }), false);
  assert.equal(isDirectVideoChunkingEnabled({ NEXT_PUBLIC_MEDIA_DIRECT_VIDEO_CHUNKING: 'true' }), true);
  assert.equal(VIDEO_PURPOSE_BY_SURFACE.post, 'post_media');
  assert.equal(VIDEO_PURPOSE_BY_SURFACE.quick, 'video_source');
  assert.equal(VIDEO_PURPOSE_BY_SURFACE.deep, 'video_source');
  assert.equal(isVideoFile(videoFile()), true);
  assert.equal(isVideoFile({ name: 'a.png', type: 'image/png' }), false);
});

test('multipart upload: bounded parts, monotonic progress, complete manifest sorted, state cleared', async () => {
  const storage = memoryStorage();
  const api = multipartApi();
  const pcts = [];
  const result = await uploadVideoDirect({
    apiClient: api, file: videoFile(), surface: 'deep', storage,
    putTransport: api.putTransport, sleep: async () => {}, pollIntervalMs: 1,
    onProgress: (pct) => pcts.push(pct),
  });
  assert.equal(result.assetId, 'asset-mp-1');
  assert.equal(result.transferMode, 'multipart');
  assert.equal(result.resumed, false);
  const complete = api.calls.find((c) => c.url.endsWith('/complete'));
  assert.deepEqual(complete.body.parts.map((p) => p.PartNumber), [1, 2, 3, 4]);
  assert.deepEqual(complete.body.parts.map((p) => p.ETag), ['"etag-1"', '"etag-2"', '"etag-3"', '"etag-4"']);
  assert.equal(api.calls[0].body.purpose, 'video_source');
  for (let i = 1; i < pcts.length; i += 1) assert.ok(pcts[i] >= pcts[i - 1], 'progress monotonic');
  assert.equal(pcts[pcts.length - 1], 100);
  assert.equal(listPersistedDirectUploads(storage).length, 0, 'persisted state cleared on VERIFIED');
});

test('resume: persisted parts are skipped and same idempotency key replays the session', async () => {
  const storage = memoryStorage();
  const file = videoFile();
  const fingerprint = directUploadFingerprint({ purpose: 'post_media', file });
  savePersistedDirectUpload(storage, fingerprint, {
    idempotencyKey: 'resume-key-1', purpose: 'post_media', filename: 'clip.mp4',
    size: 40, uploadId: 'up-mp-1', transferMode: 'multipart', partSize: 10, partCount: 4,
    completedParts: [
      { PartNumber: 1, ETag: '"etag-1"' },
      { PartNumber: 2, ETag: '"etag-2"' },
    ],
    status: 'UPLOADING',
  });
  assert.equal(listPersistedDirectUploads(storage).length, 1);

  const api = multipartApi();
  const result = await uploadVideoDirect({
    apiClient: api, file, surface: 'post', storage,
    putTransport: api.putTransport, sleep: async () => {}, pollIntervalMs: 1,
  });
  assert.equal(result.resumed, true);
  assert.equal(api.calls[0].config.headers['Idempotency-Key'], 'resume-key-1');
  assert.equal(api.calls[0].body.purpose, 'post_media');
  const puts = api.calls.filter((c) => c.method === 'PUT').map((c) => c.pn).sort();
  assert.deepEqual(puts, [3, 4], 'only missing parts are PUT');
  const complete = api.calls.find((c) => c.url.endsWith('/complete'));
  assert.deepEqual(complete.body.parts.map((p) => p.PartNumber), [1, 2, 3, 4]);
});

test('part failure retries with a fresh presign; exhausted retries keep persisted parts', async () => {
  const storage = memoryStorage();
  const api = multipartApi({ failPartsOnce: new Set([2]) });
  const result = await uploadVideoDirect({
    apiClient: api, file: videoFile(), surface: 'quick', storage,
    putTransport: api.putTransport, sleep: async () => {}, pollIntervalMs: 1, concurrency: 1,
  });
  assert.equal(result.status, 'VERIFIED');
  const presignsFor2 = api.calls.filter(
    (c) => c.url.endsWith('/parts') && c.body.partNumbers.includes(2),
  ).length;
  assert.equal(presignsFor2, 2, 'retry re-presigns the part');

  // Exhausted: part 3 always 503 -> throw, parts 1-2 persisted for resume.
  const storage2 = memoryStorage();
  const api2 = multipartApi();
  const alwaysFail3 = async (args) => {
    if (args.url.endsWith('-3')) { const e = new Error('HTTP 503'); e.status = 503; throw e; }
    return api2.putTransport(args);
  };
  await assert.rejects(
    () => uploadVideoDirect({
      apiClient: api2, file: videoFile(), surface: 'quick', storage: storage2,
      putTransport: alwaysFail3, sleep: async () => {}, pollIntervalMs: 1,
      concurrency: 1, maxPartRetries: 1,
    }),
    /503/,
  );
  const fp = directUploadFingerprint({ purpose: 'video_source', file: videoFile() });
  const saved = loadPersistedDirectUpload(storage2, fp);
  assert.deepEqual(saved.completedParts.map((p) => p.PartNumber), [1, 2]);
});

test('cancel: abort signal stops upload, persisted state kept; cancelDirectUpload DELETEs session and clears', async () => {
  const storage = memoryStorage();
  const api = multipartApi();
  const controller = new AbortController();
  const abortingPut = async (args) => {
    if (args.url.endsWith('-2')) controller.abort();
    return api.putTransport(args);
  };
  await assert.rejects(
    () => uploadVideoDirect({
      apiClient: api, file: videoFile(), surface: 'deep', storage,
      putTransport: abortingPut, sleep: async () => {}, pollIntervalMs: 1,
      concurrency: 1, signal: controller.signal,
    }),
    (err) => err.code === 'UPLOAD_CANCELLED',
  );
  const fp = directUploadFingerprint({ purpose: 'video_source', file: videoFile() });
  assert.ok(loadPersistedDirectUpload(storage, fp), 'resume state survives a pause/cancel-signal');

  const res = await cancelDirectUpload({ apiClient: api, uploadId: 'up-mp-1', storage, fingerprint: fp });
  assert.equal(res.status, 'ABORTED');
  assert.ok(api.calls.some((c) => c.method === 'DELETE' && c.url === '/assets/uploads/up-mp-1'));
  assert.equal(loadPersistedDirectUpload(storage, fp), null);
});

test('closed persisted session regenerates idempotency key exactly once', async () => {
  const storage = memoryStorage();
  const file = videoFile();
  const fp = directUploadFingerprint({ purpose: 'video_source', file });
  savePersistedDirectUpload(storage, fp, {
    idempotencyKey: 'dead-key', purpose: 'video_source', filename: 'clip.mp4', size: 40,
    completedParts: [{ PartNumber: 1, ETag: '"etag-1"' }], status: 'UPLOADING',
  });
  const api = multipartApi();
  const basePost = api.post.bind(api);
  let initiates = 0;
  api.post = async (url, body, config) => {
    if (url === '/assets/uploads') {
      initiates += 1;
      if (config.headers['Idempotency-Key'] === 'dead-key') {
        const err = new Error('closed');
        err.response = { status: 409, data: { error: 'UPLOAD_SESSION_CLOSED' } };
        throw err;
      }
    }
    return basePost(url, body, config);
  };
  const result = await uploadVideoDirect({
    apiClient: api, file, surface: 'deep', storage,
    putTransport: api.putTransport, sleep: async () => {}, pollIntervalMs: 1,
  });
  assert.equal(result.status, 'VERIFIED');
  assert.equal(initiates, 2);
  assert.notEqual(result.idempotencyKey, 'dead-key');
  const puts = api.calls.filter((c) => c.method === 'PUT').map((c) => c.pn).sort();
  assert.deepEqual(puts, [1, 2, 3, 4], 'stale parts from dead session are not trusted');
});

test('missing ETag fails loudly (CORS expose gap), not a silent manifest mismatch', async () => {
  const api = multipartApi();
  await assert.rejects(
    () => uploadVideoDirect({
      apiClient: api, file: videoFile(), surface: 'deep', storage: memoryStorage(),
      putTransport: async () => ({ etag: null }), sleep: async () => {}, pollIntervalMs: 1,
    }),
    /no ETag/,
  );
});
