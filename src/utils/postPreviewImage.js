import { resolveCdnUrl } from './mediaUtils.js';

const VIDEO_URL_PATTERN = /\.(?:mp4|m4v|mov|webm|mkv|avi|m3u8|ts)(?:$|[?#])/i;
const IMAGE_URL_PATTERN = /\.(?:avif|gif|jpe?g|png|webp|bmp|svg)(?:$|[?#])/i;
const NON_IMAGE_URL_PATTERN = /\.(?:pdf|zip|rar|7z|docx?|xlsx?|pptx?|txt|mp3|wav|m4a)(?:$|[?#])/i;

function parseItems(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (value && typeof value === 'object') return [value];
  if (typeof value !== 'string' || !value.trim()) return [];

  const trimmed = value.trim();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
      if (parsed && typeof parsed === 'object') return [parsed];
    } catch {
      return [];
    }
  }
  return [trimmed];
}

function getItemUrl(item) {
  if (typeof item === 'string') return item.trim();
  if (!item || typeof item !== 'object') return '';

  const value =
    item.media_url ||
    item.mediaUrl ||
    item.storage_url ||
    item.storageUrl ||
    item.url ||
    item.file_url ||
    item.fileUrl ||
    item.path;

  return typeof value === 'string' ? value.trim() : '';
}

function getItemType(item) {
  if (!item || typeof item !== 'object') return '';
  return String(
    item.media_type ||
    item.mediaType ||
    item.file_type ||
    item.fileType ||
    item.type ||
    ''
  ).toLowerCase();
}

function isVideoItem(item) {
  const type = getItemType(item);
  const url = getItemUrl(item);
  return type === 'video' || type.startsWith('video/') || VIDEO_URL_PATTERN.test(url);
}

function isImageItem(item) {
  const url = getItemUrl(item);
  if (!url || isVideoItem(item) || NON_IMAGE_URL_PATTERN.test(url)) return false;

  const type = getItemType(item);
  return type === 'image' || type === 'photo' || type.startsWith('image/') ||
    IMAGE_URL_PATTERN.test(url);
}

function sortByMediaOrder(items) {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const aOrder = Number(a.item?.sort_order ?? a.item?.sortOrder ?? a.index);
      const bOrder = Number(b.item?.sort_order ?? b.item?.sortOrder ?? b.index);
      return aOrder - bOrder || a.index - b.index;
    })
    .map(({ item }) => item);
}

function toAbsoluteImageUrl(value, baseUrl, { allowUnknownExtension = false } = {}) {
  if (typeof value !== 'string' || !value.trim()) return null;

  const rawUrl = value.trim();
  if (/^(?:data|blob):/i.test(rawUrl) || VIDEO_URL_PATTERN.test(rawUrl) || NON_IMAGE_URL_PATTERN.test(rawUrl)) {
    return null;
  }

  const resolvedUrl = resolveCdnUrl(rawUrl);
  if (typeof resolvedUrl !== 'string' || !resolvedUrl.trim()) return null;

  try {
    const absoluteUrl = new URL(resolvedUrl, baseUrl);
    if (absoluteUrl.protocol !== 'https:' && absoluteUrl.protocol !== 'http:') return null;
    if (!allowUnknownExtension && !IMAGE_URL_PATTERN.test(absoluteUrl.pathname)) return null;
    return absoluteUrl.toString();
  } catch {
    return null;
  }
}

/**
 * Resolve the share-card image for a post.
 *
 * Video posts prefer an explicit poster/video thumbnail. Image and carousel
 * posts prefer the first image in post_media order, then uploaded image files.
 * Video streams and document attachments are never returned as og:image.
 */
export function resolvePostPreviewImage(post, baseUrl) {
  if (!post || !baseUrl) return null;

  const directMedia = parseItems(post.media);
  const legacyMedia = directMedia.length
    ? directMedia
    : parseItems(post.media_items || post.mediaItems);
  const media = sortByMediaOrder(legacyMedia);
  const files = sortByMediaOrder(parseItems(post.files));
  const extraImages = [
    ...parseItems(post.images),
    ...parseItems(post.attachments),
    ...parseItems(post.media_urls || post.mediaUrls),
  ];

  const allItems = [...media, ...files];
  const videoItems = allItems.filter(isVideoItem);
  const isVideoPost = videoItems.length > 0 ||
    ['video', 'short'].includes(String(post.type || '').toLowerCase()) ||
    Boolean(post.video_url || post.videoUrl);

  if (isVideoPost) {
    const videoPosterCandidates = [];

    for (const item of videoItems) {
      videoPosterCandidates.push(
        item.poster_url,
        item.posterUrl,
        item.thumbnail_url,
        item.thumbnailUrl,
        item.thumbnail,
        item.preview_image_url,
        item.previewImageUrl
      );
    }

    videoPosterCandidates.push(
      post.video_thumbnail_url,
      post.videoThumbnailUrl,
      post.poster_url,
      post.posterUrl,
      post.thumbnail_url,
      post.thumbnailUrl
    );

    for (const candidate of videoPosterCandidates) {
      const image = toAbsoluteImageUrl(candidate, baseUrl, { allowUnknownExtension: true });
      if (image) return image;
    }
  }

  // Use the first actual image by the persisted carousel order. The backend's
  // post_media response is already ordered by sort_order; sorting here also
  // protects against unordered GraphQL or legacy payloads.
  const firstImage = allItems.find(isImageItem);
  const firstImageUrl = firstImage
    ? toAbsoluteImageUrl(getItemUrl(firstImage), baseUrl, { allowUnknownExtension: true })
    : null;
  if (firstImageUrl) return firstImageUrl;

  for (const imageItem of extraImages) {
    const image = toAbsoluteImageUrl(getItemUrl(imageItem), baseUrl);
    if (image) return image;
  }

  // Legacy posts may only have thumbnail_url and no media/files rows.
  return toAbsoluteImageUrl(post.thumbnail_url || post.thumbnailUrl, baseUrl, {
    allowUnknownExtension: true,
  });
}
