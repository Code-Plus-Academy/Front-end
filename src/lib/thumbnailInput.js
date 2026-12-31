// Thumbnail input validation for Create Content (Quick/Deep Bites).
// Two sources: uploaded image file (POST /api/upload/media) or pasted URL.
// Auto snapshot thumbnail remains the default when neither is provided.

export const THUMBNAIL_MAX_BYTES = 10 * 1024 * 1024; // 10 MB (backend cap 50 MB)
export const THUMBNAIL_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const THUMBNAIL_ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

const EXT_TYPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export function validateThumbnailFile(file) {
  if (!file) return { ok: false, error: 'Choose an image file first.' };
  const ext = String(file.name || '').split('.').pop()?.toLowerCase();
  const type = file.type || EXT_TYPE[ext] || '';
  if (!THUMBNAIL_TYPES.includes(type)) {
    return { ok: false, error: 'Thumbnail must be a JPG, PNG or WebP image.' };
  }
  if (!file.size) return { ok: false, error: 'That image file is empty.' };
  if (file.size > THUMBNAIL_MAX_BYTES) {
    return { ok: false, error: 'Thumbnail image must be 10 MB or smaller.' };
  }
  return { ok: true, error: '' };
}

export function validateThumbnailUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return { ok: true, error: '', value: '' }; // empty = auto snapshot
  let url;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, error: 'Enter a valid thumbnail URL.', value };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, error: 'Thumbnail URL must start with http:// or https://', value };
  }
  if (url.username || url.password) {
    return { ok: false, error: 'Thumbnail URL must not contain credentials.', value };
  }
  return { ok: true, error: '', value };
}
