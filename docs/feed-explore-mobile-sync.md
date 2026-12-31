# Feed + Explore desktop redesign — mobile-interface sync (2026-12-31)

Founder screenshots (31 Dec): desktop feed/explore still plain (old rail,
stories card stretched across the suggested rail, explore tabs without
icons, "Notes" label), while the latest mobile interface has a grouped
sidebar (profile header, MAIN / REWARDS / EXPLORE / PREFERENCES, lavender
icon tiles, search pill, Privacy | Terms), gradient-pill explore tabs with
brand icons, and cards with Follow + source icon + 16:9 cover.

Reference: 21ar/open-ui sparse local checkout (AI.md decision table only;
guides/recordings not in sparse checkout — not claimed as inspected).
App Design Playbook applied: leading-edge alignment, semantic tokens,
short headings, 4/8/12/16/24/32 spacing, fewer redundant containers,
one icon treatment, consistent 16:9 covers, 44px targets, purposeful
100–250ms feedback, reduced-motion preserved.

## Changes
- tokens.css: --fg-brand-gradient (pink/purple/cyan from app tab pill),
  --fg-accent, --fg-tile-bg, --fg-active-bg (both themes), spacing scale,
  card/tile/pill radii.
- SidebarRail (desktop): synced to mobile sidebar — profile header with
  gradient-ring avatar + Manage your profile, MAIN (Home, Explore, Create,
  Material, Saved, Messages, Notifications), EXPLORE (Career, Studio),
  PREFERENCES footer (Settings, Help & Support), search pill,
  Privacy | Terms, lavender icon tiles, chevrons, gradient active bar.
  Expanded width 224px, offset 248px. Downloads / FOCUS Wallet remain
  app-only (install popup in mobile drawer) — no dead desktop links.
  Collapsed/hover-expand/pin behaviour preserved.
- Feed: stories moved inside the post column (mobile order stories ->
  posts); desktop empty stories card no longer spans the suggested rail.
  Suggested card radius via token. Chips stay removed (PR #145).
- Explore: tab pill keeps gradient border, gains brand-gradient icon
  tiles, 44px targets, Manrope labels; "Notes" tab displays "Material"
  (key/route unchanged); section headings for Quick Bites / Material /
  Articles with gradient icon; sticky tab bar sits under --fg-header-h.
- Video card design untouched; share = public slug unchanged.

## Verification
- node --test tests/feedExploreMobileSync.test.js — 4/4.
- esbuild JSX syntax check on touched files.
- Full Next build / visual preview: CI preview on the draft PR;
  founder visual approval before merge (preview-only rule).
