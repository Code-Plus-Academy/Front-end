# Feed Open UI redesign — phase 1

Reference: 21ar/open-ui (sparse local checkout outside production dependencies;
AI.md, README.md, APPS.md, browse/tags.md read). Guides consulted:
1219920130 YouTube Channel Tabs, 1324942783 Instagram Post Slide,
1181659079 Threads New Thread Sheet. Recordings were not scrubbed
frame-by-frame; behaviour is from guide text.

## Done in this change
- Removed Home Feed explorer chip strip (All/Explore/Deep Bites/Quick Bites/
  Material/Career/Saved), its CSS, chevron and chipRowRef. Explore and other
  destinations remain reachable via existing navigation and in-feed rails.
- Feed starts with Stories then posts; top padding tightened, no empty gap.
- Focus-visible rings, article scroll-margin under sticky header,
  prefers-reduced-motion handling.
- Empty-state copy no longer mentions a removed filter.

## Preserved
- PostCard (including video card design), pagination/infinite scroll,
  GraphQL+REST fallback, rails, suggested sidebar, MobileBottomNav, routes,
  share slug behaviour, APIs.

## Not in this phase (needs visual approval / separate PR)
- Full post-card, top-nav and sidebar redesign; bottom-sheet focus trap;
  carousel scrub. Founder preview approval required before merge/deploy.
