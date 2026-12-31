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
  maxLinks: 6, // one slot per supported platform (website + 5 socials)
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
    if (url.username || url.password) return { ok: false, error: 'Links with embedded credentials are not allowed' };
    stripTrackingParams(url);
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


// ─── Profile links: per-platform URL checking ────────────────────────────────
// Founder 2026-12-31: "Use official icons. Use full screen to accept urls
// with proper url checking." One slot per platform; max INPUT_LIMITS.maxLinks.
export const LINK_PLATFORMS = Object.freeze([
  { key: 'github', label: 'GitHub', hosts: ['github.com'], placeholder: '@username or https://github.com/username' },
  { key: 'linkedin', label: 'LinkedIn', hosts: ['linkedin.com'], placeholder: 'username or https://linkedin.com/in/username' },
  { key: 'instagram', label: 'Instagram', hosts: ['instagram.com'], placeholder: '@username or https://instagram.com/username' },
  { key: 'twitter', label: 'X', hosts: ['x.com', 'twitter.com'], placeholder: '@handle or https://x.com/handle' },
  { key: 'youtube', label: 'YouTube', hosts: ['youtube.com'], placeholder: '@handle or https://youtube.com/@handle' },
  { key: 'website', label: 'Personal Website', hosts: [], placeholder: 'https://yoursite.com' },
]);

const TRACKING_PARAMS = /^(utm_.+|igsh|igshid|si|feature|fbclid|gclid|mc_cid|mc_eid|ref_src|ref_url)$/i;
export function stripTrackingParams(url) {
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
  return url;
}

const HANDLE_RULES = {
  // [regex, min, max, hint]
  github: [/^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/, 'GitHub username: letters, numbers and single hyphens, max 39 characters'],
  instagram: [/^(?!.*\.\.)[a-zA-Z0-9._]{1,30}$/, 'Instagram username: letters, numbers, dots and underscores, max 30 characters'],
  twitter: [/^[a-zA-Z0-9_]{1,15}$/, 'X handle: letters, numbers and underscores, max 15 characters'],
  linkedin: [/^[a-zA-Z0-9][a-zA-Z0-9-]{2,99}$/, 'LinkedIn slug: letters, numbers and hyphens'],
  youtubeHandle: [/^[a-zA-Z0-9._-]{3,30}$/, 'YouTube handle: 3-30 letters, numbers, dots, hyphens or underscores'],
};

function linkError(platform, msg) { return { ok: false, platform, error: msg }; }
function linkOk(platform, value, handle) {
  return { ok: true, platform, value, handle, label: value.replace(/^https:\/\/(www\.)?/, '') };
}

/**
 * Validate + normalize a profile link for one platform. Accepts a bare
 * username/handle OR a full URL on that platform's own domain; returns the
 * canonical https URL. Wrong-platform domains, dangerous schemes, embedded
 * credentials, spaces/control chars and >200 chars are rejected. Tracking
 * params (igsh, utm_*, si, feature, ...) are stripped. Empty => ok, value ''.
 */
export function validatePlatformLink(platform, value) {
  const meta = LINK_PLATFORMS.find(p => p.key === platform);
  if (!meta) return { ok: false, platform, error: 'Unknown link platform' };
  const raw = String(value ?? '').trim();
  if (!raw) return { ok: true, platform, value: '', handle: '', label: '' };
  if (raw.length > INPUT_LIMITS.websiteUrl) return linkError(platform, `Link must be at most ${INPUT_LIMITS.websiteUrl} characters`);
  if (/[\s<>"'\u0000-\u001F\u007F]/.test(raw)) return linkError(platform, 'Link contains invalid characters');
  const scheme = raw.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (scheme && !/^https?$/i.test(scheme[1])) return linkError(platform, 'Only http:// or https:// links are allowed');
  if (platform === 'website') {
    const r = validateHttpUrl(raw);
    return r.ok ? linkOk(platform, r.value, '') : linkError(platform, r.error);
  }

  // URL form: has a scheme, or starts with a domain-like host.
  const looksLikeUrl = Boolean(scheme) || /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/|$)/.test(raw);
  let segments = null;
  if (looksLikeUrl) {
    let url;
    try { url = new URL(scheme ? raw : `https://${raw}`); } catch { return linkError(platform, `Enter a valid ${meta.label} link`); }
    if (url.username || url.password) return linkError(platform, 'Links with embedded credentials are not allowed');
    const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, '');
    if (!meta.hosts.includes(host)) return linkError(platform, `This must be a ${meta.hosts[0]} link`);
    stripTrackingParams(url);
    segments = url.pathname.split('/').filter(Boolean).map(s => { try { return decodeURIComponent(s); } catch { return s; } });
    if (platform === 'youtube' && url.searchParams.get('channel_id')) segments = ['channel', url.searchParams.get('channel_id')];
  } else {
    segments = [raw.replace(/^@/, '')];
    if (platform === 'youtube' && raw.startsWith('@')) segments = [raw]; // keep @handle marker
    if (platform === 'linkedin' && /^(in|company)\//i.test(raw)) segments = raw.split('/').filter(Boolean);
  }

  const bad = (hint) => linkError(platform, hint);
  if (platform === 'github') {
    if (segments.length !== 1 || !HANDLE_RULES.github[0].test(segments[0])) return bad(HANDLE_RULES.github[1]);
    return linkOk(platform, `https://github.com/${segments[0]}`, segments[0]);
  }
  if (platform === 'instagram') {
    const h = segments[0]?.replace(/^@/, '');
    if (segments.length !== 1 || !HANDLE_RULES.instagram[0].test(h) || h.startsWith('.') || h.endsWith('.')) return bad(HANDLE_RULES.instagram[1]);
    return linkOk(platform, `https://instagram.com/${h}`, h);
  }
  if (platform === 'twitter') {
    const h = segments[0]?.replace(/^@/, '');
    if (segments.length !== 1 || !HANDLE_RULES.twitter[0].test(h)) return bad(HANDLE_RULES.twitter[1]);
    return linkOk(platform, `https://x.com/${h}`, h); // twitter.com normalizes to x.com
  }
  if (platform === 'linkedin') {
    // Bare slug => /in/<slug>; a URL must carry /in/ or /company/ explicitly
    // (so linkedin.com/feed/ is not mistaken for a profile).
    const [kind, slug] = segments.length === 1 && !looksLikeUrl ? ['in', segments[0]] : segments;
    if (!['in', 'company'].includes(kind?.toLowerCase()) || !slug || segments.length > 2 || !HANDLE_RULES.linkedin[0].test(slug)) {
      return bad('Use linkedin.com/in/your-name (or /company/name)');
    }
    return linkOk(platform, `https://linkedin.com/${kind.toLowerCase()}/${slug}`, slug);
  }
  if (platform === 'youtube') {
    const [first, second] = segments;
    if (first?.startsWith('@')) {
      const h = first.slice(1);
      if (segments.length !== 1 || !HANDLE_RULES.youtubeHandle[0].test(h)) return bad(HANDLE_RULES.youtubeHandle[1]);
      return linkOk(platform, `https://youtube.com/@${h}`, `@${h}`);
    }
    if (first === 'channel' && /^UC[a-zA-Z0-9_-]{20,}$/.test(second || '') && segments.length === 2) {
      return linkOk(platform, `https://youtube.com/channel/${second}`, second);
    }
    if ((first === 'c' || first === 'user') && second && segments.length === 2 && HANDLE_RULES.youtubeHandle[0].test(second)) {
      return linkOk(platform, `https://youtube.com/${first}/${second}`, second);
    }
    if (segments.length === 1 && HANDLE_RULES.youtubeHandle[0].test(first)) {
      return linkOk(platform, `https://youtube.com/@${first}`, `@${first}`);
    }
    return bad('Use youtube.com/@handle, /channel/UC... or /c/name');
  }
  return linkError(platform, `Enter a valid ${meta.label} link`);
}
