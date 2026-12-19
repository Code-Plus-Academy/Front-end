'use strict';

const SURFACE_FLAG_MAP = Object.freeze({
  notes: 'NEXT_PUBLIC_MEDIA_A3_NOTES',
  chat: 'NEXT_PUBLIC_MEDIA_A3_CHAT',
  posts: 'NEXT_PUBLIC_MEDIA_A3_POSTS',
  stories: 'NEXT_PUBLIC_MEDIA_A3_STORIES',
});

export function isCanonicalSurfaceEnabled(surface, env = typeof process !== 'undefined' ? process.env : {}) {
  const key = SURFACE_FLAG_MAP[surface];
  if (!key || !env) return false;
  return String(env[key] || '').toLowerCase() === 'true';
}

export function generateIdempotencyKey(prefix = 'web') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function defaultPutTransport({ url, blob, headers, onProgress }) {
  if (typeof XMLHttpRequest !== 'undefined') {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', url, true);
      Object.entries(headers || {}).forEach(([k, v]) => {
        xhr.setRequestHeader(k, v);
      });
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && typeof onProgress === 'function') {
          onProgress(evt.loaded, evt.total);
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve({
            etag: xhr.getResponseHeader('ETag') || null,
            checksumCrc64Nvme: xhr.getResponseHeader('x-amz-checksum-crc64nvme') || null,
          });
        } else {
          reject(new Error(`S3 upload failed with HTTP ${xhr.status}`));
        }
      };
      xhr.onerror = () => reject(new Error('Network error during S3 upload'));
      xhr.send(blob);
    });
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: blob,
  });
  if (!res.ok) {
    throw new Error(`S3 upload failed with HTTP ${res.status}`);
  }
  if (typeof onProgress === 'function') {
    onProgress(blob.size || 0, blob.size || 0);
  }
  return {
    etag: res.headers?.get?.('etag') || null,
    checksumCrc64Nvme: res.headers?.get?.('x-amz-checksum-crc64nvme') || null,
  };
}

/**
 * Uploads a File/Blob through the FocusGram A1 canonical asset lifecycle:
 * initiate -> direct S3 PUT / multipart parts -> complete -> poll VERIFIED.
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
}) {
  if (!apiClient || !file || !purpose) {
    throw new Error('apiClient, file, and purpose are required');
  }

  const key = idempotencyKey || generateIdempotencyKey(purpose);
  const contentType = file.type || 'application/octet-stream';

  const initRes = await apiClient.post(
    '/assets/uploads',
    {
      filename: file.name || 'upload',
      contentType,
      size: file.size,
      purpose,
    },
    {
      headers: { 'Idempotency-Key': key },
    },
  );
  const session = initRes?.data || {};
  if (session.status === 'VERIFIED' && session.asset?.assetId) {
    if (typeof onProgress === 'function') onProgress(100);
    return {
      assetId: session.asset.assetId,
      uploadId: session.uploadId,
      status: 'VERIFIED',
      visibility: session.asset.visibility || 'private',
      deliveryPath: `/api/v1/files/${session.asset.assetId}/content`,
      idempotencyKey: key,
    };
  }

  const completedParts = [];
  let singleChecksumCrc64Nvme = null;
  if (session.transferMode === 'multipart') {
    const partSize = Number(session.partSize);
    const partCount = Number(session.partCount);
    let uploadedBytes = 0;

    for (let start = 1; start <= partCount; start += 25) {
      const batch = [];
      for (let pn = start; pn < start + 25 && pn <= partCount; pn += 1) {
        batch.push(pn);
      }
      const partsRes = await apiClient.post(`/assets/uploads/${session.uploadId}/parts`, {
        partNumbers: batch,
      });
      const signedParts = partsRes?.data?.parts || [];
      for (const signed of signedParts) {
        const pn = signed.partNumber;
        const byteStart = (pn - 1) * partSize;
        const byteEnd = Math.min(file.size, byteStart + partSize);
        const slice = file.slice(byteStart, byteEnd);
        const putResult = await putTransport({
          url: signed.uploadUrl,
          blob: slice,
          headers: { 'Content-Type': 'application/octet-stream' },
          onProgress: (loaded) => {
            if (typeof onProgress === 'function' && file.size > 0) {
              const pct = Math.min(95, Math.round(((uploadedBytes + loaded) * 95) / file.size));
              onProgress(pct);
            }
          },
        });
        uploadedBytes += byteEnd - byteStart;
        completedParts.push({
          PartNumber: pn,
          ETag: putResult?.etag || '',
          ...(putResult?.checksumCrc64Nvme ? { ChecksumCRC64NVME: putResult.checksumCrc64Nvme } : {}),
        });
      }
    }
  } else {
    if (!session.uploadUrl) {
      throw new Error('Backend did not return a presigned uploadUrl');
    }
    const singlePutResult = await putTransport({
      url: session.uploadUrl,
      blob: file,
      headers: {
        ...(session.requiredHeaders || {}),
        'Content-Type': contentType,
      },
      onProgress: (loaded, total) => {
        if (typeof onProgress === 'function' && total > 0) {
          onProgress(Math.min(95, Math.round((loaded * 95) / total)));
        }
      },
    });
    singleChecksumCrc64Nvme = singlePutResult?.checksumCrc64Nvme || null;
  }

  const completeRes = await apiClient.post(`/assets/uploads/${session.uploadId}/complete`, {
    parts: completedParts,
    ...(singleChecksumCrc64Nvme ? { checksumCrc64Nvme: singleChecksumCrc64Nvme } : {}),
  });
  let statusPayload = completeRes?.data || {};

  let attempt = 0;
  while (
    statusPayload.status &&
    !['VERIFIED', 'REJECTED', 'ABORTED', 'EXPIRED'].includes(statusPayload.status) &&
    attempt < maxPollAttempts
  ) {
    attempt += 1;
    await new Promise((r) => setTimeout(r, pollIntervalMs));
    const statusRes = await apiClient.get(`/assets/uploads/${session.uploadId}`);
    statusPayload = statusRes?.data || {};
  }

  if (statusPayload.status !== 'VERIFIED') {
    throw new Error(
      `Asset verification did not complete (${statusPayload.status || 'UNKNOWN'})`,
    );
  }

  const assetId = statusPayload.asset?.assetId || statusPayload.assetId;
  if (!assetId) {
    throw new Error('Verified response did not include an assetId');
  }
  if (typeof onProgress === 'function') onProgress(100);

  return {
    assetId,
    uploadId: session.uploadId,
    status: 'VERIFIED',
    visibility: statusPayload.asset?.visibility || 'private',
    deliveryPath: `/api/v1/files/${assetId}/content`,
    idempotencyKey: key,
  };
}
