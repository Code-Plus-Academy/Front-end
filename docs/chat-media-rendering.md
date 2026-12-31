# Chat media rendering — instructions for code agent / reviewer

## FOR THE CODING AGENT — READ FIRST

**Counterpart (parity):** Mobile PR #229 — https://github.com/Code-Plus-Academy/Mobile/pull/229 (`docs/chat-media-rendering-spec.md` + redacted references `docs/assets/chat-references/ref-01.svg … ref-08.svg`). Read it before coding/reviewing: shared layout rules below are **identical** on web and mobile; only the implementation is platform-native (React/Next here, Flutter there). If web and mobile behaviour would differ, flag it in your PR instead of silently diverging.

**Use the open-ui skill — mandatory.** Skill: `open_ui_21ar` at `~/workspace/custom-skills/open-ui-21ar/SKILL.md` (21ar/Open UI interaction-reference library; NOT the Thesys OpenUI skill, no OpenUI runtime/packages). Before changing gestures/motion: read `SKILL.md` and the local reference `AI.md`; fetch **2 guides** on demand (one close match — chat media viewer / swipe-to-reply; one different constraint — reduced-motion or keyboard alternative); cite their **ten-digit reference codes** in your PR; establish the AI.md decision table for each interaction — **state, layout, motion, visual, accessibility, resilience**. Report honestly exactly what you inspected; never claim recordings were scrubbed if you only read text. Adapt behaviour/layout only — never WhatsApp branding, colours, icons or copy; FocusGram tokens/theme win; never modify the feed/explore video-card design.

**UI/UX requirements checklist (all mandatory):**

- [ ] Images: 1 = full-width native aspect; 2 = side-by-side; 3 = 1 large + 2 stacked; 4 = 2×2; 5+ = 4 tiles + `+N` overlay; 2px gaps, outer corners rounded only, aspect reserved before load (zero layout jump)
- [ ] Caption inside same bubble below media; time+ticks inline after caption, or overlaid bottom-right on media with scrim when no caption; HD badge bottom-left when original is high-resolution
- [ ] Video: thumbnail, centred play, duration badge, mute state; shared external video link = link-preview card with play + platform icon, never raw URL; chunked streaming always, never bypass chunking
- [ ] Link preview: image, real registrable domain prominent, platform icon, title ≤2 lines, description ≤3 lines, whole card tappable; http/https only (dangerous schemes never open); anti-phishing domain display; share/copy = public FocusGram slug only, never CDN/backend/signed URL
- [ ] Quoted reply (accent bar, sender, media label + thumbnail, click scrolls to original + highlight), forwarded label, deleted italic state, location card (map, place, address), unread divider pill, date dividers
- [ ] Group sender name header with stable per-user colour — **phone number never rendered anywhere**; 1:1 = no name header
- [ ] Bubble: max-width ~78%, own/other alignment + tokens, grouped consecutive messages (reduced adjoining radius, header once), ticks, reactions, context menu, swipe/hover reply affordance with commit/cancel
- [ ] Viewer/lightbox: opens at tapped index, prev/next + counter, keyboard Esc/arrows, zoom, caption/sender bar, video controls, focus returns to bubble on close
- [ ] Placeholders/errors: skeleton/blur while loading, broken-media icon + retry, same bubble size in every state; upload/download progress + retry
- [ ] Light + dark, narrow + wide widths; accessibility: aria labels, ≥44px tap targets, keyboard alternative for every gesture, reduced-motion paths, visible focus
- [ ] Performance: sized thumbnails, lazy load, no video init in list tiles, low-network behaviour
- [ ] Acceptance: checklist at end of this doc passes; **attach screenshots** (light+dark, each image count, video, link, quote/forwarded/deleted/location, dividers) to your PR; report backend gaps instead of faking data
- [ ] **Draft PR only — no merge/deploy without founder visual approval**

**Privacy:** redacted reference crops only (sender headers/phone numbers removed, visually verified; Mobile PR #229 holds the embedded redacted copies). Never commit or upload unredacted chat screenshots; never render a phone number as sender identity.

Founder Sayaji, 2026-12-31: WhatsApp screenshots are **layout/behaviour
references only** for how images, links and videos render in FocusGram chat.
Adapt to FocusGram branding/colours; do not copy WhatsApp branding, icons or
assets. Use skill **open_ui_21ar** (`~/workspace/custom-skills/open-ui-21ar/SKILL.md`,
read its `AI.md` decision table: state, layout, motion, visual, accessibility,
resilience) for interaction decisions. Honesty: this PR used AI.md principles
only; no Open UI recordings were scrubbed.

Privacy: reference images below are cropped copies with sender headers / phone
numbers removed and visually read back — no phone number is readable. Never
commit unredacted chat screenshots.

## References (redacted)

> Attachment note: 8 redacted crops were prepared and visually verified (no
> phone number readable), but the GitHub connector here pushes UTF-8 text
> only — a binary upload attempt double-encoded the JPEGs and was reverted.
> Upload the redacted copies to `docs/assets/chat-references/` (names
> `ref-01-collage-3.jpg` … `ref-08-deleted-collage-caption.jpg`) via GitHub
> web upload to embed them; the table below describes each reference so the
> code agent can implement without them. Never upload unredacted originals.

| Ref | Shows | Required behaviour |
| --- | --- | --- |
| `3-photo collage` | 3 photos, 1 large + 2 stacked, time bottom-right | Collage in one bubble, 2px gaps, outer radius |
| `4-photo +2` | 4-grid, `+2` overlay, caption text after | 5+ → 2×2 + `+N`; caption inside bubble |
| `Reel link card` | Thumbnail, centre play, platform icon, views/title caption | Link/video preview card, whole card tappable |
| `Forwarded` | Forwarded label above media | Italic forwarded label |
| `Quoted` | Accent bar, name, Photo label, thumbnail | Quoted reply card, click jumps to original |
| `Location` | Map, pin, place name, address | Location card |
| `Unread HD` | Unread divider pill, HD badge, forwarded | Divider pill, HD badge |
| `Deleted + caption` | Deleted message, collage + caption same bubble | Deleted italic state, caption in bubble |

## Implemented in this PR (web)

- `src/lib/chatMediaLayout.js` — pure, tested: `collageLayout` (1 full,
  2 side-by-side, 3 large+stacked, 4 grid, 5+ `+N`), `normalizeMediaItems`
  (single + `items[]/media[]/urls[]`), `safeHttpUrl` (http/https only, no
  credentials), `domainOf`, `platformFromUrl`, `formatDuration`,
  `senderLabel` (never a phone number), `senderColor`.
- `MediaMessageCard` — collage grid, aspect reserved (no layout jump),
  video thumbnail + centre play + duration badge, HD badge, error state,
  caption inside bubble, lightbox at tapped index with prev/next, counter,
  Esc/arrows, caption in viewer.
- `LinkPreviewCard` — real domain from URL (no fake default), platform label
  (Facebook/Instagram/YouTube/X/LinkedIn/GitHub), views/badge, http/https
  guard before open, title/description 2-line clamp (existing).
- `DM.jsx` — group sender name coloured (name only), forwarded label,
  deleted state, location card (only when attachment data exists), unread
  divider when backend flags `is_first_unread`, quoted thumbnail.

## Gaps — backend/data needed, do not fake

1. Multi-media send: renderer accepts `items[]`, but current send flow uploads
   one file per message; grouping consecutive media / multi-select send is a
   backend + composer task.
2. Location send, forwarded flag, deleted flag, first-unread flag: renderer
   ready, fields must come from backend (`attachment.type='location'`,
   `is_forwarded`, `is_deleted/deleted_at`, `is_first_unread`).
3. Video duration/HD/thumbnail: shown only when attachment carries
   `duration`, `hd/width`, `thumbnail_url`.
4. Share rule stays: public FocusGram slug only, never CDN/backend URL.
5. Mobile: same rendering spec applies; mobile implementation is coding
   agent's work (analysis-only rule), use these references + open_ui_21ar.

## Acceptance checklist

- [ ] 1/2/3/4/6 photos render as table above, tap opens correct index
- [ ] Video shows play + duration, plays in viewer, chunked playback intact
- [ ] Link card shows real domain/platform, dangerous schemes never open
- [ ] Quoted/forwarded/deleted/location/unread states as references
- [ ] Light + dark, narrow + wide, keyboard, reduced motion
- [ ] No phone number ever rendered as sender name
- [ ] Grouped bubbles, date dividers, caption/time placement, placeholders/errors keep bubble size
- [ ] Screenshots attached: light+dark, 1/2/3/4/6 photos, video, link, quote/forwarded/deleted/location, unread+date dividers
