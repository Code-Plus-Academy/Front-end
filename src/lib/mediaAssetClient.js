'use strict';

// Canonical direct-to-S3 asset upload client.
//
// Flow: initiate session (Idempotency-Key) -> direct S3 PUT (single) or
// multipart part PUTs -> complete -> poll VERIFIED. File bytes never pass
// through the FocusGram API.
//
// Resumability: the session id, idempotency key and every completed
// multipart part (PartNumber + ETag) are persisted in web storage keyed by
// a file fingerprint (purpose + name + size + type + lastModified). After a
// reload / network failure the user re-selects the same file and the upload
// re-initiates the SAME backend session (same Idempotency-Key) and skips
// parts already in S3. Presigned URLs are never persisted (300s TTL).
//
// Backend truth (Back-end assetUploadService, verified 2026-12-27):
// multipart is chosen server-side only at >= 100 MiB (16 MiB parts), video
// purposes cap at 200 MiB, types mp4/quicktime/webm. Below the threshold
// this client does a direct single PUT; retry re-PUTs the whole file.

const SURFACE_FLAG_MAP = Object.freeze({
  notes: 'NEXT_PUBLIC_MEDIA_A3_NOTES',
  chat: 'NEXT_PUBLIC_MEDIA_A3_CHAT',
  posts: 'NEXT_PUBLIC_MEDIA_A3_POSTS',
  stories: 'NEXT_PUBLIC_MEDIA_A3_STORIES',
});

// Master switch for wiring every video surface (Post / Quick Bites /
// Deep Bites) through this client. Default OFF: legacy upload paths run
// unchanged until backend publish-by-assetId + multipart threshold land.
export const DIRECT_VIDEO_CHUNKING_FLAG = 'NEXT_PUBLIC_MEDIA_DIRECT_VIDEO_CHUNKING';

export function isCanonicalSurfaceEnabled(surface, env = typeof process !== 'undefined' ? process.env : {}) {
  const key = SURFACE_FLAG_MAP[surface];
  if (!key || !env) return false;
  return String(env[key] || '').toLowerCase() === 'true';
}

export function isDirectVideoChunkingEnabled(env = typeof process !== 'undefined' ? process.env : {}) {
  if (!env) return false;
  return String(env[DIRECT_VIDEO_CHUNKING_FLAG] || '').toLowerCase() === 'true';
}

// Purpose per creation surface. Both are existing backend PURPOSE_POLICIES
// entries (video types allowed, 200 MiB cap for video content).
export const VIDEO_PURPOSE_BY_SURFACE = Object.freeze({
  post: 'post_media',
  quick: 'video_source',
  deep: 'video_source',
});

export function isVideoFile(file) {
  if (!file) return false;
  if (typeof file.type === 'string' && file.type.startsWith('video/')) return true;
  return /\.(mp4|mov|webm|mkv|m4v)$/i.test(file.name || '');
}

export function generateIdempotencyKey(prefix = 'web') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ── Persisted resume state ──────────────────────────────────────────────────

export const DIRECT_UPLOAD_STORAGE_PREFIX = 'fg:directUpload:v1:';

function fingerprintHash(text) {
  // FNV-1a; only a storage key, not a security boundary.
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export function directUploadFingerprint({ purpose, file }) {
  const identity = [
    purpose || '',
    file?.name || 'upload',
    file?.size || 0,
    file?.type || '',
    file?.lastModified || 0,
  ].join('|');
  return fingerprintHash(identity);
}

function defaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadPersistedDirectUpload(storage, fingerprint) {
  try {
    const raw = storage?.getItem(DIRECT_UPLOAD_STORAGE_PREFIX + fingerprint);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.idempotencyKey) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedDirectUpload(storage, fingerprint, state) {
  try {
    storage?.setItem(
      DIRECT_UPLOAD_STORAGE_PREFIX + fingerprint,
      JSON.stringify({ ...state, fingerprint, updatedAt: Date.now() }),
    );
  } catch { /* storage full / private mode: upload still works, resume degrades */ }
}

export function clearPersistedDirectUpload(storage, fingerprint) {
  try { storage?.removeItem(DIRECT_UPLOAD_STORAGE_PREFIX + fingerprint); } catch { /* noop */ }
}

/** Incomplete uploads left from a previous visit, for a resume hint UI. */
export function listPersistedDirectUploads(storage) {
  const out = [];
  try {
    if (!storage) return out;
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (!key || !key.startsWith(DIRECT_UPLOAD_STORAGE_PREFIX)) continue;
      const parsed = loadPersistedDirectUpload(storage, key.slice(DIRECT_UPLOAD_STORAGE_PREFIX.length));
      if (parsed && parsed.status !== 'VERIFIED') out.push(parsed);
    }
  } catch { /* noop */ }
  return out;
}

// ── Transport ───────────────────────────────────────────────────────────────

function cancelledError() {
  const err = new Error('Upload cancelled');
  err.name = 'AbortError';
  err.code = 'UPLOAD_CANCELLED';
  return err;
}

export function isUploadCancelled(err) {
  return err?.code === 'UPLOAD_CANCELLED' || err?.name === 'AbortError';
}

function throwIfAborted(signal) {
  if (signal?.aborted) throw cancelledError();
}

async function defaultPutTransport({ url, blob, headers, onProgress, signal }) {
  throwIfAborted(signal);
  if (typeof XMLHttpRequest !== 'undefined') {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const onAbort = () => xhr.abort();
      signal?.addEventListener?.('abort', onAbort, { once: true });
      const cleanup = () => signal?.removeEventListener?.('abort', onAbort);
      xhr.open('PUT', url, true);
      Object.entries(headers || {}).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && typeof onProgress === 'function') {
          onProgress(evt.loaded, evt.total);
        }
      };
      xhr.onload = () => {
        cleanup();
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve({
            etag: xhr.getResponseHeader('ETag') || null,
            checksumCrc64Nvme: xhr.getResponseHeader('x-amz-checksum-crc64nvme') || null,
            status: xhr.status,
          });
        } else {
          const err = new Error(`S3 upload failed with HTTP ${xhr.status}`);
          err.status = xhr.status;
          reject(err);
        }
      };
      xhr.onerror = () => { cleanup(); reject(new Error('Network error during S3 upload')); };
      xhr.onabort = () => { cleanup(); reject(cancelledError()); };
      xhr.send(blob);
    });
  }

  const res = await fetch(url, { method: 'PUT', headers, body: blob, signal });
  if (!res.ok) {
    const err = new Error(`S3 upload failed with HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  if (typeof onProgress === 'function') onProgress(blob.size || 0, blob.size || 0);
  return {
    etag: res.headers?.get?.('etag') || null,
    checksumCrc64Nvme: res.headers?.get?.('x-amz-checksum-crc64nvme') || null,
    status: res.status,
  };
}

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sleepAbortable(ms, signal, sleep) {
  throwIfAborted(signal);
  await sleep(ms);
  throwIfAborted(signal);
}

function isRetryable(err) {
  if (isUploadCancelled(err)) return false;
  const status = err?.status || err?.response?.status;
  if (!status) return true; // network error
  return status === 408 || status === 429 || status >= 500;
}

function errorCode(err) {
  return err?.response?.data?.error || err?.code || null;
}

// ── Cancel ──────────────────────────────────────────────────────────────────

/**
 * Terminal cancel: abort the backend session (S3 multipart abort server-side)
 * and drop persisted resume state. Verified assets cannot be cancelled
 * (backend 409) — that error propagates.
 */
export async function cancelDirectUpload({ apiClient, uploadId, storage, fingerprint }) {
  let result = null;
  if (apiClient && uploadId) {
    const res = await apiClient.delete(`/assets/uploads/${uploadId}`);
    result = res?.data || null;
  }
  if (fingerprint) clearPersistedDirectUpload(storage || defaultStorage(), fingerprint);
  return result;
}

// ── Main lifecycle ──────────────────────────────────────────────────────────

/**
 * Uploads a File/Blob through the FocusGram canonical asset lifecycle:
 * initiate -> direct S3 PUT / multipart parts -> complete -> poll VERIFIED.
 *
 * Options beyond the original contract:
 * - signal: AbortSignal; aborting stops in-flight PUTs and throws
 *   UPLOAD_CANCELLED. Persisted state is KEPT so Retry resumes; call
 *   cancelDirectUpload for a terminal cancel.
 * - storage: web-storage-like {getItem,setItem,removeItem} for resume
 *   persistence (defaults to localStorage when available).
 * - concurrency: parallel multipart parts (default 3, clamped 1..6).
 * - maxPartRetries / retryBaseDelayMs: per-part retry with backoff; every
 *   retry re-presigns the part (URLs expire in ~300s).
 * - onProgress(pct, detail): pct is monotonic 0..100; detail carries
 *   {uploadedBytes,totalBytes,completedParts,partCount,transferMode,resumed}.
 *
 * Never constructs public CDN URLs for private assets.
 */
export async function uploadViaCanonicalLifecycle({
  apiClient,
  file,
  purpose,
  idempotencyKey,
  onProgress,
  putTransport = defaultPutTransport,
  pollIntervalMs = 500,
  maxPollAttempts = 30,
  signal,
  storage = defaultStorage(),
  concurrency = 3,
  maxPartRetries = 3,
  retryBaseDelayMs = 1000,
  sleep = defaultSleep,
}) {
  if (!apiClient || !file || !purpose) {
    throw new Error('apiClient, file, and purpose are required');
  }
  throwIfAborted(signal);

  const contentType = file.type || 'application/octet-stream';
  const fingerprint = directUploadFingerprint({ purpose, file });
  const persisted = loadPersistedDirectUpload(storage, fingerprint);
  // A caller-supplied key wins; otherwise resume the persisted session so a
  // reload/retry replays the same backend upload instead of starting over.
  let key = idempotencyKey || persisted?.idempotencyKey || generateIdempotencyKey(purpose);
  const completedByPart = new Map(
    (persisted?.completedParts || [])
      .filter((p) => Number.isInteger(p?.PartNumber) && p?.ETag)
      .map((p) => [p.PartNumber, p]),
  );
  const resumed = completedByPart.size > 0;

  const persist = (patch = {}) => savePersistedDirectUpload(storage, fingerprint, {
    idempotencyKey: key,
    purpose,
    filename: file.name || 'upload',
    size: file.size,
    contentType,
    completedParts: [...completedByPart.values()].sort((a, b) => a.PartNumber - b.PartNumber),
    status: 'UPLOADING',
    ...patch,
  });

  let lastPct = -1;
  const emitProgress = (uploadedBytes, detail = {}) => {
    if (typeof onProgress !== 'function' || !(file.size > 0)) return;
    const pct = Math.min(95, Math.floor((uploadedBytes * 95) / file.size));
    if (pct < lastPct) return; // monotonic: retries never move the bar back
    lastPct = pct;
    onProgress(pct, {
      uploadedBytes: Math.min(uploadedBytes, file.size),
      totalBytes: file.size,
      resumed,
      ...detail,
    });
  };

  const initiate = async () => {
    const initRes = await apiClient.post(
      '/assets/uploads',
      { filename: file.name || 'upload', contentType, size: file.size, purpose },
      { headers: { 'Idempotency-Key': key } },
    );
    return initRes?.data || {};
  };

  let session;
  try {
    session = await initiate();
  } catch (err) {
    // Persisted session expired/aborted/rejected server-side: drop it and
    // start exactly one fresh session under a new idempotency key.
    if (errorCode(err) !== 'UPLOAD_SESSION_CLOSED') throw err;
    clearPersistedDirectUpload(storage, fingerprint);
    completedByPart.clear();
    key = generateIdempotencyKey(purpose);
    session = await initiate();
  }
  throwIfAborted(signal);

  if (session.status === 'VERIFIED' && session.asset?.assetId) {
    clearPersistedDirectUpload(storage, fingerprint);
    if (typeof onProgress === 'function') onProgress(100, { uploadedBytes: file.size, totalBytes: file.size, resumed });
    return {
      assetId: session.asset.assetId,
      uploadId: session.uploadId,
      status: 'VERIFIED',
      visibility: session.asset.visibility || 'private',
      deliveryPath: `/api/v1/files/${session.asset.assetId}/content`,
      idempotencyKey: key,
      fingerprint,
      resumed,
    };
  }
  if (!session.uploadId) throw new Error('Backend did not return an uploadId');

  persist({
    uploadId: session.uploadId,
    transferMode: session.transferMode || 'single',
    partSize: session.partSize || null,
    partCount: session.partCount || null,
    expiresAt: session.expiresAt || null,
  });

  let singleChecksumCrc64Nvme = null;

  if (session.transferMode === 'multipart') {
    const partSize = Number(session.partSize);
    const partCount = Number(session.partCount);
    if (!(partSize > 0) || !(partCount > 0)) {
      throw new Error('Backend multipart session is missing partSize/partCount');
    }
    // Parts persisted from a different geometry cannot be trusted.
    if (persisted?.partSize && Number(persisted.partSize) !== partSize) completedByPart.clear();

    const partBytes = (pn) => Math.min(file.size, pn * partSize) - (pn - 1) * partSize;
    const inFlightLoaded = new Map();
    const uploadedBytesNow = () => {
      let total = 0;
      for (const pn of completedByPart.keys()) total += partBytes(pn);
      for (const [pn, loaded] of inFlightLoaded) {
        if (!completedByPart.has(pn)) total += Math.min(loaded, partBytes(pn));
      }
      return total;
    };
    emitProgress(uploadedBytesNow(), {
      transferMode: 'multipart', completedParts: completedByPart.size, partCount,
    });

    const pending = [];
    for (let pn = 1; pn <= partCount; pn += 1) {
      if (!completedByPart.has(pn)) pending.push(pn);
    }

    const uploadPart = async (pn) => {
      let attempt = 0;
      for (;;) {
        throwIfAborted(signal);
        try {
          // Fresh presign per attempt: part URLs expire in ~300s, and a
          // resumed session's old URLs are long dead.
          const partsRes = await apiClient.post(`/assets/uploads/${session.uploadId}/parts`, {
            partNumbers: [pn],
          });
          const signed = (partsRes?.data?.parts || []).find((p) => p.partNumber === pn);
          if (!signed?.uploadUrl) throw new Error(`Backend did not presign part ${pn}`);
          const byteStart = (pn - 1) * partSize;
          const slice = file.slice(byteStart, Math.min(file.size, byteStart + partSize));
          const putResult = await putTransport({
            url: signed.uploadUrl,
            blob: slice,
            headers: { 'Content-Type': 'application/octet-stream' },
            signal,
            onProgress: (loaded) => {
              inFlightLoaded.set(pn, loaded);
              emitProgress(uploadedBytesNow(), {
                transferMode: 'multipart', completedParts: completedByPart.size, partCount,
              });
            },
          });
          if (!putResult?.etag) {
            // Without an exposed ETag the complete manifest cannot match S3.
            // Almost always bucket CORS missing ExposeHeaders: ETag.
            const err = new Error(`S3 part ${pn} returned no ETag (bucket CORS must expose ETag)`);
            err.code = 'PART_ETAG_MISSING';
            throw err;
          }
          completedByPart.set(pn, {
            PartNumber: pn,
            ETag: putResult.etag,
            ...(putResult.checksumCrc64Nvme ? { ChecksumCRC64NVME: putResult.checksumCrc64Nvme } : {}),
          });
          inFlightLoaded.delete(pn);
          persist({
            uploadId: session.uploadId, transferMode: 'multipart', partSize, partCount,
          });
          emitProgress(uploadedBytesNow(), {
            transferMode: 'multipart', completedParts: completedByPart.size, partCount,
          });
          return;
        } catch (err) {
          inFlightLoaded.delete(pn);
          attempt += 1;
          if (isUploadCancelled(err) || attempt > maxPartRetries || !isRetryable(err)) throw err;
          await sleepAbortable(retryBaseDelayMs * Math.pow(2, attempt - 1), signal, sleep);
        }
      }
    };

    const workers = Math.max(1, Math.min(6, Number(concurrency) || 1));
    let cursor = 0;
    let firstError = null;
    const runWorker = async () => {
      while (cursor < pending.length && !firstError) {
        const pn = pending[cursor];
        cursor += 1;
        try {
          await uploadPart(pn);
        } catch (err) {
          firstError = firstError || err;
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(workers, pending.length) }, runWorker));
    if (firstError) throw firstError; // persisted parts survive for resume
  } else {
    // Direct single PUT (backend threshold: < 100 MiB). Retry re-initiates
    // the same session for a fresh presigned URL and re-PUTs the file.
    let attempt = 0;
    let current = session;
    for (;;) {
      throwIfAborted(signal);
      try {
        if (!current.uploadUrl) throw new Error('Backend did not return a presigned uploadUrl');
        const putResult = await putTransport({
          url: current.uploadUrl,
          blob: file,
          headers: { ...(current.requiredHeaders || {}), 'Content-Type': contentType },
          signal,
          onProgress: (loaded) => emitProgress(loaded, { transferMode: 'single' }),
        });
        singleChecksumCrc64Nvme = putResult?.checksumCrc64Nvme || null;
        break;
      } catch (err) {
        // If-None-Match: * — a previous PUT landed but its response was
        // lost; the object exists, so completion can verify it.
        if (err?.status === 412) break;
        attempt += 1;
        if (isUploadCancelled(err) || attempt > maxPartRetries || !isRetryable(err)) throw err;
        await sleepAbortable(retryBaseDelayMs * Math.pow(2, attempt - 1), signal, sleep);
        current = await initiate();
        if (current.status === 'VERIFIED') break;
      }
    }
    emitProgress(file.size, { transferMode: 'single' });
  }

  throwIfAborted(signal);
  const completedParts = [...completedByPart.values()].sort((a, b) => a.PartNumber - b.PartNumber);

  let statusPayload;
  let completeAttempt = 0;
  for (;;) {
    try {
      const completeRes = await apiClient.post(`/assets/uploads/${session.uploadId}/complete`, {
        parts: completedParts,
        ...(singleChecksumCrc64Nvme ? { checksumCrc64Nvme: singleChecksumCrc64Nvme } : {}),
      });
      statusPayload = completeRes?.data || {};
      break;
    } catch (err) {
      completeAttempt += 1;
      if (completeAttempt > 2 || !isRetryable(err)) throw err;
      await sleepAbortable(retryBaseDelayMs * completeAttempt, signal, sleep);
    }
  }

  let attempt = 0;
  while (
    statusPayload.status &&
    !['VERIFIED', 'REJECTED', 'ABORTED', 'EXPIRED'].includes(statusPayload.status) &&
    attempt < maxPollAttempts
  ) {
    attempt += 1;
    await sleepAbortable(pollIntervalMs, signal, sleep);
    const statusRes = await apiClient.get(`/assets/uploads/${session.uploadId}`);
    statusPayload = statusRes?.data || {};
  }

  if (statusPayload.status !== 'VERIFIED') {
    if (['REJECTED', 'ABORTED', 'EXPIRED'].includes(statusPayload.status)) {
      clearPersistedDirectUpload(storage, fingerprint);
    }
    throw new Error(
      `Asset verification did not complete (${statusPayload.status || 'UNKNOWN'})`,
    );
  }

  const assetId = statusPayload.asset?.assetId || statusPayload.assetId;
  if (!assetId) throw new Error('Verified response did not include an assetId');
  clearPersistedDirectUpload(storage, fingerprint);
  if (typeof onProgress === 'function') {
    onProgress(100, { uploadedBytes: file.size, totalBytes: file.size, resumed });
  }

  return {
    assetId,
    uploadId: session.uploadId,
    status: 'VERIFIED',
    visibility: statusPayload.asset?.visibility || 'private',
    deliveryPath: `/api/v1/files/${assetId}/content`,
    idempotencyKey: key,
    fingerprint,
    transferMode: session.transferMode || 'single',
    resumed,
  };
}

/**
 * Surface-level helper: Post video -> post_media, Quick/Deep -> video_source.
 * Caller decides the flag; this always uses the direct lifecycle.
 */
export async function uploadVideoDirect({ surface, ...rest }) {
  const purpose = VIDEO_PURPOSE_BY_SURFACE[surface];
  if (!purpose) throw new Error(`Unknown video surface: ${surface}`);
  return uploadViaCanonicalLifecycle({ ...rest, purpose });
}
