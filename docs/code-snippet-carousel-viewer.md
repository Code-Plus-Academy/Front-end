# Code Snippet Carousel Slide + Full-Screen Editor Viewer

## Phase 1 findings (audited 2027-01-01)
- Creation: `src/views/NewPost.jsx` (~L751-774) embeds code as markdown fence
  in `description`: caption + ```lang + code + ```, POST /posts multipart.
  No separate code field is sent.
- Readers: `src/components/posts/CodeSnippetCard.jsx` `extractCodeBlock()`
  (first fence only), `detectLanguage()`, regex highlighter building HTML +
  DOMPurify + dangerouslySetInnerHTML. Rendered below caption, outside carousel.
- Field payload: `src/api/graphql.js:494` maps `code_snippet/code_language/
  code_title`; PostCard/SocialPostLayout prefer it. Backend search:
  `code_language` = 0 hits in Back-end — no such column; fence is canonical.
  `code_snippet` in backend = message type alias + taxonomy + telemetry only.
- Carousel: `MediaCarousel` in `PostCard.jsx` (framer-motion, drag overlay,
  dots, counter, chevrons, arrow keys), exported to SocialPostLayout/PostDetail.
  Media from `extractAllPostMedia()` (media/media_items/files/media_urls/images).
- Packages installed: dompurify, framer-motion, lucide-react. No prism/shiki/
  swiper — none added; tokenizer is local and renders React text tokens.

## Phase 2 payload
| Field | Type | Required | Notes |
|---|---|---|---|
| description fence lang | string | no | generic/auto -> detectLanguage |
| description fence code | string | yes | trimmed at creation; cap 20000 chars in normalizer |
| post.code_snippet | string? | no | wins over fence when present |
| post.code_language | string? | no | default detect |
| post.code_title | string? | no | filename/title |
Ordering: media (creation order) then code slide(s). Legacy posts unchanged.
Multiple fences now become multiple code slides (previously only first shown).

```ts
type CodeSlide = { kind:'code'; code:string; language:string|null; title:string|null };
type MediaSlide = { kind:'image'|'video'; storage_url?:string; media_url?:string; url?:string };
type PostSlide = CodeSlide | MediaSlide;
```
Gesture matrix: inline horizontal swipe = carousel paginate (drag overlay);
tap code/Expand = fullscreen; Copy button above overlay, no swipe trap;
fullscreen 2D scroll owns gestures, Esc/Close exits, prev/next in toolbar.

## Decision: native component, not static image
Crisp/selectable/copyable/searchable, theme-aware, lightweight. Static raster
only for OG/push/legacy surfaces (not implemented here, no such consumer found).

## Implementation
- `src/lib/codeSlides.js` normalization + safe tokenizer (no innerHTML).
- `src/components/posts/CodeSlide.jsx` inline preview (header, copy, expand,
  line numbers, truncation fade) + FullScreenCodeViewer (portal, 100dvh,
  wrap toggle, A-/A+, gutter, status bar, Esc, focus restore, slide nav).
- `MediaCarousel` accepts code slides; PostCard + SocialPostLayout build
  unified slides; separate code card removed on those surfaces.
- Backend: no change needed. Follow-up (optional, additive): persist
  code_snippet/language/title columns + serializer to avoid fence parsing.

## Verification
node --test tests/codeSlides.test.js 5/5; esbuild syntax OK on touched JSX.
Visual/logged-in check pending founder. Mobile: separate spec (coding agent).
