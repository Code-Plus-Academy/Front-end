export const EXTENSION_MIME_TYPES = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  rtf: 'application/rtf',
  zip: 'application/zip',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/**
 * Resolves the MIME type to send to /api/upload/presign and S3 PUT.
 * Never falls back to 'application/octet-stream'; returns null for
 * unsupported files when the browser omits MIME type or reports octet-stream.
 */
export function resolveUploadMimeType(fileName, rawMimeType) {
  const normalizedMime = String(rawMimeType || '').split(';')[0].trim().toLowerCase();
  if (normalizedMime && normalizedMime !== 'application/octet-stream') {
    return normalizedMime;
  }

  const name = String(fileName || '').trim();
  const dotIdx = name.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === name.length - 1) {
    return null;
  }

  const ext = name.slice(dotIdx + 1).toLowerCase();
  return EXTENSION_MIME_TYPES[ext] || null;
}
