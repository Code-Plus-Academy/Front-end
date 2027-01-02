# Video detail redesign — 2027-01-02

Screenshot note: no readable screenshot file was attached to this task in the
workspace; the founder's written target layout was treated as the spec and the
existing page (`src/views/VideoDetailPage.jsx`, live route `app/videos/[id]`)
as the visual-language source. No colours/type/spacing scales changed.

## 1. Current layout summary
- Desktop: flex row, main column (player, title, action bar, description,
  creator cards, outcomes, resources) + 320px right rail.
- Right rail (`RecommendedVideos`): Quick Bites/Shorts horizontal row on top,
  then "Up Next" vertical list of short horizontal rows.
- Comments only in a sheet/drawer opened from the action bar; description
  sat under the action bar in the main column.
- Mobile (<900px JS): single column, recommended below resources.

## 2. Target layout spec
- Grid: `minmax(0,2fr) minmax(320px,1fr)` (~67/33), max-width 1280px,
  24px gutter, 32px outer padding. Side column sticky, top 88px.
- Main: 1 player 16:9 (unchanged internals) 2 H1 title 3 action row
  clap → share → save 4 creator row (avatar/name/follow; original-creator,
  outcomes, resources preserved after it) 5 Recommended grid 3/row
  6 Quick Bites horizontal rail with arrow buttons + scroll-snap.
- Side: 1 Description (H2, collapsed ~4 lines, Show more/less,
  `aria-expanded`) 2 Comments (count + sort from existing CommentSheet,
  capped scroll list `min(640px, 100dvh-220px)`, composer pinned at panel
  bottom). Stacked sections, not tabs: both must be visible/scannable
  beside the player without an extra click.

## 3. Wireframe
```
Desktop                          <=1024px single column
+------------------+ +-------+   +------------------+
| Player 16:9      | | Desc  |   | Player           |
| Title (H1)       | | Show+ |   | Title / actions  |
| Clap Share Save  | +-------+   | Creator          |
| Creator + Follow | | Comms |   | Recommended 3/2  |
| Recommended 3col | | count |   | Quick Bites rail |
| Quick Bites rail | | sort  |   +------------------+
+------------------+ | list^ |   | Description      |
                     | input |   | Comments         |
                     +-------+   +------------------+
```

## 4. Component tree (moved/kept/new)
- VideoDetailPage (kept) — `.vd-layout` grid (new), `.vd-side` sticky (new)
  - main: VideoPlayer (kept), H1 (kept), ActionBar (kept, comment btn
    removed, aria labels new), CPACreatorCard/OriginalCreatorCard/
    LearningOutcomes/ResourceAttachments (kept)
  - RecommendedVideos variant="grid" (new variant): Recommended grid
    (moved from rail, VideoCard vertical), Quick Bites rail (moved below
    grid, arrows/snap new)
  - aside: DescriptionCard (moved main→side, H2/aria new),
    CommentSheet inline+capped (moved sheet→side; `capped` prop new)

## 5. Responsive rules
| Breakpoint | Change | Components |
|---|---|---|
| >1024 | 2-col grid, sticky side | all |
| <=1024 | 1 col; description+comments below Quick Bites; side static | layout |
| <=768 | Recommended 2 col; Quick Bites cards 128px; padding 16; comment cap 520px/70dvh; action row wraps | grid/rail/comments |

## 6. States and edge cases
- Skeletons: page skeleton mirrors new grid (player/title/actions + desc/
  comments blocks); Recommended grid card skeletons; Quick Bites skeletons;
  comments skeleton (existing CommentSheet).
- Comments empty/error/submit-error: existing CommentSheet states retained
  (empty copy, load error + retry, action error); sort menu keyboard
  operable, Top disabled honestly when server lacks support.
- Long description: clamped, Show more/less; empty description copy added.
- Long creator/comment text: existing clamps/wrapping retained; zero claps
  shows `0`.

## 7. Accessibility
Single H1; H2 Description; Comments heading in panel; DOM order = main then
side = focus order; Quick Bites `role=region` + labelled scroll buttons +
focusable rail; clap/share/save accessible names incl. clap count;
show-more `aria-expanded`; sort `aria-label`/`aria-expanded` (existing).

## 8. Rationale and trade-offs
- Side column repurposed, not removed: description/comments are the
  watch-page conversation surface; removing the column would strand them
  below a long recommended grid.
- Comments get their own capped scroll: unbounded thread would stretch the
  sticky column past the viewport and push the composer off-screen.
- Recommended becomes a grid in main: cards get thumbnail/title/creator/
  views at readable size instead of cramped rail rows.
- Risk: two CommentSheet mounts exist (player sheet, dormant/no trigger +
  inline side). Inline is the visible one; sheet code retained for reuse.
- Risk: sticky side taller than viewport on short screens — comment cap
  uses `100dvh` so composer stays reachable; description expansion can
  still push comments down (accepted, user-initiated).
- Duplicate `src/components/videos/VideoDetailPage.jsx` (not routed) left
  untouched; live page is `src/views/VideoDetailPage.jsx`.

## 9. Implementation
Implemented in-repo (not a placeholder component): see PR files
`src/views/VideoDetailPage.jsx`, `src/components/videos/RecommendedVideos.jsx`,
`src/components/ui/CommentSheet.jsx`, `tests/videoDetailLayout.test.js`.
Existing inline-style/token system reused; no new dependencies; player
internals untouched.
