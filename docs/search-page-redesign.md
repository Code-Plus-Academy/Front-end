# Search page redesign (2027-01-01)

Reference mockup used as layout blueprint only. No placeholder profiles,
garbled labels, or invented stats are rendered.

## Audit findings (before)
- Route `/search`, `src/views/SearchPage.jsx`, single 680px column.
- Recent searches: real, localStorage `focusgram_recent_searches`.
- Trending topics: hardcoded list with invented search counts/growth.
- Suggested: hardcoded interest chips in a clipped horizontal strip.
- Popular mentors: `/users/search` with hardcoded fallback profiles on
  empty/error, horizontal scroll row, no verified/You state.
- No Cmd/Ctrl+K shortcut or badge. Tab label "Notes".

## Data mapping (after)
- Recent searches: localStorage, removable pills, Clear all, empty state
  with correct quick links (React, Next.js, System Design).
- Trending topics: no topics API exists in Front-end/Back-end (verified by
  code search). Derived from tags/categories of real trending posts
  (`GET /posts?sort=trending&limit=30`); count shown is honest post count,
  no growth percentage invented. Backend gap: a real
  `/search/trending-topics` endpoint with search volume would replace this.
- Suggested for you: signed-in user's tech interests first, then trending
  topics; wrapped 3-column chip grid, honest empty state.
- Popular mentors: `getGraphQLSuggestedCreators(8)` (GraphQL searchCreators
  with existing fallbacks), 2-column grid, gradient avatar ring, verified
  badge, bio clamp, Follow/Following optimistic with rollback, "You" for
  own account, skeleton + per-section error/empty. No fake fallback.
- Active search: existing GraphQL search + REST fallback, sections and
  load-more unchanged, same 1320px container and filter pills.
- Tabs: All, People, Posts, Material (id `Notes`, route/section unchanged),
  Articles, Topics, Tags, Mentors. Topics/Tags chips now come from real
  trending/suggested topics instead of a hardcoded tag list.

## Layout
Centered 1320px container, pill search bar with filter button and OS-aware
⌘K / Ctrl+K badge (shortcut focuses input, Escape closes filters), indigo
active pill, discovery grid 1.65fr + sticky 340–430px mentors aside,
single column under 1024px, mentor grid stays 2-column at 320px with
full-width Follow buttons, skeletons mirror geometry, focus-visible rings,
semantic headings/aria labels, reduced-motion respected, dark theme tokens.

## Filter pills (founder update 01:14 IST)
10 pills in order, each with a distinct icon:
All (LayoutGrid), People (Users), Posts (Images),
Quick Bites (official quick icon), Deep Bites (official deep icon),
Material (official material icon, API section `notes`),
Articles (official articles icon), Topics (Hash, no # in label),
Tags (Tag), Mentors (UserCheck). Official icons are the exact
`OfficialTypeIcon` artwork from PR #148 at 16px, on a white badge when
the pill is active for contrast.
Enum mapping verified: search sections Quick=`shorts`,
Deep=`videos`/`more_videos`, Material=`notes` (Back-end saved kinds also
map quick_bites->short, deep_bites->video, material->note). URL sync
`?tab=quick_bites|deep_bites|material|...`, tablist a11y, selected pill
auto-scrolls into view, one row on desktop, horizontal scroll with edge
fades on compact widths. Quick/Deep tabs render real shorts/videos
sections; empty state is honest when the API returns none.

## Sticky controls + header search icon (2027-01-01)

Search bar + filter pills (and filter panel) are sticky just below the
fixed main header (`top: var(--fg-header-h)`, 64px desktop / 58px
mobile), blurred page background, content scrolls underneath; mentors
aside offset adjusted below the sticky controls. Main header
(`Navbar.jsx`) no longer has a search input on Explore/Search — only a
44px search icon (active state on `/search`) opening `/search?focus=1`,
which autofocuses the sticky input. Cmd/Ctrl+K elsewhere opens Search
with focus; on `/search` it focuses the input. Network keeps its own
chat search (no duplicate header icon). Header suggestions dropdown
removed with the input; search suggestions live on the Search page.

## Typing suggestions dropdown (2027-01-01, founder screenshot)

YouTube-style dropdown under the sticky search bar while typing:
query suggestions (history icon for matching recent searches, search icon
otherwise, bold completion like YouTube) plus a Videos section with
4–6 real Quick/Deep Bites (thumbnail, duration badge when available,
2-line title, creator) opening the public slug page only
(`contentPath`, never CDN/backend URLs). Keyboard up/down/enter/esc,
aria combobox/listbox/option + aria-activedescendant, hover highlight,
outside-click close, skeleton rows, honest empty state, graceful error
(local recent/trending suggestions still show).

APIs used: debounced (250ms) `getGraphQLSearch({query, limit:8})` with
REST `/search?q=&limit=8` fallback — the same real search sections as
results. Backend gap: no query-suggestion/autocomplete endpoint exists
(verified by code search); suggestions are derived in
`mergeSuggestions` from matching recent searches (localStorage),
trending topics, and titles/tags of real result sections, deduped,
prefix matches first. A real `/search/suggestions?q=` endpoint would
replace the derivation. Video rows come from `shorts`/`videos` sections
via `extractVideoSuggestions` (thumbnail_url/thumbnail, duration fields,
creator fields; items without slug/id are skipped).

Double-clear bug fix: native `::-webkit-search-cancel-button` hidden
(`.search-main-input`), only the custom clear × remains when typed.

Popular mentors scale with width (founder add-on): 2 columns default
desktop, 3 columns >=1600px (container 1560px, aside 560–680px),
4 columns >=2100px ultrawide (container 1920px, aside 760–920px);
16 real suggested creators fetched so wider grids fill with equal-height
cards, sticky aside scrolls internally, no dead space/overflow.

## Strict relevance fix (2027-01-01, founder bug: irrelevant suggestions)

Root causes: (1) video suggestions had no relevance filter — first 5
shorts/videos from broad API sections showed for any query; (2) stale
videos from the previous query stayed visible while typing a new one;
(3) suggestions used raw substring matching, so "hi" matched
"this"/"machine". Fix in `src/lib/searchDiscovery.js`: every query
token must match a candidate token (exact / prefix / joined-form
webdev~web development / edit-distance-1 fuzzy for tokens >= 5 chars);
recent/trending only when matching; videos filtered + ranked
title > tag > creator; no match = honest empty state, never filler.
Main results: relevant items ranked first per section, nothing dropped
(semantic matches + pagination intact). Tests: relevance cases in
`tests/searchDiscovery.test.js` (webdev must not show css/html).
Backend endpoint wiring: dropdown primary source is
`GET /api/v2/search/suggestions?q=&limit=` (Back-end PR #221; response suggestions[{text,type}], videos[{id,slug,title,thumbnail,duration,creator,targetUrl}], people, topics, source; silent 200-empty source=unavailable on error) (OpenSearch, separate backend
PR). Coded defensively (`normalizeSuggestionsResponse` accepts
{suggestions,videos} / {data:{...}} / {results} / {sections} / array);
404/network/500 fails silently with no error UI and falls back to the
strict-relevance local derivation. Endpoint results pass the same
relevance guard.
