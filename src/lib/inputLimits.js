// Shared input limits + plain-text security helpers (single source of truth).
// Client-side validation is UX/defence-in-depth only; the backend MUST
// enforce the same limits server-side (see PR description endpoint list).
export const INPUT_LIMITS = Object.freeze({
  displayName: 50,
  username: 30,
  bio: 300, // matches pre-existing Settings bio cap/counter
  location: 60,
  websiteUrl: 200,
  socialHandle: 100,
  skill: 30,
  maxSkills: 15,
  postCaption: 2200, // matches pre-existing NewPost MAX_CAPTION_LENGTH
  videoTitle: 200, // matches pre-existing NewPost title slice
  videoDescription: 2000,
  articleTitle: 150,
  articleDescription: 1000,
  materialTitle: 150,
  materialDescription: 1000,
  comment: 1000,
  message: 2000,
  searchQuery: 100,
  supportSubject: 120,
  supportMessage: 2000,
  phone: 13, // +91 + 10 digits
  otp: 6,
});

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG = /<\/?[a-zA-Z][^>]*>/g;

/** Strip HTML/script tags + control chars from a plain-text field. */
export function sanitizePlainText(value, { multiline = false } = {}) {
  let text = String(value ?? '');
  text = text.replace(/<script[\s\S]*?<\/script\s*>/gi, '');
  text = text.replace(/<style[\s\S]*?<\/style\s*>/gi, '');
  text = text.replace(HTML_TAG, '');
  text = text.replace(CONTROL_CHARS, '');
  if (!multiline) text = text.replace(/[\r\n\t]+/g, ' ');
  return text;
}

/** Sanitize + hard-cap a plain-text value to `limit` characters. */
export function clampInput(value, limit, opts) {
  return sanitizePlainText(value, opts).slice(0, limit);
}

/** Bio: multiline, collapse 3+ blank lines to one blank line, cap 300. */
export function sanitizeBio(value) {
  return clampInput(value, INPUT_LIMITS.bio, { multiline: true })
    .replace(/\n{3,}/g, '\n\n');
}

export function validateUsername(value) {
  const username = String(value ?? '').trim().replace(/^@/, '');
  if (username.length < 3) return { ok: false, error: 'Username must be at least 3 characters' };
  if (username.length > INPUT_LIMITS.username) return { ok: false, error: `Username must be at most ${INPUT_LIMITS.username} characters` };
  if (!/^[a-zA-Z0-9_.]+$/.test(username)) return { ok: false, error: 'Username can only contain letters, numbers, underscores and dots' };
  if (/^\.|\.$|\.\./.test(username)) return { ok: false, error: 'Username cannot start/end with a dot or contain consecutive dots' };
  return { ok: true, value: username };
}

/**
 * Validate a user-supplied URL. Only http/https allowed — javascript:,
 * data:, vbscript:, file: etc. are rejected. Bare domains get https://.
 * Returns { ok, value } where value is the normalized URL or '' if empty.
 */
export function validateHttpUrl(value, limit = INPUT_LIMITS.websiteUrl) {
  const raw = String(value ?? '').trim();
  if (!raw) return { ok: true, value: '' };
  if (raw.length > limit) return { ok: false, error: `Link must be at most ${limit} characters` };
  if (/[\s<>"']/.test(raw)) return { ok: false, error: 'Link contains invalid characters' };
  const scheme = raw.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (scheme && !/^https?$/i.test(scheme[1])) {
    return { ok: false, error: 'Only http:// or https:// links are allowed' };
  }
  const candidate = scheme ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { ok: false, error: 'Only http:// or https:// links are allowed' };
    }
    if (!url.hostname.includes('.')) return { ok: false, error: 'Enter a valid website link' };
    return { ok: true, value: url.toString() };
  } catch {
    return { ok: false, error: 'Enter a valid website link' };
  }
}

/** Safe href for display: returns URL only if http/https, else null. */
export function safeHttpHref(value) {
  const result = validateHttpUrl(value, 2048);
  return result.ok && result.value ? result.value : null;
}

export function sanitizeSkills(skills) {
  const seen = new Set();
  const out = [];
  for (const skill of Array.isArray(skills) ? skills : []) {
    const clean = clampInput(skill, INPUT_LIMITS.skill).trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= INPUT_LIMITS.maxSkills) break;
  }
  return out;
}

/** Keep only digits and a single leading + (rejects letters as typed). */
export function sanitizePhoneInput(value) {
  const raw = String(value ?? '').trim();
  const plus = raw.startsWith('+') ? '+' : '';
  return (plus + raw.replace(/\D/g, '')).slice(0, INPUT_LIMITS.phone);
}

/**
 * Indian mobile: 10 digits starting 6-9, optional +91 / 91 / 0 prefix.
 * Returns normalized +91XXXXXXXXXX.
 */
export function validateIndianMobile(value) {
  const clean = sanitizePhoneInput(value);
  if (!clean) return { ok: false, error: 'Enter your phone number' };
  let digits = clean.replace(/^\+/, '');
  if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return { ok: false, error: 'Enter a valid 10-digit Indian mobile number' };
  }
  return { ok: true, value: `+91${digits}` };
}

export function sanitizeOtp(value, length = INPUT_LIMITS.otp) {
  return String(value ?? '').replace(/\D/g, '').slice(0, length);
}
