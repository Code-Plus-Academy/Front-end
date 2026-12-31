/**
 * contentLinks.js — single source of truth for public content URLs.
 *
 * Bug fixed (2026-12-31): Explore > Articles navigated to
 * `/articles/undefined` because the click handler built the URL from
 * `article.slug` alone, while some payloads (search-index documents,
 * profile content) carry no slug — only an id.
 *
 * Rules:
 *  - Prefer the public slug; fall back to id/_id (article detail API
 *    accepts a UUID id in the slug position).
 *  - Never emit "undefined"/"null"/empty segments: return null instead,
 *    and callers must not navigate when null.
 *  - Slug may live at item.slug or item.metadata.slug (search V2 shape).
 *  - Public FocusGram paths only — never CDN/backend/storage URLs.
 */

const INVALID = new Set(['', 'undefined', 'null', 'nan']);

export function cleanSegment(value) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (INVALID.has(s.toLowerCase())) return null;
  return s;
}

export function contentSegment(item) {
  if (!item || typeof item !== 'object') return null;
  return (
    cleanSegment(item.slug) ||
    cleanSegment(item.metadata?.slug) ||
    cleanSegment(item.meta?.slug) ||
    cleanSegment(item.id) ||
    cleanSegment(item._id) ||
    cleanSegment(item.article_id) ||
    null
  );
}

const ROUTES = {
  article: '/articles',
  articles: '/articles',
  tutorial: '/articles',
  post: '/posts',
  posts: '/posts',
  video: '/videos',
  videos: '/videos',
  short: '/shorts',
  shorts: '/shorts',
  note: '/notes/resource',
  notes: '/notes/resource',
  resource: '/notes/resource',
};

export function contentPath(type, item) {
  const base = ROUTES[String(type || '').toLowerCase()];
  if (!base) return null;
  const seg = contentSegment(item);
  if (!seg) return null;
  return `${base}/${encodeURIComponent(seg)}`;
}

export function articlePath(item) {
  return contentPath('article', item);
}
