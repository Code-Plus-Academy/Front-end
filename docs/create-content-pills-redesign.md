# Create New Content — Explore-style pills redesign

Founder instruction (2026-12-31 21:11 IST): redesign the card selection like
the Explore pills with their proper respective icons, and redesign the
Create New Content page, following the open-ui process.

## Open UI research (21ar/open-ui, skill open_ui_21ar)

Inspected honestly: local `AI.md` decision table, `guides/index.json`,
YouTube app guide, Instagram app guide, and the two reference DESIGN.md
guides below. Recordings were not scrubbed frame-by-frame.

1. **Close match — reference `1219920130`** (YouTube Channel Tabs
   Interaction): horizontal tab/pill bar, direct tap + swipe, active item
   auto-scrolls to stay visible/centred, sub-filters as pill buttons that
   update instantly. Adapted: pill row scrolls the selected pill into view
   (`inline: nearest`), tap commits immediately, form below swaps.
   Changed: no gesture-tracked page slide (form state must not be lost),
   keyboard arrows + Home/End instead of swipe-only.
2. **Different constraint — reference `1639356618`** (Instagram Story
   Music Mode Shuffle): compact surface, tapping style options morphs the
   anchored preview. Adapted: single visual anchor (the pill row + hint
   line), selection feedback is border/weight only, hint text updates in
   place via aria-live. Changed: no morph/spin; reduced-motion removes
   transitions entirely.

## Interaction spec (decision table)

- State: resting = Post selected (Professional) / Community Feed (Personal);
  tap pill = commit; Article/Material are actions, never "selected";
  cancel = none needed, previous form state preserved per tab as before.
- Layout: pill row is the persistent anchor; horizontal scroll on narrow,
  centred wrap-free row on desktop, container max-width 1160 fluid.
- Motion: 180ms border/background, press scale .97; selected pill
  scrolls into view smooth; all disabled under prefers-reduced-motion.
- Visual: official icons exact (OfficialTypeIcon: quick/deep/material/
  articles), Post = gradient tile + FileImage; selected = brand-gradient
  border (same recipe as Explore ChipBar), Manrope 800 vs 600.
- Accessibility: 48px targets, aria-pressed on selectable pills,
  aria-label with hint, focus-visible ring, arrow/Home/End roving focus,
  hint announced via aria-live.
- Resilience: rapid taps idempotent (state set only), long labels nowrap
  with row scroll, back navigation unchanged, Personal guard in
  `resolveCreateType` returns null for Professional types.

## Personal vs Professional (PR #146, preserved)

Unknown/missing account type = Personal. Personal sees Community Feed +
Explore upgrade card only; pills are not rendered for Personal at all.
Admin counts as Professional. Article opens Creator Studio
(studio.codeplusacademy.in) as before; Material toast as before; all
create/upload flows unchanged.

## Responsive

Fluid container (max-w 1160, width 100%), clamp() heading/subtitle/pill
type, 100dvh min-height, safe-area bottom padding, pill row scrolls on
320px phones, centred on desktop/ultrawide without stretching. Verified
by code inspection + tests only — visual check across viewports is the
founder/CI preview step (not rendered locally).

## Files

- `src/views/NewPost.jsx` — pills, header, container
- `src/lib/createContentTypes.js` — pure selection model
- `tests/createContentTypes.test.js` — 7 tests
