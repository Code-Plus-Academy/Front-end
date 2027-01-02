# Video detail — Open UI polish (2027-01-02)

References consulted (21ar/open-ui, DESIGN.md guides read via GitHub; recordings not scrubbed):
- `2137516517` YouTube — close match: video surface, tap/swipe tab behaviour, like micro-interaction vocabulary.
- `1224534587` YouTube Shorts Like — adapted: immediate press feedback that settles back (clap/save press scale, reduced-motion off). Not copied visually.
- `2490988602` Instagram — different constraint: sheets/panels expand to content instead of fixed tall shells (comments panel sizes to content, caps + scrolls past cap).

Screenshot findings fixed:
1. Comments panel was fixed ~640px tall even with 0 comments (huge empty box, composer far below, floating Messages pill overlapping it). Capped panel now height:auto with max-height cap; list scrolls only past cap; empty state compact.
2. Description tag wall (12 chips) always visible. Collapsed shows 6 + "+N more"; Show more expands text + all tags. Text clamp is 4 lines (no mid-line cut).
3. Recommended vs Quick Bites: DOM order now matches visual order (Recommended grid first, Quick Bites rail after) — focus/screen-reader order fixed, flex `order` removed.
4. Quick Bites cards were click-only divs. Now real buttons with aria-labels, 44px arrows, focus-visible rings, reduced-motion scroll, broken-thumbnail fallback (no alt-text spill).
5. Action row: 44px targets, aria-pressed on Clap/Save, press feedback, focus-visible, reduced-motion respected.

Unchanged: video card design, player internals, colours/type/spacing tokens, layout grid (1280/24/32, sticky side, 1024/768 breakpoints).

Verify: tests/videoDetailLayout.test.js 8/8; esbuild JSX compile OK for 3 files. Logged-in visual check remains founder's.
