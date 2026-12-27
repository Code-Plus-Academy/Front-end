// Upload-pipeline client helpers (Phase 3 PR2).
// Pure functions only — unit-tested in tests/uploadPipeline.test.js.
// Server truth: Back-end PR #186 accepts `clientOperationId` on posts /
// feed_videos (enforced when MEDIA_IDEMPOTENCY_ENABLED=true) and rejects
// image URLs / video_url === thumbnail_url with 400 INVALID_VIDEO_SOURCE.

export const PROCESSING_STATUSES = ['pending', 'queued', 'chunking', 'downloading', 'processing', 'verifying', 'uploading'];
export const FAILED_STATUSES = ['failed', 'error', 'rejected', 'expired', 'cancelled'];

const IMAGE_EXT_RE = /\.(jpe?g|png|gif|webp|avif|bmp|svg)(\?|#|$)/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm|mkv|m4v|m3u8|mpd)(\?|#|$)/i;

export function normalizeStatus(status) {
  return String(status || '').trim().toLowerCase();
}

export function isImageUrl(url) {
  return typeof url === 'string' && IMAGE_EXT_RE.test(url.trim());
}

/** Same host+path, query ignored — mirrors the backend guard. */
export function sameMediaUrl(a, b) {
  if (!a || !b) return false;
  try {
    const ua = new URL(a);
    const ub = new URL(b);
    return ua.host === ub.host && ua.pathname === ub.pathname;
  } catch {
    return String(a).trim() === String(b).trim();
  }
}

/**
 * A URL may be sent as a video source only if it is non-empty, is not an
 * image, and is not the thumbnail. Extensionless CDN URLs are allowed
 * (backend HEAD-verifies); known image extensions are not.
 */
export function isUsableVideoSourceUrl(url, thumbnailUrl) {
  if (!url || typeof url !== 'string' || !url.trim()) return false;
  if (isImageUrl(url)) return false;
  if (thumbnailUrl && sameMediaUrl(url, thumbnailUrl)) return false;
  return true;
}

/**
 * Pick the transcoding source from a created post. Only media/files entries
 * explicitly typed as video (or with a video extension) qualify.
 * NEVER falls back to thumbnail_url or files[0] — that was the
 * thumbnail-as-video-source bug (NewPost.jsx, audit 2026-12-27).
 */
export function pickVideoSourceUrl(createdPost) {
  if (!createdPost) return null;
  const thumbnailUrl = createdPost.thumbnail_url || null;
  const candidates = [];
  for (const m of createdPost.media || []) {
    if (m?.media_type === 'video' || m?.file_type?.startsWith('video/') || VIDEO_EXT_RE.test(m?.media_url || m?.storage_url || m?.url || '')) {
      candidates.push(m.media_url, m.storage_url, m.url);
    }
  }
  for (const f of createdPost.files || []) {
    if (f?.file_type?.startsWith('video/') || VIDEO_EXT_RE.test(f?.storage_url || f?.url || '')) {
      candidates.push(f.storage_url, f.url);
    }
  }
  if (createdPost.video_url) candidates.push(createdPost.video_url);
  return candidates.find((u) => isUsableVideoSourceUrl(u, thumbnailUrl)) || null;
}

// ── clientOperationId: persisted per draft flow so a retry after failure,
//    reload, or double-tap replays the same operation instead of duplicating.
export function operationStorageKey(flow) {
  return `fg:clientOperationId:${flow}`;
}

export function generateClientOperationId(randomUUID) {
  const uuid = typeof randomUUID === 'function'
    ? randomUUID()
    : (typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
  return String(uuid);
}

export function getOrCreateClientOperationId(storage, flow, randomUUID) {
  const key = operationStorageKey(flow);
  try {
    const existing = storage?.getItem(key);
    if (existing) return existing;
    const id = generateClientOperationId(randomUUID);
    storage?.setItem(key, id);
    return id;
  } catch {
    // Storage unavailable (private mode): still send a stable-for-this-submit id.
    return generateClientOperationId(randomUUID);
  }
}

export function clearClientOperationId(storage, flow) {
  try { storage?.removeItem(operationStorageKey(flow)); } catch { /* noop */ }
}

// ── Polling with backoff (processing state) ────────────────────────────────
export const POLL_BASE_DELAY_MS = 2000;
export const POLL_MAX_DELAY_MS = 15000;
export const POLL_MAX_ATTEMPTS = 12; // ~2.5 min of polling before failed/retry UI

export function nextPollDelayMs(attempt) {
  const n = Math.max(0, Number(attempt) || 0);
  return Math.min(POLL_BASE_DELAY_MS * Math.pow(1.5, n), POLL_MAX_DELAY_MS);
}

export function processingStageLabel(status) {
  switch (normalizeStatus(status)) {
    case 'uploading': return 'Uploading';
    case 'queued':
    case 'pending': return 'Queued';
    case 'downloading': return 'Downloading';
    case 'verifying': return 'Verifying';
    case 'chunking':
    case 'processing': return 'Processing';
    case 'failed':
    case 'error':
    case 'rejected': return 'Processing failed';
    case 'expired': return 'Upload expired';
    case 'cancelled': return 'Upload cancelled';
    default: return 'Processing';
  }
}

/**
 * Resolve what the card should show for a video post.
 * kind: 'ready' (playable) | 'processing' (poll) | 'failed' (retry UI).
 * A missing source with no explicit status is treated as processing only
 * while polling budget remains — never as processing forever.
 */
export function resolveProcessingState({ status, videoUrl, isYouTube = false, pollAttempts = 0, pollExhausted = false } = {}) {
  const s = normalizeStatus(status);
  if (FAILED_STATUSES.includes(s)) {
    return { kind: 'failed', label: processingStageLabel(s), retryable: true, reason: s };
  }
  const pending = PROCESSING_STATUSES.includes(s) || (!videoUrl && !isYouTube);
  if (!pending) return { kind: 'ready', label: 'Published', retryable: false, reason: s || 'ready' };
  if (pollExhausted || pollAttempts >= POLL_MAX_ATTEMPTS) {
    return { kind: 'failed', label: 'Processing timed out', retryable: true, reason: 'poll_timeout' };
  }
  return { kind: 'processing', label: processingStageLabel(s), retryable: false, reason: s || 'no_source_yet' };
}

// ── Publish progress stage labels (NewPost) ────────────────────────────────
export const PUBLISH_STAGE_LABELS = {
  idle: '',
  uploading: 'Uploading…',
  verifying: 'Verifying…',
  processing: 'Processing…',
  published: 'Published',
  failed: 'Publish failed — tap Publish to retry',
};

export function publishStageLabel(stage) {
  return PUBLISH_STAGE_LABELS[stage] || '';
}
