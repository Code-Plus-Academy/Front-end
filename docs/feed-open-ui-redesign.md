# Feed Open UI redesign — all phases (draft PR #145)

Reference: 21ar/open-ui sparse local checkout outside production
dependencies (`~/workspace/feed-openui-redesign/open-ui-ref`, plain-text
reading only). Present in that checkout: AI.md, README.md, APPS.md,
LICENSE, index.html. `guides/index.json`, `guides/`, `browse/` and
`library/` are NOT in the sparse checkout, so guide-level behaviour
could not be re-verified from recordings; principles applied are from
AI.md's decision table (persistent anchor + bounds, full state machine,
keyboard alternative to every gesture, reduced motion, resilience:
back navigation / fast repetition / slow response). App guide codes
present in APPS.md: Instagram 2490988602, Threads 2646052236,
YouTube 2137516517. The installed Thesys OpenUI skill is a different
product and was not used; no OpenUI runtime was added to the app.

## Phase 1 — chips removal (done earlier)
- Removed Home Feed explorer chip strip (All/Explore/Deep Bites/Quick
  Bites/Material/Career/Saved), its CSS, chevron and chipRowRef.
  Explore and other destinations remain via navigation and rails.
- Stories then posts, focus-visible, scroll-margin, reduced motion.

## Phase 2 — feed post redesign
- PostCard class hooks: `fg-post-card--nonvideo / --editorial / --hero`
  vs `--has-video` (strict predicate: any video anywhere in the card,
  including carousel slides). All new visual rules live in
  `src/views/feed-postcard.css`, imported by Feed.jsx only and scoped
  to non-video/editorial/hero — video card design untouched
  (clap icon stays 45px and press scale stays 0.88 on video cards).
- Counts beside clap/comment icons from real stored counters
  (clap_count, comment_count, tabular numerals, shown at 0 too).
  No share/save counter exists in the feed payload, so none is
  rendered — backend follow-up, not faked.
- Fixed dead action labels (inline `display:none` beat `sm:inline`);
  labels now show >=640px.
- Share/menu URLs use public slug (`/posts/<slug>`, id fallback only
  when no slug), never CDN/backend URLs. Post navigation also slug.
- aria-pressed on clap/save, counts in aria-labels, framer-motion
  `useReducedMotion` disables press scale, editorial action targets
  raised to 48px, light-theme fallbacks, hero no longer falls back to
  an invented Unsplash stock photo.

## Phase 3 — navigation bars
- Removed duplicate MobileBottomNav mount from Feed.jsx (RouteWrappers
  already mounts it; two fixed bars stacked on /feed).
- Header: `aria-label="Primary"`, logo is a real Link (keyboard,
  middle-click), Home/Career/Studio 44px pill targets with active
  tint + `aria-current` (Studio active state added), icon actions
  44x44, search input labelled, suggestions width clamped to viewport,
  `--fg-header-h` (58 mobile / 64 desktop) drives main top offset.
- Bottom nav: `aria-label="Primary"`, Create button labelled, active
  pill behind icon, label 10px, softer light shadow, pointer press
  feedback, chrome-hidden state also `visibility:hidden` (not
  tabbable).

## Phase 4 — sidebar / drawer
- Mobile drawer: `id` + `aria-controls`, closed drawer
  `visibility:hidden` + `inert` (links no longer focusable while
  invisible), overscroll contained, close button 44x44. Backdrop,
  Escape, scroll-lock and slide choreography preserved; all
  destinations unchanged.
- Desktop rail: one tab stop per item (removed inner
  `role="link"`/`tabIndex`), duplicate `id="items"/"endpoint"` removed,
  ctrl/cmd/middle-click opens new tab again, boundary-aware active
  matching, rows 44px, toggle 44x44, footer links 44px, active title
  700. Main offset now consumes `--fg-sidebar-offset` (RouteWrappers)
  and the stale <=1311px 92px override is removed, fixing the
  1312-1399px dead gap and pinned-state overlap.
- Desktop notifications latest-10 popup + View All untouched.

## Phase 5 — scrolling / motion
- Rail snap `x mandatory` -> `x proximity`, overscroll-x contained
  (no back-swipe chaining), scroll-padding, reduced-motion turns
  snap off; sidebar `100dvh` + overscroll contain; scroll-margin
  extended to sections/links/buttons under the sticky header.
- Infinite-scroll sentinel stall fixed: observer re-arms when
  load-more finishes, so a still-intersecting sentinel chains the
  next page; load-more error stops auto-retry (manual Retry kept).
- Loading/empty/error: aria-busy + live status on initial load,
  role=status/alert, load-more skeletons reserve height, empty state
  has Explore / Find people actions. Builder avatars lazy.
- No scroll hijacking, no pull-to-refresh, no vertical snap.
- Known remaining gap: scroll restoration on back navigation (feed
  remounts from page 1) — needs shell-level decision, not bolted on.

## Tests
- `node --test tests/feedOpenUiRedesign.test.js` — 8/8 pass
  (chips, single bottom-nav mount, scroll rules, sentinel deps,
  video scope + counts + slug share, nav aria/drawer, sidebar).
- esbuild JSX transform: Feed, PostCard, Navbar, SidebarRail,
  MobileBottomNav, RouteWrappers — pass. CSS transform — pass.
- Full Next build / visual preview NOT run (partial checkout, no
  node_modules). Founder visual preview approval required before
  merge/deploy; this PR stays draft/preview-only.

## Preserved
Routes, deep links, auth destinations, pagination cursors and
ordering, GraphQL+REST fallback, rails placement, share behaviour
(now slug), notifications panel, video card design, APIs, schemas.
No new dependencies.
