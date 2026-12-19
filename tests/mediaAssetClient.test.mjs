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
