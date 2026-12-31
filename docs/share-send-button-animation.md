# Share sheet send-button animation

## REFERENCE REPO — CODING AGENT READ THIS

Founder instruction (2026-12-31): **give this reference code repo to the coding
agent so it reads it and makes a similar one** for the FocusGram share sheet.

- **Reference repo:** https://github.com/dilums/send-button-animation
- **Reference source:** https://github.com/dilums/send-button-animation/tree/main/src
- Read `src/components/SendButton.tsx` and its related components first.
  Understand the full animation sequence, timing and easing: press scale ->
  pill morphs to circle -> "Send" text shrinks away -> paper plane flies a
  curved/looping route leaving a dashed trail -> plane becomes a tick ->
  circle slides aside -> "Sent!" pill reveals.
- Then make a **similar original implementation** for the FocusGram share
  sheet send button (this PR is that web implementation — review/refine it
  against the reference behaviour, do not start from a blank guess).
- **Licence:** the reference repo has **no LICENSE file**, so do NOT copy its
  code, SVG paths, coordinates or assets verbatim. Similar behaviour, own
  code, FocusGram branding (gradient, official icons). Credit the reference
  as inspiration in the PR.
- **Parity:** Mobile spec PR https://github.com/Code-Plus-Academy/Mobile/pull/234
  defines the same behaviour for Flutter — keep states/timing consistent
  across web and mobile. Share URL stays public FocusGram slug only, never
  CDN/backend URL. Draft only, no merge/deploy without founder visual approval.

---


Founder reference (2026-12-31): https://github.com/dilums/send-button-animation/tree/main/src
"use this button animation at the share sheet when someone sends the link to someone"

## Reference and licence — honest note

- `src/components/SendButton.tsx` (motion/react): press scales the button,
  the pill morphs to a circle, "Send" text shrinks away, a paper plane flies
  along a curved SVG route leaving a trail, the plane becomes a tick, the
  circle slides aside and a "Sent!" pill is revealed.
- **The repository has no LICENSE file and no licence field in
  package.json.** Without a licence, the code is all-rights-reserved by
  default, so **no code, SVG paths, coordinates or assets were copied**.
  Only the animation *behaviour* was adapted, re-implemented originally in
  CSS with FocusGram branding (cyan -> purple -> pink gradient) and the
  existing lucide Send/Check icons. No new dependency (the reference uses
  `motion`; FocusGram does not need it for this).

## What changed

- `src/components/ui/ShareSendButton.jsx` (new) — animated button:
  - idle: "Send" + plane, gradient, press scale.
  - sending: morphs to pill/circle radius, plane flies up-right along an
    arc with a dotted trail, label "Sending".
  - success: green, tick pops in, "Sent!" reveals.
  - error: red shake, "Retry".
  - `prefers-reduced-motion`: flight/shake/trail disabled, static labels.
  - Keyboard focus ring, `aria-label` with recipient name, `aria-busy`,
    visually-hidden `aria-live="polite"` status.
- `src/lib/sendButtonState.js` (new) — pure state machine
  idle -> sending -> success/error -> idle/retry, double-send guard,
  labels, success/error hold durations (shorter for reduced motion).
- `src/components/ui/ShareSheet.jsx`:
  - Send bar uses `ShareSendButton` (was: plain button + spinner).
  - Success no longer closes the sheet instantly: the plane -> tick ->
    "Sent!" animation plays (~1.1s, 350ms reduced-motion), then closes.
  - Failure shows the error/retry state on the button (was: toast only),
    then returns to idle; retry sends again.
  - Double-send guard in `handleSendDM` (was: button disabled only).
  - Per-recipient avatar overlay shows a bouncing plane while sending to
    that person (was: spinner); existing green "Sent" badge unchanged.
  - Share URL untouched: still the public FocusGram page URL built from
    origin + type + contentId/slug — never a CDN/backend URL.

## Tests

`node --test tests/sendButtonState.test.js` — state transitions,
double-send prevention, labels, reduced-motion holds.
Visual check still needed in preview (light/dark, mobile sheet).
