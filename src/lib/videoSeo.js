import { resolveCdnUrl } from '../utils/mediaUtils.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DIRECT_MEDIA = /\.(?:3gp|3g2|asf|avi|divx|m2v|m4v|mkv|mov|mp4|mpeg|mpg|ogv|ogg|webm|wmv)(?:$|[?#])/i;
const HLS_MEDIA = /\.m3u8(?:$|[?#])/i;

export const VIDEO_SITEMAP_PAGE_SIZE = 5000;

export function getSiteBaseUrl() {
  return String(process.env.NEXT_PUBLIC_APP_URL || 'https://www.codeplusacademy.in').replace(/\/+$/, '');
}

export function getApiBaseUrl() {
  let value = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === 'production' ? 'https://api.codeplusacademy.in/api' : 'http://localhost:3001/api');
  value = String(value).trim().replace(/\/+$/, '');
  return value.endsWith('/api') ? value : value + '/api';
}

export function isUuid(value) {
  return UUID.test(String(value || ''));
}

export async function getPublicVideoForSeo(id) {
  if (!isUuid(id)) return null;
  const response = await fetch(getApiBaseUrl() + '/videos/' + encodeURIComponent(id), {
    next: { revalidate: 60, tags: ['video:' + id] },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Public video lookup failed with HTTP ' + response.status);
  const payload = await response.json();
  return payload && payload.video ? payload.video : null;
}

export function toAbsoluteHttpUrl(value, baseUrl = getSiteBaseUrl()) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const resolved = resolveCdnUrl(value.trim());
  if (typeof resolved !== 'string' || !resolved.trim() || /^(?:data|blob|javascript):/i.test(resolved)) return null;
  try {
    const url = new URL(resolved, baseUrl);
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.username || url.password) return null;
    url.hash = '';
    return url.toString();
  } catch {
    return null;
  }
}

export function isDirectVideoUrl(value) {
  const absolute = toAbsoluteHttpUrl(value);
  if (!absolute) return false;
  return DIRECT_MEDIA.test(new URL(absolute).pathname);
}

export function isHlsVideoUrl(value) {
  const absolute = toAbsoluteHttpUrl(value);
  if (!absolute) return false;
  return HLS_MEDIA.test(new URL(absolute).pathname);
}

function getYouTubeId(value) {
  const absolute = toAbsoluteHttpUrl(value);
  if (!absolute) return null;
  try {
    const url = new URL(absolute);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? id : null;
    }
    if (!['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) return null;
    const parts = url.pathname.split('/').filter(Boolean);
    const id = url.pathname === '/watch' ? url.searchParams.get('v') :
      (['embed', 'shorts', 'live'].includes(parts[0]) ? parts[1] : null);
    return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? id : null;
  } catch { return null; }
}

function getExternalEmbedUrl(video) {
  const candidates = [video.video_url, video.source_url];
  for (const value of candidates) {
    const youtubeId = getYouTubeId(value);
    if (youtubeId) return 'https://www.youtube.com/embed/' + youtubeId + '?rel=0&modestbranding=1';
  }
  const platform = String(video.source_platform || '').toLowerCase();
  if (platform === 'instagram') {
    for (const value of candidates) {
      const absolute = toAbsoluteHttpUrl(value);
      if (!absolute) continue;
      try {
        const url = new URL(absolute);
        const host = url.hostname.toLowerCase().replace(/^www\./, '');
        if (host !== 'instagram.com' && host !== 'm.instagram.com') continue;
        const match = url.pathname.match(/^\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/i);
        if (match) return 'https://www.instagram.com/reel/' + match[1] + '/embed/captioned/';
      } catch {}
    }
  }
  if (platform === 'vimeo') {
    for (const value of candidates) {
      const absolute = toAbsoluteHttpUrl(value);
      if (!absolute) continue;
      try {
        const url = new URL(absolute);
        const host = url.hostname.toLowerCase().replace(/^www\./, '');
        const match = url.pathname.match(/^\/(\d+)/);
        if (host === 'vimeo.com' && match) return 'https://player.vimeo.com/video/' + match[1];
      } catch {}
    }
  }
  return null;
}

export function resolveVideoMedia(video, baseUrl = getSiteBaseUrl()) {
  if (!video || typeof video !== 'object') return { contentUrl: null, embedUrl: null };
  if (isHlsVideoUrl(video.video_url)) {
    const playerUrl = baseUrl + '/embed/videos/' + encodeURIComponent(String(video.id));
    return { contentUrl: null, embedUrl: playerUrl };
  }
  const directUrl = isDirectVideoUrl(video.video_url) ? toAbsoluteHttpUrl(video.video_url, baseUrl) : null;
  if (directUrl) return { contentUrl: directUrl, embedUrl: null };
  const externalEmbed = getExternalEmbedUrl(video);
  if (externalEmbed) return { contentUrl: null, embedUrl: externalEmbed };
  return { contentUrl: null, embedUrl: null };
}

export function parseDurationSeconds(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const value = raw.trim();
  if (/^\d+(?:\.\d+)?$/.test(value)) {
    const seconds = Number(value);
    return Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : null;
  }
  if (!/^\d{1,3}:\d{1,2}(?::\d{1,2})?$/.test(value)) return null;
  const parts = value.split(':').map(Number);
  const seconds = parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0] * 3600 + parts[1] * 60 + parts[2];
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

export function durationToISO8601(raw) {
  const seconds = parseDurationSeconds(raw);
  if (!seconds) return null;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return 'PT' + (hours ? hours + 'H' : '') + (minutes ? minutes + 'M' : '') + (remainder ? remainder + 'S' : '');
}

export function cleanVideoText(value, maxLength = 5000) {
  const clean = String(value || '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const boundary = clean.lastIndexOf(' ', maxLength);
  return clean.slice(0, boundary > 0 ? boundary : maxLength) + '…';
}

function isoDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function isShortVideo(video) {
  if (!video || typeof video !== 'object') return false;
  if (video.content_type) return String(video.content_type).toLowerCase() === 'short';
  return video.is_short === true;
}

export function getVideoCanonicalUrl(video, baseUrl = getSiteBaseUrl()) {
  if (!video || !video.id) return null;
  const route = isShortVideo(video) ? 'shorts' : 'videos';
  return baseUrl + '/' + route + '/' + encodeURIComponent(String(video.id));
}

export function buildVideoJsonLd(video, options = {}) {
  if (!video || !video.id) return null;
  const baseUrl = options.baseUrl || getSiteBaseUrl();
  const canonicalUrl = options.canonicalUrl || getVideoCanonicalUrl(video, baseUrl);
  const name = cleanVideoText(video.title, 300);
  const description = cleanVideoText(video.description || video.title, 2000);
  const thumbnail = toAbsoluteHttpUrl(video.thumbnail_url, baseUrl);
  const uploadDate = isoDate(video.published_at || video.created_at);
  const media = resolveVideoMedia(video, baseUrl);
  if (!name || !description || !thumbnail || !uploadDate || (!media.contentUrl && !media.embedUrl)) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': canonicalUrl + '#video',
    name, description, thumbnailUrl: [thumbnail], uploadDate,
    ...(durationToISO8601(video.duration_seconds || video.duration) ? { duration: durationToISO8601(video.duration_seconds || video.duration) } : {}),
    ...(media.contentUrl ? { contentUrl: media.contentUrl } : {}),
    ...(media.embedUrl ? { embedUrl: media.embedUrl } : {}),
    url: canonicalUrl, mainEntityOfPage: canonicalUrl,
    publisher: { '@type': 'Organization', '@id': baseUrl + '/#organization', name: 'FocusGram', url: baseUrl,
      logo: { '@type': 'ImageObject', url: baseUrl + '/focusgram-logo-with-name.webp' } },
    ...(video.creator_name || video.creator_username ? { author: { '@type': 'Person', name: video.creator_name || video.creator_username,
      ...(video.creator_username ? { url: baseUrl + '/u/' + encodeURIComponent(video.creator_username) } : {}) } } : {}),
  };
}

export function safeJsonLd(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function escapeXml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[character]);
}

export function buildVideoSitemapIndex(baseUrl, totalPages) {
  const pages = Math.max(0, Math.min(10000, Number(totalPages) || 0));
  const entries = [];
  for (let page = 1; page <= pages; page += 1) {
    entries.push('  <sitemap><loc>' + escapeXml(baseUrl + '/video-sitemaps/' + page) + '</loc></sitemap>');
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</sitemapindex>';
}

export function buildVideoSitemap(baseUrl, videos) {
  const entries = (Array.isArray(videos) ? videos : []).map((video) => {
    const pageUrl = getVideoCanonicalUrl(video, baseUrl);
    const title = cleanVideoText(video.title, 200);
    const description = cleanVideoText(video.description || video.title, 2048);
    const thumbnail = toAbsoluteHttpUrl(video.thumbnail_url, baseUrl);
    const media = resolveVideoMedia(video, baseUrl);
    if (!pageUrl || !title || !description || !thumbnail || (!media.contentUrl && !media.embedUrl)) return null;
    const lastModified = isoDate(video.updated_at || video.created_at);
    const publicationDate = isoDate(video.published_at || video.created_at);
    const duration = parseDurationSeconds(video.duration_seconds || video.duration);
    const fields = [
      '    <video:thumbnail_loc>' + escapeXml(thumbnail) + '</video:thumbnail_loc>',
      '    <video:title>' + escapeXml(title) + '</video:title>',
      '    <video:description>' + escapeXml(description) + '</video:description>',
      media.contentUrl ? '    <video:content_loc>' + escapeXml(media.contentUrl) + '</video:content_loc>' : '    <video:player_loc>' + escapeXml(media.embedUrl) + '</video:player_loc>',
    ];
    if (publicationDate) fields.push('    <video:publication_date>' + escapeXml(publicationDate) + '</video:publication_date>');
    if (duration && duration <= 28800) fields.push('    <video:duration>' + duration + '</video:duration>');
    return ['  <url>', '    <loc>' + escapeXml(pageUrl) + '</loc>', ...(lastModified ? ['    <lastmod>' + escapeXml(lastModified) + '</lastmod>'] : []),
      '    <video:video>', ...fields, '    </video:video>', '  </url>'].join('\n');
  }).filter(Boolean);
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
    ...entries, '</urlset>'].join('\n');
}
