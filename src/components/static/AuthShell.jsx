// AuthShell — Polygon-style visual shell for the existing auth flows
// (login / register / signup / forgot-password / reset-password).
//
// PRESERVATION RULE: this component changes NO form logic. It renders
// {children} untouched inside a frame and restyles the existing
// AuthTerminalLayout markup (.auth-root/.auth-header/.auth-panel/…) with
// scoped CSS overrides only — the same technique AuthTerminalLayout itself
// already uses for its .simulation-arena-login variant. Handlers, API calls,
// OTP/MFA, route guards and redirects all stay in the original components.
//
// No hooks and no 'use client': safe to import from the server-component
// pages that export `metadata` (login, register) and from the existing
// 'use client' pages (signup, forgot-password, reset-password) alike.
//
// Specificity note: the auth components inject their own <style> tags AFTER
// this one in the DOM, so every override below is scoped under .fg-auth
// (higher specificity) and uses !important only where the original rule
// already does. Token remapping does most of the work: Login/RegisterFlow/
// RecoveryFlow styles read var(--bg-panel), var(--text), var(--border-input)
// etc., so redefining those tokens under .fg-auth re-skins every step,
// including register steps and OTP cells, without touching their markup.
const INK = '#1F2430', LINE = '#E8E2F2', PAPER = '#FFFBF4';
const MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';
const GRAD = 'linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)';

const CSS = `
.fg-auth{box-sizing:border-box;background:${PAPER};color:${INK};color-scheme:light;
  font-family:Inter,system-ui,-apple-system,sans-serif;min-height:100svh;
  /* vars RecoveryFlow reads inline with dark fallbacks */
  --primary:#6D28D9;--secondary:#6D28D9;--outline:#7A6AA0}
.fg-auth *{box-sizing:border-box}
.fg-auth-frame{max-width:1440px;margin:0 auto;min-height:100svh;display:flex;flex-direction:column;
  border-left:1px solid ${LINE};border-right:1px solid ${LINE};
  background-image:linear-gradient(to right,rgba(31,36,48,.075) 1px,transparent 1px),
    linear-gradient(to bottom,rgba(31,36,48,.04) 1px,transparent 1px);
  background-size:calc(100%/12) 100%,100% 96px}
/* Children arrive as fragments (Helmet + <style> + .auth-root, plus
   RegisterFlow's own <style>): a <style> must never become a flex item. */
.fg-auth-frame>style{display:none!important}
.fg-auth-frame>.auth-root{flex:1;min-height:0}

/* ── Light Polygon tokens for BOTH OS themes (founder: light/clean) ──
   [data-auth-theme] is set by AuthTerminalLayout from prefers-color-scheme;
   remapping both values keeps the shell light without touching that logic. */
.fg-auth [data-auth-theme="dark"],.fg-auth [data-auth-theme="light"]{
  --bg:transparent;--bg-header:#fff;--bg-panel:#fff;--bg-titlebar:#fff;
  --bg-input:#fff;--bg-social:#fff;--bg-syslog:#FBF8FF;--bg-footer:#fff;
  --bg-error:rgba(220,38,38,.06);
  --border:${LINE};--border-top:transparent;--border-input:#D8CDEF;
  --border-social:${LINE};--border-header:${LINE};--border-footer:${LINE};
  --border-syslog:${LINE};--border-tb:${LINE};
  --text:${INK};--text-muted:#4B5563;--text-dim:#6B7280;--text-dimmer:#9CA3AF;
  --text-label:#6D28D9;--text-prompt:#8B3DFF;--text-time:#7A6AA0;
  --text-social:#333333;--text-footer:#555555;
  --accent:#6D28D9;--accent-hover:#5B21B6;--accent-link:#6D28D9;
  --accent-link-h:#8B3DFF;--accent-bypass:#9CA3AF;--accent-cur:#8B3DFF;
  --shadow:0 24px 64px rgba(139,61,255,.13),0 4px 18px rgba(31,36,48,.06);
  --glow:0 10px 28px rgba(139,61,255,.25);--glow-h:0 14px 36px rgba(139,61,255,.35);
  --kw-class:#6D28D9;--kw-name:${INK};--kw-brace:#9CA3AF;
  --error-border:#DC2626;--error-text:#B91C1C}

/* Vanta net canvas (fixed layer) would cover the grey grid. Hide only the
   layer that actually contains a canvas; if :has is unsupported the rule is
   dropped and the original background simply shows — nothing breaks.
   The three.js/vanta scripts still load; removing them needs a component
   edit, out of scope for a wrap-only redesign. */
.fg-auth .auth-root>div:first-child:has(canvas){display:none!important}
/* RegisterFlow paints its own dark fixed gradient + grid via ::before/::after */
.fg-auth .register-shell::before{background:
  radial-gradient(circle at 18% 12%,rgba(139,61,255,.10),transparent 34%),
  radial-gradient(circle at 84% 10%,rgba(34,195,238,.10),transparent 30%)!important}
.fg-auth .register-shell::after{display:none!important}

.fg-auth .auth-root{background:transparent;color:${INK};min-height:100%;
  font-family:Inter,system-ui,-apple-system,sans-serif}

/* ── Existing header → Polygon top bar (no second header added) ── */
.fg-auth .auth-header{margin:0;border:0;border-bottom:1px solid ${LINE};border-radius:0;
  background:#fff;min-height:64px;padding:10px 24px}
.fg-auth .auth-badge{background:#F5F0FF;color:#6D28D9;border:1px solid ${LINE};
  border-radius:99px;font-family:${MONO};font-size:10px;letter-spacing:.12em;padding:5px 11px}
.fg-auth .auth-nav-links a{font-family:${MONO};font-size:12px!important;letter-spacing:.14em;
  text-transform:uppercase;color:${INK}!important}
.fg-auth .auth-nav-links a:hover{color:#6D28D9!important}
.fg-auth .auth-help-btn{color:#6B7280;border-radius:50%;padding:8px}
.fg-auth .auth-help-btn:hover{color:#6D28D9;background:#F5F0FF}

/* ── Panel → soft card with gradient top edge ──
   max-width is deliberately NOT set: AuthTerminalLayout injects
   panelMaxWidth (520 login/recovery, 580/880 register) and that must win. */
.fg-auth .auth-main{margin:0;padding:48px 20px 56px}
.fg-auth .auth-panel{position:relative;background:#fff;border:1px solid ${LINE};
  border-top:1px solid ${LINE};border-radius:20px;box-shadow:var(--shadow)}
.fg-auth .auth-panel::before{content:'';position:absolute;top:-1px;left:-1px;right:-1px;height:5px;
  border-radius:20px 20px 0 0;background:${GRAD};pointer-events:none}
/* Terminal chrome (traffic dots / PROTOCOL / PID / closing brace) is
   decoration; the simulation-arena variant already hides it the same way. */
.fg-auth .auth-titlebar,.fg-auth .auth-close{display:none!important}
.fg-auth .auth-body{padding:38px 36px 34px}
.fg-auth .auth-class-header{margin-bottom:26px}
.fg-auth .kw-class,.fg-auth .kw-brace{display:none!important}
.fg-auth .auth-class-header h1{font-size:32px;line-height:1.12;letter-spacing:-.03em;
  font-weight:650;color:${INK};margin:0 0 10px}
.fg-auth .auth-desc{font-size:15px;line-height:1.6;color:#4B5563}

/* ── Fields: dropdown-style soft fields ── */
.fg-auth .auth-form{gap:18px}
.fg-auth .auth-label{font-family:${MONO};font-size:11px;letter-spacing:.13em;color:#6D28D9}
.fg-auth .auth-input-wrap{min-height:54px;padding:12px 16px;background:#fff;
  border:1px solid #D8CDEF;border-radius:14px;gap:10px}
.fg-auth .auth-input-wrap:hover{border-color:#B79CED}
.fg-auth .auth-input-wrap:focus-within{border-color:#8B3DFF!important;background:#fff;
  box-shadow:0 0 0 3px rgba(139,61,255,.16)!important}
.fg-auth .auth-prompt{color:#8B3DFF;font-family:${MONO}}
.fg-auth .auth-input{font-family:Inter,system-ui,sans-serif!important;font-size:16px!important;
  color:${INK}!important}
.fg-auth .auth-input::placeholder{color:#9CA3AF!important}
.fg-auth [data-auth-theme] .auth-input:-webkit-autofill,
.fg-auth [data-auth-theme] .auth-input:-webkit-autofill:focus{
  -webkit-box-shadow:0 0 0 1000px #fff inset!important;-webkit-text-fill-color:${INK}!important}
.fg-auth select,.fg-auth textarea.auth-textarea{width:100%;min-height:54px;padding:12px 44px 12px 16px;
  border:1px solid #D8CDEF;border-radius:14px;background:#fff;color:${INK};font:inherit;font-size:16px;
  appearance:none;-webkit-appearance:none;cursor:pointer;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236D28D9' stroke-width='2.4'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 16px center}
.fg-auth select:focus,.fg-auth textarea.auth-textarea:focus{outline:2px solid #8B3DFF;
  outline-offset:1px;border-color:#8B3DFF}
.fg-auth .otp-digit-cell{border-radius:14px!important;background:#fff!important;color:${INK}!important}
.fg-auth .otp-digit-cell:focus{border-color:#8B3DFF!important;
  box-shadow:0 0 0 3px rgba(139,61,255,.18)!important}
.fg-auth .terms-checkbox{accent-color:#6D28D9}
/* OtpInput (recovery MFA) hard-codes dark Tailwind cells: bg-[#0a0f1d]/80 */
.fg-auth input[class*="bg-[#0a0f1d]"]{background:#fff!important;color:${INK}!important;
  border:1px solid #D8CDEF!important;border-radius:14px!important;caret-color:#8B3DFF}

/* ── Buttons ── */
.fg-auth .auth-btn-primary{min-height:54px;padding:14px 24px;border-radius:14px;background:${GRAD};
  font-family:Inter,system-ui,sans-serif;font-size:15px;font-weight:700;letter-spacing:.01em;
  text-transform:none;box-shadow:0 12px 28px rgba(139,61,255,.28)}
.fg-auth .auth-btn-primary:hover{background:${GRAD};filter:brightness(1.06);
  box-shadow:0 16px 36px rgba(139,61,255,.36);transform:translateY(-1px)}
.fg-auth .auth-btn-social{min-height:50px;border-radius:14px;background:#fff;
  border:1px solid ${LINE};color:#333;font-family:Inter,system-ui,sans-serif;
  font-size:14px;letter-spacing:.01em;text-transform:none}
.fg-auth .auth-btn-social:hover{border-color:#C9B8F2;color:#6D28D9;background:#FBF8FF}
.fg-auth .auth-btn-back{border-radius:14px!important}
.fg-auth .auth-divider{font-family:${MONO};font-size:11px;color:#9CA3AF}
.fg-auth .auth-error{border:1px solid rgba(220,38,38,.25);border-left:3px solid #DC2626;
  border-radius:12px;font-size:13px;letter-spacing:0}
.fg-auth .auth-footer-text{font-size:14px;color:#4B5563}
.fg-auth .auth-footer-text a{color:#6D28D9;font-weight:700}
.fg-auth .auth-bypass{font-family:${MONO};font-size:11px;color:#6D28D9}

/* ── Register choice cards / chips / stepper ── */
.fg-auth .choice-card,.fg-auth .privacy-card,.fg-auth .identity-tip-card,
.fg-auth .parental-consent-card,.fg-auth .professional-subtype-section{
  background:#fff;border:1px solid ${LINE};border-radius:18px;color:${INK}}
.fg-auth .choice-card:hover{border-color:#C9B8F2;transform:translateY(-2px);
  box-shadow:0 14px 34px rgba(139,61,255,.12)}
.fg-auth .choice-card.is-selected{border-color:#8B3DFF!important;background:#F5F0FF!important;
  box-shadow:0 0 0 2px rgba(139,61,255,.25)!important}
.fg-auth .choice-chip{border-radius:99px;background:#fff;border:1px solid ${LINE};color:${INK}}
.fg-auth .choice-chip.is-selected{background:#6D28D9;border-color:#6D28D9;color:#fff}
.fg-auth .interest-chip.is-selected{background:#6D28D9!important;border-color:#6D28D9!important;color:#fff!important}
.fg-auth .reg-stepper-line-fill{background:${GRAD}}
.fg-auth .reg-step.is-active .reg-step-icon{border-color:#8B3DFF;background:#8B3DFF;
  box-shadow:0 0 16px rgba(139,61,255,.4)}
.fg-auth .criteria-badge{background:#F3F0FA;color:#6B7280}
.fg-auth .criteria-badge.valid{background:rgba(16,185,129,.14);color:#047857}

/* ── System log kept (it carries status), restyled as a soft mono card ── */
.fg-auth .auth-syslog{background:#FBF8FF;border:1px solid ${LINE};border-radius:14px;padding:16px 18px}
.fg-auth .auth-syslog-title{font-family:${MONO};color:#7A6AA0}
.fg-auth .auth-log-line{font-family:${MONO};font-size:11px}
.fg-auth .log-text{color:${INK}}.fg-auth .log-dim{color:#6B7280}.fg-auth .log-time{color:#7A6AA0}

/* RecoveryFlow status boxes use inline dark backgrounds; attribute selectors
   match the serialized rgb() value. No match = original look, never broken. */
.fg-auth [style*="background: rgb(13, 13, 26)"],
.fg-auth [style*="background: rgb(13, 26, 13)"],
.fg-auth [style*="background: rgb(26, 13, 13)"],
.fg-auth [style*="background: rgb(13, 13, 13)"]{
  background:#FBF8FF!important;border:1px solid ${LINE}!important;border-radius:18px!important}
.fg-auth [style*="background: rgb(13, 13, 26)"] h2,
.fg-auth [style*="background: rgb(13, 26, 13)"] h2,
.fg-auth [style*="background: rgb(26, 13, 13)"] h2{color:${INK}!important}
.fg-auth [style*="color: rgb(252, 165, 165)"]{color:#B91C1C!important}

/* ── Existing footer → Polygon footer strip ── */
.fg-auth .auth-page-footer{background:#fff;border-top:1px solid ${LINE};padding:24px}
.fg-auth .auth-page-footer a{font-family:${MONO};font-size:11px;letter-spacing:.13em;color:#555}
.fg-auth .auth-page-footer a:hover{color:#6D28D9}
.fg-auth .auth-page-footer p{font-family:${MONO};font-size:11px;letter-spacing:.1em;color:#9CA3AF}

.fg-auth :focus-visible{outline:2px solid #8B3DFF;outline-offset:2px}
@media(max-width:640px){
  .fg-auth-frame{border-left:0;border-right:0}
  .fg-auth .auth-header{padding:10px 16px}
  .fg-auth .auth-main{padding:24px 14px 36px}
  .fg-auth .auth-panel{border-radius:18px}
  .fg-auth .auth-body{padding:28px 20px 24px}
  .fg-auth .auth-class-header h1{font-size:26px}
}
@media(prefers-reduced-motion:reduce){
  .fg-auth *,.fg-auth *::before,.fg-auth *::after{
    animation-duration:.01ms!important;transition-duration:.01ms!important}
}
`;

export default function AuthShell({ children }) {
  return (
    <div className="fg-auth">
      <style>{CSS}</style>
      <div className="fg-auth-frame">{children}</div>
    </div>
  );
}
