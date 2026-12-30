/**
 * Consent + age gate for third-party tracking / advertising tags (audit R6).
 *
 * Fail-closed rules:
 * - No stored decision          -> nothing loads.
 * - Analytics consent only      -> GA + first-party telemetry may load.
 * - Advertising consent         -> Monetag may load.
 * - GTM loads only when BOTH are granted, because the container can fire
 *   analytics and advertising tags that this repo cannot see.
 * - Consiva loads only after a granted decision (it is a third-party script;
 *   it must not run before consent just to ask for consent).
 * - Minors and unknown-age visitors (signed out, or no date of birth on the
 *   account) never load any of the above, whatever the stored consent says.
 *   This mirrors the back-end telemetry eligibility rule (missing DOB is
 *   treated as a minor).
 */

export const CONSENT_STORAGE_KEY = 'cpa_cookie_consent_v2';
export const CONSENT_CHANGED_EVENT = 'cpa:consent-changed';

/**
 * Parse the stored consent value. Returns null when there is no explicit
 * decision yet (missing, malformed, or written by older code that only set
 * some fields), so callers show the banner and load nothing.
 */
export function parseConsent(raw) {
  if (!raw) return null;
  let saved;
  try {
    saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (!saved || typeof saved !== 'object') return null;
  if (typeof saved.analytics !== 'boolean' || typeof saved.advertising !== 'boolean') {
    return null;
  }
  return {
    analytics: saved.analytics,
    advertising: saved.advertising,
    functional: saved.functional !== false,
    decidedAt: typeof saved.decidedAt === 'string' ? saved.decidedAt : null,
  };
}

export function buildConsent({ analytics, advertising }, now = new Date()) {
  return {
    analytics: analytics === true,
    advertising: advertising === true,
    functional: true,
    decidedAt: now.toISOString(),
  };
}

/**
 * Age status from the back-end /account/consent payload.
 * Returns 'adult' | 'minor' | 'unknown'. Anything ambiguous is 'unknown',
 * which the gate treats the same as a minor (fail closed).
 */
export function ageStatusFromConsentPayload(payload) {
  const data = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  if (!data || typeof data !== 'object') return 'unknown';
  if (data.needs_date_of_birth === true) return 'unknown';
  if (data.is_minor === true) return 'minor';
  if (data.is_minor === false) return 'adult';
  return 'unknown';
}

/**
 * Age status from a date-of-birth string, used only as a fallback when the
 * account payload carries one. Exact 18th-birthday boundary.
 */
export function ageStatusFromDateOfBirth(dateOfBirth, now = new Date()) {
  if (!dateOfBirth) return 'unknown';
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return 'unknown';
  // Reject implausible future dates instead of trusting them.
  if (dob.getTime() > now.getTime()) return 'unknown';
  const eighteenth = new Date(dob);
  eighteenth.setFullYear(eighteenth.getFullYear() + 18);
  return eighteenth.getTime() > now.getTime() ? 'minor' : 'adult';
}

export function isAdult(ageStatus) {
  return ageStatus === 'adult';
}

export function canLoadAnalytics(consent, ageStatus) {
  return Boolean(consent?.analytics) && isAdult(ageStatus);
}

export function canLoadAdvertising(consent, ageStatus) {
  return Boolean(consent?.advertising) && isAdult(ageStatus);
}

/** GTM can fire unknown tags, so it needs both purposes granted. */
export function canLoadTagManager(consent, ageStatus) {
  return canLoadAnalytics(consent, ageStatus) && canLoadAdvertising(consent, ageStatus);
}

/** Consiva is third-party code; load it only after a granted decision. */
export function canLoadConsiva(consent, ageStatus) {
  return (
    isAdult(ageStatus) && Boolean(consent?.analytics || consent?.advertising)
  );
}
