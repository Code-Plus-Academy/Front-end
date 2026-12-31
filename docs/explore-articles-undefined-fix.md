# Explore Articles `/undefined` — audit + fix (2026-12-31)

## Bug
Explore > Articles: clicking an article navigated to `/articles/undefined`
and the article never opened.

## Root cause
`src/views/Explore.jsx` built the URL from slug alone:
`const goArticle = (a) => navigate(\`/articles/${a.slug}\`)` (line 1787 on main c1038fc).
Article payloads do not always carry `slug`:
- Empty-query Explore articles come from GraphQL `searchSection`, backed by
  OpenSearch `_source` documents / personalized explore raw items
  (Back-end `exploreResolvers.js`, `surfaceAdapters.js`) — older/indexed
  documents may have no `slug`, only `id`.
- `src/api/searchV2Adapter.js` normalized `slug: item.slug || item.id` for
  notes and posts, but the articles branch never set `slug` at all, and
  search-V2 shape keeps it at `metadata.slug`.
- Same slug-only pattern existed on profile surfaces
  (MobileProfile/DesktopProfile/ProfileRedesign `navigate(\`/articles/${p.slug}\`)`)
  and learning-cluster landing; Social/Search/Saved used `slug || id` but
  still produced `/articles/undefined` when both were missing.

Backend detail is not the blocker: `GET /articles/:slug`
(articleController) matches `a.slug = $1 OR a.id::text = $1` for UUIDs,
and REST list (`/articles/by/:username`) selects `slug`. So id fallback
opens the article correctly. Backend gap to note: search-index article
documents should always carry `slug` (contentProjectionService does;
stale documents may not) — reindex/backfill recommended, frontend no
longer depends on it.

## Fix
- New shared helper `src/lib/contentLinks.js`: `contentPath(type, item)` /
  `articlePath(item)` — slug → metadata.slug → meta.slug → id → _id,
  rejects empty/"undefined"/"null", URI-encodes, returns `null` when no
  valid segment; callers do not navigate on null. Public slug paths only,
  never CDN/backend URLs.
- Explore `goArticle` + article share button use the helper.
- `searchV2Adapter` articles branch now sets
  `slug: item.slug || item.metadata?.slug || item.meta?.slug || item.id`.
- Profile (mobile/desktop/redesign), Social, SearchPage, SavedArticleCard,
  learning-cluster landing all use the helper with null guards.

## Verification
- `node --test tests/contentLinks.test.js` — 6/6 pass (slug, id fallback,
  metadata.slug, undefined/null never in URL, encoding, other types).
- esbuild syntax check on all 10 touched files — OK.
- Grep of touched files: no remaining template article links except API
  clap calls (`/articles/${article.id}/clap`, id-based, correct).
- Full Next build / logged-in visual check not run locally; CI + founder
  visual check pending. Draft PR, do not merge without founder approval.
