'use strict';

import {
  isCanonicalSurfaceEnabled,
  uploadViaCanonicalLifecycle,
} from './mediaAssetClient.js';

export async function uploadMediaWithSurfaceFlag({
  apiClient,
  surface,
  purpose,
  file,
  legacyPath = '/upload/media',
  legacyFolder,
  idempotencyKey,
  onProgress,
  putTransport,
}) {
  if (isCanonicalSurfaceEnabled(surface)) {
    return uploadViaCanonicalLifecycle({
      apiClient,
      file,
      purpose,
      idempotencyKey,
      onProgress,
      putTransport,
    });
  }

  const formData = new FormData();
  formData.append('file', file);
  if (legacyFolder) formData.append('folder', legacyFolder);
  const res = await apiClient.post(legacyPath, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    onUploadProgress: (evt) => {
      if (evt.total && typeof onProgress === 'function') {
        onProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });
  return res?.data || {};
}
