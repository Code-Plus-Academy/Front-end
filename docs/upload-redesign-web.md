# Upload redesign — mobile website (analysis + implementation)

Source designs: Mobile PR #181 (Post, Quick Bites, Deep Bites, Notes/Material,
Articles) + `docs/upload-master-prompt.md`. Founder direction 2026-12-26:
analyse that redesign and deploy it on the mobile website frontend.

## What the designs require
- Light theme, clean surfaces, rounded inputs 16–20, pill buttons, chips/cards
  12–16, one accent gradient used sparingly, no logo inside editors.
- One entry chooser per content type: Post / Quick Bites / Deep Bites /
  Material / Article (Article = Creator Studio only, founder decision).
- Instagram-level publish: tap Publish, return to feed, background upload with
  %, success/failure, retry-resume, no duplicates.
- Material: exactly one compulsory classification cascade + provenance
  signature. Deep Bites: chapters in a collapsed dropdown.

## Current web upload (before this PR) — `src/views/NewPost.jsx`
- Dark design tokens (`#070a0e` bg, white text) — opposite of the design spec
  and of the light website theme.
- Only two tabs (Media Post / Video-Short), shown only to professional
  accounts; personal accounts saw no chooser at all.
- Labels still said "Long Video" / "Short / Reel" (old naming), `// mono`
  uppercase field labels.
- API logic already exists and is reused unchanged: post FormData upload
  (MAX_FILES 30), video upload with `content_type` short/long, publish-status
  job polling, Instagram import.

## Implemented in this PR (web, mobile-first)
1. Light tokens: bg `#F6F7FB`, white cards, navy `#0B0830` text, accent
   `#7050E8`; inputs radius 16; plain sentence-case labels. Code-editor block
   stays dark intentionally.
2. Content-type chooser for everyone (horizontal scroll cards on mobile):
   Post → social form; Quick Bites → video form `content_type=short`;
   Deep Bites → video form `content_type=long`; Article → opens
   studio.codeplusacademy.in (Studio-only rule); Material → honest
   "coming to web soon, use the app" message (no web Material endpoint yet —
   classification cascade + signature need backend work, see below).
3. Steps indicator: Choose → Add media → Details → Publish.
4. Naming: Quick Bites / Deep Bites everywhere in this screen; Publish pill
   button with brand gradient.
5. Professional gate for Quick/Deep publishing is unchanged (backend
   `professionalGuard`); personal accounts now see the chooser plus a clear
   note instead of a hidden tab.

## Not in this PR (needs backend / founder decisions)
- Material web upload: classification cascade (University/College/Board/
  Std/Topic), PDF signature, taxonomy endpoints.
- Deep Bites chapters dropdown, Quick Bites editor (trim/captions/cover),
  resumable signed upload sessions, idempotency keys — per Mobile PR #181
  backend-verification tables (PARTIAL/MISSING).
- Background upload % notification shell on web (publish-status page exists
  for video jobs; post upload is still a blocking request).

## Verification
- esbuild JSX syntax check passes. No API payloads changed.
- Visual check on mobile + desktop after Cloudflare deploy (frontend deploy
  was pending email/two-factor code on 2026-12-26).
