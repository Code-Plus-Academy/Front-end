# FocusGram Creator Platform — Web Architecture & Execution Plan

**Status:** Documentation-only proposal; implementation not started  
**Date:** 2026-12-22  
**Owner:** Front-end  
**Canonical backend plan:** [Back-end architecture plan](https://github.com/Code-Plus-Academy/Back-end/blob/main/docs/creator-platform/CREATOR_PLATFORM_BACKEND_ARCHITECTURE_AND_EXECUTION_PLAN.md) (proposed path; companion PR will carry the canonical contract)

> Do not install dependencies, add routes, modify runtime code, or deploy from this PR. This PR is an implementation-ready planning handoff pending architecture/product approval.

## 1. Approved eligibility decision

**FG-CREATOR-013 — Approved:** Creator Website creation, editing, preview and publishing are restricted to Creator accounts; ordinary FocusGram account types are excluded. **FG-CREATOR-014 — Approved:** In the initial release, every account whose authoritative account type is `Creator` can use the website builder without an additional application, manual approval, verification or paid-subscription gate. Frontend entry points should follow server-provided capabilities for UX, but backend authorization is authoritative; never trust a client-side role flag. Future subscription-based access may be added through a separate feature-entitlement check while keeping Creator identity and ownership independent from subscription state. No subscription paywall or billing behavior is included initially.

## 2. Approved public URL and downgrade decisions

**FG-CREATOR-015 — Approved:** When an account loses Creator type, revoke website management/publishing immediately. Keep already-published public site and Links routes available for 15 days from the authoritative downgrade timestamp, then return HTTP 404. If Creator status is restored before expiry, restore normal eligibility subject to publication state. Cache/CDN expiry must not extend public access past the deadline.

**FG-CREATOR-016 — Approved:** Creators choose a unique custom public path on `creators.codeplusacademy.in`, e.g. `/xyz`, independent of their FocusGram username. Normalize and validate the slug, reject reserved paths, enforce global uniqueness, and resolve it to the creator through server-owned data. Username changes do not silently rewrite the custom slug.

## 3. Product experience

The web surface provides two connected creator experiences:

### A. Creator Links

Public route (host configurable):

\`/<custom-creator-slug>/links\` (for example, \`/xyz/links\`)

A polished, mobile-first Link-in-Bio directory, not a long unstructured button list. It contains:

- creator avatar, display name, handle, bio and optional verification badge (verification must come from authoritative profile state; never infer it from account type);
- prominent featured links;
- search across title, description and tags;
- category filter chips/tabs (All, Social, Videos, Courses, Products, Portfolio, Websites plus creator-defined categories);
- creator-curated collections;
- sorting: creator-defined order, newest, and popular where aggregate data is available;
- clear link cards with title, description, destination host, icon/thumbnail and accessible open action;
- empty, no-results, loading, pagination, disabled and unavailable states;
- share current page, copy individual link, copy collection URL and QR code;
- responsive mobile/desktop layouts, keyboard access and reduced-motion support.

Search and filters must be URL-addressable:
- \`?q=design\`
- \`?category=courses\`
- \`?collection=portfolio\`
- \`?sort=popular\`
- combination of supported parameters.

Use canonical query serialization, preserve browser back/forward behavior, reset invalid filters safely and make copied URLs reproduce the same filtered view. Use cursor pagination for long directories; do not fetch all creator links just to filter client-side.

### B. Creator Website

Public route:

\`/<custom-creator-slug>\` (for example, \`/xyz\`)

The website is a creator-owned, customizable landing site. Additional pages use safe slugs, for example \`/<custom-creator-slug>/about\`, \`/<custom-creator-slug>/portfolio\`, and \`/<custom-creator-slug>/contact\`. The Links directory remains a structured data surface at \`/<custom-creator-slug>/links\`; do not encode link records into Puck page JSON as the authoritative source.

Creator profile page in FocusGram should show distinct actions:
- **Creator Website** → opens the published creator website.
- **Links** → opens the organized links directory.

The website should expose a consistent return-to-FocusGram profile action. Public pages must work without FocusGram login.

## 2. Puck integration decision

Use \`@puckeditor/core\` in the existing React web app. Puck provides the editor UI and renderer; FocusGram owns:

- component registry and render functions;
- component props, default values, field definitions and categories;
- templates and starter layouts;
- auth and authorization;
- API calls and JSON persistence;
- publishing workflow, page versions and rollback;
- media references and public rendering;
- theme tokens, SEO and analytics.

Do not use Puck Cloud Pages/Auth as a second identity, CMS or persistence system. Puck data is JSON and is stored through FocusGram's backend.

### Compatibility and current repository facts

The 2026-12-22 source audit found:

- Front-end is a Next.js 16 / React 19 application with a Vite/Vinext toolchain in \`package.json\`; it also retains \`react-router-dom\` for existing view routing.
- Existing profile UI includes \`src/views/PublicProfile.jsx\`, \`src/components/profile/DesktopProfile.jsx\`, \`src/components/profile/MobileProfile.jsx\` and \`src/styles/Profile.css\`.
- Existing creator dashboard UI is \`src/views/CreatorDashboard.jsx\`.
- Existing profile display derives website and social destinations from \`website_url\`, \`github_username\` and \`social_links\`.
- The repository's \`AGENTS.md\` explicitly requires reading the installed Next.js 16 documentation under \`node_modules/next/dist/docs/\` before writing Next-specific code. The implementation agent must follow that instruction and current deprecation guidance.
- Current package versions include React 19 and Next 16; Puck official integration guidance supports React 18+ and Next.js. Pin a verified compatible Puck release and update the lockfile in implementation PR; do not install an unpinned latest dependency without compatibility checks.

Re-audit exact route ownership, SSR/RSC boundaries, deployment target (Next/Vinext/Cloudflare), CSS conventions, auth cookie behavior and build/test scripts before implementation. Do not assume the public profile component is itself the canonical Next route.

## 3. Editor UX and page composition

Approved hybrid model: creators start from a curated template and then customize it visually within FocusGram's safe component and design system.

1. Creator selects and previews a curated starter template (minimal, portfolio, educator, business/brand, video creator).
2. Puck opens the template as editable page data, not a locked theme.
3. Creator adds, removes, reorders, duplicates and configures approved components; layout primitives support responsive sections/columns with bounded nesting.
4. Creator customizes controlled theme tokens (palette, typography scale, spacing, corner radius, backgrounds and button styles) with accessible presets and contrast validation.
5. Creator previews desktop/tablet/mobile viewports, saves a draft, privately previews, publishes, unpublishes or restores a prior revision.
6. Applying another template to an existing site requires an explicit replace/merge choice, preview and confirmation; never silently overwrite customized content.

Initial component registry proposal:

- Hero / creator identity;
- Heading, paragraph and rich-text section (approved safe formatting only);
- Social profile row;
- Link collection / link cards (data resolved from structured Creator Links APIs);
- Featured FocusGram post;
- FocusGram video / QuickBite embed;
- Playlist or content grid;
- Portfolio gallery / project showcase;
- Product or course cards (only where source data is authoritative);
- Testimonials;
- About / skills;
- Contact CTA;
- Newsletter CTA (only if consent, unsubscribe and backend integration are defined);
- Divider, spacer, columns and section background/layout primitives;
- Footer and return-to-FocusGram action.

Every component must have typed props, explicit \`defaultProps\`, field validation, safe rendering, accessibility behavior, responsive defaults and versioned schema. Component names and renderer code are code-owned and allowlisted. Never create components dynamically from arbitrary creator JSON.

### Puck editor mechanics

- Render \`<Puck>\` only in the required client boundary; load its CSS using the framework's supported global CSS location.
- Load persisted initial data before mounting the editor; Puck's editor initial data is not a live server state subscription.
- Use \`onPublish\` for explicit publish/save operations. If autosave is implemented, use \`onChange\` with debounce, request cancellation/sequence protection and optimistic revision tokens.
- Do not treat client-side Puck permissions as security. Backend authorization is authoritative.
- Configure Puck permissions for product UX (e.g., restrict removal of required platform-owned shell components), but enforce ownership, publish state and component allowlist on the server.
- Add data migration/version adapters for component prop changes and test old published pages before rolling out a registry update.
- Use Puck's renderer for published JSON with the exact registry version; unknown/invalid components must fail safely and produce a controlled fallback, not execute arbitrary content.
- Provide separate editor route chrome so Puck's full-height canvas does not inherit the ordinary application header/footer unexpectedly.

## 4. URL routing and domain behavior

The public host is unresolved. Use a configuration-driven public host, never string literals scattered through components.

Candidate:
- recommended: \`creators.focusgram.com\`;
- alternative: \`creators.codeplusacademy.in\`;
- dual-host support only after canonical/alias and cookie/auth policies are approved.

Proposed paths:
- \`/@username\` — creator website;
- \`/@username/links\` — link directory;
- \`/@username/links/:collectionSlug\` — curated collection;
- \`/@username/:pageSlug\` — custom published website page;
- \`/@username/edit\` or dashboard-owned editor route — authenticated editor entry.

The implementation must reconcile path routing with the existing Next.js/Vinext/React Router architecture. Prefer host-based routing or an explicit rewrite to a creator route namespace; avoid ambiguous route collisions with current app routes. Public content should render server-side or with an indexable rendering strategy; do not ship an empty shell that requires client-side hydration before search engines see content.

Editor and preview routes must be noindex. Public pages require canonical URLs, Open Graph/Twitter metadata, sitemap policy, robots policy, correct 404/410 handling, and no accidental indexing of drafts or private pages.

## 5. Authentication and authorization

- Reuse existing FocusGram session/auth mechanisms.
- Editor route and all save/publish APIs require authenticated ownership and an authoritative `Creator` account type. All Creator-type accounts qualify initially; no extra approval/verification/subscription gate is added. Backend authorization is authoritative.
- Model future subscription restrictions as a separate server-issued feature entitlement/capability, not as the Creator role or page owner identity. Do not implement subscription gates, payment flows or billing in this release.
- Do not trust username or creator_id sent by the browser as authorization.
- On every mutation, verify server-side that the current user owns the target creator page/link.
- Protect against CSRF and cross-origin credential leakage; configure exact allowed origins after domain approval.
- Handle expired sessions without data loss: retain local draft state only as a recoverable UI buffer, then require reauthentication and revalidate server revision before saving.
- Private preview must use short-lived, unguessable preview credentials or authenticated owner access; never publish draft URLs to crawlers.
- Avoid storing access tokens in URLs, browser local storage or Puck JSON.

## 6. Link directory UI and behavior

### Search/filter behavior
- Debounce query input and cancel/ignore stale requests.
- Keep query and filters in URL state and restore on reload/back/forward.
- Search only supported fields (title, description, tags) through backend query APIs.
- Use category and collection metadata returned by backend, not hardcoded counts.
- Use cursor pagination and stable sort keys.
- Popular sort only when trusted aggregate metrics exist; define tie-breaker (created_at/id) for deterministic pagination.
- Search terms should not be logged with personal data; apply query length, normalization and rate limits.

### Sharing behavior
- Share page, collection or individual link with canonical absolute URL.
- Use Web Share API where supported; fallback to copy-to-clipboard with clear success/error state.
- Generate QR from canonical URLs; QR must not contain access tokens or draft identifiers.
- External links open safely with \`rel="noopener noreferrer"\` and clear destination disclosure where appropriate.
- Do not build a generic redirect URL from an arbitrary query parameter.

### Analytics
- Display click counts only from backend aggregates and only to authorized creator.
- Do not expose raw visitor details.
- Distinguish clicks from unique visitors only if the backend's privacy-preserving deduplication definition supports that label.
- Include a clear attribution window and bot-filtering caveat in analytics UI.

## 7. Profile integration

Extend existing profile UI rather than redesigning unrelated profile functionality.

- Add a visible but appropriately secondary Creator Website action when enabled.
- Add a Links action when enabled; it should navigate to the public link directory.
- If only one surface is enabled, show only the available action.
- If neither is enabled, preserve current profile layout.
- Owner view gets Manage Website / Manage Links entry points.
- Visitor view never sees edit controls.
- Keep legacy website/social link display intact during migration; avoid duplicate icons if creator links already contain the same destination. Product decision needed for whether legacy social links remain in profile header or are consolidated under Links.
- Respect blocked/private/deactivated creator policy and never infer verified status from account type. When Creator type is removed, immediately disable management; keep already-published public pages for the 15-day grace period, then return 404 (FG-CREATOR-015).

## 8. Performance, SEO, accessibility and resilience

- Public creator pages are cacheable by creator + published revision; drafts are private and never shared-cacheable.
- Revalidate/invalidate on publish, unpublish, rollback, custom-slug change, username/profile change and visibility changes. Enforce the downgrade grace deadline at the origin and ensure CDN/cache expiry cannot serve content beyond 15 days.
- Avoid caching viewer-specific data with public creator content.
- Lazy-load media, specify dimensions/aspect ratios, use responsive image sources and existing media delivery infrastructure.
- Keep Puck editor bundle out of public page bundle where route-level splitting is supported.
- Set payload limits and prevent huge Puck JSON documents.
- Support keyboard navigation, visible focus, screen-reader labels, color contrast, reduced motion, zoom and touch targets.
- Test no-JS/slow-network fallback and SSR hydration consistency.
- Prevent external embed trackers by default; use click-to-load or privacy-enhanced embed modes where needed.

## 9. File-level implementation map (to revalidate)

| Area | Existing anchor / proposed location | Planned responsibility |
|---|---|---|
| Profile CTA | \`src/views/PublicProfile.jsx\`, \`src/components/profile/DesktopProfile.jsx\`, \`MobileProfile.jsx\` | Creator Website and Links actions |
| Existing creator dashboard | \`src/views/CreatorDashboard.jsx\` | Add Creator Website / Links management entry points |
| Puck config | proposed \`src/creator-platform/puck.config.jsx\` | Typed allowlisted components and fields |
| Component library | proposed \`src/creator-platform/components/*\` | FocusGram-specific page blocks |
| Templates | proposed \`src/creator-platform/templates/*\` | Versioned starter layouts |
| Editor route | resolve with current Next/Vinext route map | Authenticated Puck editor, preview, save/publish |
| Public creator route | resolve with current Next/Vinext route map | SSR/SEO public website rendering |
| Links page | proposed \`src/creator-platform/links/*\` | Search, filters, collections, share and QR |
| API client | existing API client after audit | Typed calls, abort/stale-response protection |
| Tests | existing tests structure | Component, route, auth, URL-state, SSR and E2E coverage |

Do not create files at proposed paths until the source audit confirms conventions and no equivalent implementation exists.

## 10. Phased implementation plan

### W0 — Audit and contract freeze
- Re-read package/lockfile, Next 16 docs, route map, auth/session provider, API client, profile views, creator dashboard, design tokens, image pipeline, SEO metadata and tests.
- Confirm host routing and deployment platform behavior.
- Align API/DTO with Back-end and Mobile.

### W1 — Public Creator Links
- Build responsive link directory and collection pages.
- Implement query/filter URL state, cursor pagination, sharing, QR and loading/error states.
- Integrate with backend public API.
- Add profile CTAs behind feature flags.

### W2 — Creator Website renderer and templates
- Add pinned Puck dependency and lockfile change.
- Define static typed FocusGram component registry and templates.
- Render published JSON through Puck \`Render\`.
- Implement public routes, SEO and cache invalidation.

### W3 — Puck editor and publish workflow
- Add authenticated editor route and preview.
- Load drafts before editor mount.
- Save with revision conflict handling; publish/unpublish/rollback.
- Add responsive viewport preview, template chooser and safe component permissions.

### W4 — Profile/dashboard management and analytics
- Add owner management surfaces, link CRUD/reorder/categories/collections and website settings.
- Add aggregate-only analytics UI.
- Integrate Mobile handoff and deep links.

### W5 — Verification and rollout
- Cross-browser/device tests, accessibility, SEO crawler tests, security review and performance.
- Feature flags OFF by default; internal creator cohort first.
- Capture real screenshots and test links on actual domain only after DNS/cert/CORS approval.

## 11. Required verification

- \`npm ci\` with lockfile integrity; dependency/license/security review for pinned Puck version.
- Existing Next 16 build command and supported Vinext build/deploy checks as relevant to actual deployment path.
- Existing test scripts plus new unit/integration/E2E coverage.
- SSR/metadata/canonical/robots tests for public site and noindex tests for editor/drafts.
- Mobile, tablet and desktop visual regression; light/dark theme if shared app theme applies.
- Keyboard-only navigation, screen reader labels, reduced-motion and contrast checks.
- Search debounce/cancellation, stale result and URL-state round-trip tests.
- Authenticated editor, expired session, CSRF, cross-origin and cross-tenant negative tests.
- Stored XSS, dangerous URL, open redirect, unsafe embed, malformed Puck JSON and unauthorized asset tests.
- Publish revision, concurrent update, rollback and cache invalidation tests.
- External links and QR URLs must be canonical and must not leak credentials.

## 12. Acceptance criteria

- Creator can select a starter template and customize it with Puck's visual editor using only FocusGram-approved components.
- Creator can save draft, preview privately, publish, unpublish and restore a prior published revision.
- Public creator website renders correctly at the configured host and has unique SEO/share metadata.
- Creator Links page supports text search, category filters, collections, sorting, pagination and shareable URL state.
- Copy/share/QR works for the full directory, collection and individual item.
- FocusGram profile exposes the correct Website and Links actions according to creator settings.
- Visitor access never exposes draft/editor controls or private links.
- Public pages remain useful on mobile, fast networks and crawlers.
- No runtime implementation is considered complete without backend contract, mobile integration, test evidence and reviewed PRs.

## 13. Coding-agent constraints

- This PR contains no runtime code and is not authorization to implement.
- Follow root \`AGENTS.md\`; before any Next-specific code, read the installed Next 16 docs under \`node_modules/next/dist/docs/\`.
- Preserve unrelated profile/dashboard work and all existing open PRs.
- Inspect current main and exact source files before implementation; proposed paths are not guaranteed.
- Coordinate contract changes with Back-end and Mobile.
- Do not add Puck Cloud auth or page storage.
- Do not let creators author executable JS, arbitrary React, arbitrary HTML or untrusted CSS.
- No dependency updates, feature flags, deployment or production rollout until implementation approval.
- Keep implementation PRs separate from this documentation PR.

## 14. Research references

- Puck editor overview: https://puckeditor.com/docs/editor/overview
- Component configuration and fields: https://puckeditor.com/docs/editor/components-and-fields/component-configuration
- Save/render JSON data: https://puckeditor.com/docs/editor/data-and-rendering/save-and-render-pages
- Permissions: https://puckeditor.com/docs/editor/api-reference/permissions
- Official Next.js App Router recipe: https://github.com/puckeditor/puck/tree/main/recipes/next
- Official integration skill/reference: https://github.com/puckeditor/skills/blob/main/skills/puck/references/integration.md
- Puck MIT repository: https://github.com/puckeditor/puck
- Puck issue #1478: https://github.com/puckeditor/puck/issues/1478
- Puck issue #1021: https://github.com/puckeditor/puck/issues/1021

## 15. Status

- [x] Puck selected.
- [x] Creator Links and Creator Website scope recorded.
- [x] Existing Front-end profile/dashboard and framework baseline inspected.
- [x] Web implementation sequence, component library and acceptance matrix documented.
- [x] Canonical host selected: `creators.codeplusacademy.in` (DNS/TLS not yet verified).
- [x] Hybrid template-plus-visual-customization scope approved.
- [ ] API contract frozen with Back-end and Mobile.
- [ ] Implementation authorization.
- [ ] Runtime implementation and verification (not part of this PR).
