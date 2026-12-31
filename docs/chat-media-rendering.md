# Chat media rendering — instructions for code agent / reviewer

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
