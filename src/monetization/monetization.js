/**
 * Creator monetization contract v1 (Phase 2 wiring, draft PR #128).
 *
 * Hard rules enforced here:
 * - Direct versioning only: final URLs are /api/v1/... with header
 *   `X-FocusGram-Contract-Version: 1` and `schemaVersion: 1` in bodies.
 *   The shared axios instance (src/api/axios.js) already has a baseURL
 *   ending in `/api`, so paths below are `/v1/...` relative to that base.
 *   (Mismatch vs existing routes: the rest of the app calls unversioned
 *   paths such as /account/consent and /notes/creator/my on the same base.
 *   Monetization must NOT copy that; it is versioned from day one.)
 * - The client never calculates revenue, eCPM, platform fee, holdback,
 *   tax/TDS, net, eligibility or payout amounts, and never asserts KYC or
 *   tax status. Every number rendered is a server-returned integer
 *   minor-unit field, formatted for display only with integer (BigInt)
 *   string math — no float money math anywhere in this module.
 * - Fail closed: unconfigured policy / KYC / payout provider / consent /
 *   age gate, an unknown error code, a missing field, a non-integer money
 *   field, or a schemaVersion mismatch all render an explicit blocked
 *   state and no money figures are derived locally.
 * - Copy may promise only an eligible opportunity to earn, never earning
 *   or payout itself.
 */

export const CONTRACT_VERSION = '1';
export const SCHEMA_VERSION = 1;
export const CONTRACT_HEADER = 'X-FocusGram-Contract-Version';

/** Relative to the axios baseURL (which ends in /api) => /api/v1/... */
export const MONETIZATION_PATHS = Object.freeze({
  statement: '/v1/creator/earnings/statement',
  payoutRequest: '/v1/creator/payouts/request',
  payoutHistory: '/v1/creator/payouts',
});

export function contractHeaders(extra = {}) {
  return { [CONTRACT_HEADER]: CONTRACT_VERSION, ...extra };
}

/**
 * Payout request body. Deliberately contains NO amount, destination,
 * revenue/eCPM, KYC or TDS fields: the server derives the payable amount
 * from its own ledger and its own KYC/tax records. The idempotency key is
 * generated once per user intent and reused verbatim on retry.
 */
export function buildPayoutRequestBody(idempotencyKey) {
  if (!idempotencyKey || typeof idempotencyKey !== 'string') {
    throw new TypeError('idempotencyKey is required');
  }
  return { schemaVersion: SCHEMA_VERSION, idempotencyKey };
}

export function newIdempotencyKey(randomUUID) {
  const uuid =
    typeof randomUUID === 'function'
      ? randomUUID()
      : globalThis.crypto?.randomUUID?.();
  if (!uuid) throw new Error('crypto.randomUUID unavailable');
  return `payout-${uuid}`;
}

/* ── Integer minor-unit display formatting (display only) ─────────────── */

const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };

/** Accept a safe-integer number, a BigInt, or an integer string. Else null. */
export function toIntegerBigInt(value) {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number' && Number.isSafeInteger(value)) {
    return BigInt(value);
  }
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) {
    return BigInt(value.trim());
  }
  return null;
}

/** Indian digit grouping (en-IN) on a digit string, integer-safe. */
function groupIndian(digits) {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  let rest = digits.slice(0, -3);
  const parts = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return [...parts, last3].join(',');
}

/**
 * Format integer minor units (paise/cents) as a display string.
 * 123456 minor INR -> "₹1,234.56". Returns null for non-integer input so
 * callers render "—" instead of inventing a number.
 */
export function formatMinor(value, currency = 'INR') {
  const minor = toIntegerBigInt(value);
  if (minor === null) return null;
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  const major = abs / 100n;
  const frac = abs % 100n;
  const symbol = CURRENCY_SYMBOLS[currency] || `${currency} `;
  const fracText = frac.toString().padStart(2, '0');
  return `${negative ? '-' : ''}${symbol}${groupIndian(major.toString())}.${fracText}`;
}

/** Format a server integer count (impressions). Null when not an integer. */
export function formatCount(value) {
  const n = toIntegerBigInt(value);
  if (n === null) return null;
  const negative = n < 0n;
  const abs = negative ? -n : n;
  return `${negative ? '-' : ''}${groupIndian(abs.toString())}`;
}

/**
 * Format server-returned basis points as a percent string using integer
 * division only: 4250 bps -> "42.50%". Clamped display range 0..10000.
 */
export function formatBpsPercent(value) {
  const bps = toIntegerBigInt(value);
  if (bps === null) return null;
  const clamped = bps < 0n ? 0n : bps > 10000n ? 10000n : bps;
  const whole = clamped / 100n;
  const frac = clamped % 100n;
  return `${whole.toString()}.${frac.toString().padStart(2, '0')}%`;
}

/* ── Fail-closed states ───────────────────────────────────────────────── */

export const FAIL_CLOSED_STATES = Object.freeze({
  POLICY_UNCONFIGURED: {
    code: 'POLICY_UNCONFIGURED',
    title: 'Monetization policy not configured',
    message:
      'Earnings are not available yet because the monetization policy has not been configured. No amount is payable until it is.',
  },
  KYC_REQUIRED: {
    code: 'KYC_REQUIRED',
    title: 'Identity verification required',
    message:
      'Complete identity (KYC) verification before a payout can be requested. Verification status is decided by the server, not entered here.',
  },
  PROVIDER_NOT_CONFIGURED: {
    code: 'PROVIDER_NOT_CONFIGURED',
    title: 'Payout provider not configured',
    message:
      'Payouts are not available yet because no payout provider is configured. Balances stay pending until one is.',
  },
  CONSENT_REQUIRED: {
    code: 'CONSENT_REQUIRED',
    title: 'Advertising consent required',
    message:
      'Ads stay off until you grant advertising consent. Nothing is loaded before consent.',
  },
  AGE_GATE_REQUIRED: {
    code: 'AGE_GATE_REQUIRED',
    title: 'Age confirmation required',
    message:
      'Ads stay off until the account is confirmed adult. Minor and unknown-age accounts never load ads.',
  },
  CONTRACT_MISMATCH: {
    code: 'CONTRACT_MISMATCH',
    title: 'Earnings unavailable',
    message:
      'The earnings response did not match contract version 1, so no figures are shown.',
  },
  UNAVAILABLE: {
    code: 'UNAVAILABLE',
    title: 'Earnings unavailable',
    message: 'Earnings could not be loaded. No figures are shown.',
  },
});

/** Map any server/error code to an explicit fail-closed state (or null). */
export function failClosedStateForCode(code) {
  if (!code || typeof code !== 'string') return null;
  return FAIL_CLOSED_STATES[code] || null;
}

export function errorCodeFrom(error) {
  const data = error?.response?.data;
  const code = data?.error?.code || data?.code || error?.code;
  return typeof code === 'string' ? code : null;
}

/* ── Statement validation: render server integers, derive nothing ────── */

const MONEY_FIELDS = [
  ['breakdown', 'grossMinor'],
  ['breakdown', 'platformFeeMinor'],
  ['breakdown', 'holdbackMinor'],
  ['breakdown', 'taxMinor'],
  ['breakdown', 'netMinor'],
  ['balances', 'pendingMinor'],
  ['balances', 'availableMinor'],
];

/**
 * Validate a statement payload. Returns { ok:true, statement } only when
 * schemaVersion is exactly 1 and every money/impression field is an
 * integer. A blocked-state code in the payload returns that state.
 * Nothing is summed, subtracted or averaged here.
 */
export function parseStatement(payload) {
  const data =
    payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  if (!data || typeof data !== 'object') {
    return { ok: false, state: FAIL_CLOSED_STATES.UNAVAILABLE };
  }
  const blocked = failClosedStateForCode(data.state || data.code);
  if (blocked) return { ok: false, state: blocked, statement: data };
  if (data.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, state: FAIL_CLOSED_STATES.CONTRACT_MISMATCH };
  }
  for (const [section, field] of MONEY_FIELDS) {
    if (toIntegerBigInt(data[section]?.[field]) === null) {
      return { ok: false, state: FAIL_CLOSED_STATES.CONTRACT_MISMATCH };
    }
  }
  for (const field of ['eligibleImpressions', 'filteredImpressions']) {
    if (toIntegerBigInt(data.impressions?.[field]) === null) {
      return { ok: false, state: FAIL_CLOSED_STATES.CONTRACT_MISMATCH };
    }
  }
  if (toIntegerBigInt(data.effectiveEcpmMinor) === null) {
    return { ok: false, state: FAIL_CLOSED_STATES.CONTRACT_MISMATCH };
  }
  return { ok: true, statement: data };
}

export function parsePayoutHistory(payload) {
  const data =
    payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  if (!data || typeof data !== 'object') {
    return { ok: false, state: FAIL_CLOSED_STATES.UNAVAILABLE, payouts: [] };
  }
  const blocked = failClosedStateForCode(data.state || data.code);
  if (blocked) return { ok: false, state: blocked, payouts: [] };
  if (data.schemaVersion !== SCHEMA_VERSION || !Array.isArray(data.payouts)) {
    return { ok: false, state: FAIL_CLOSED_STATES.CONTRACT_MISMATCH, payouts: [] };
  }
  return { ok: true, payouts: data.payouts, currency: data.currency || 'INR' };
}

/* ── API client (http client injected: the shared axios instance) ─────── */

export function createMonetizationClient(http) {
  if (!http || typeof http.get !== 'function' || typeof http.post !== 'function') {
    throw new TypeError('an http client with get/post is required');
  }
  return {
    async fetchStatement() {
      const res = await http.get(MONETIZATION_PATHS.statement, {
        headers: contractHeaders(),
      });
      return parseStatement(res.data);
    },
    async fetchPayoutHistory() {
      const res = await http.get(MONETIZATION_PATHS.payoutHistory, {
        headers: contractHeaders(),
      });
      return parsePayoutHistory(res.data);
    },
    async requestPayout(idempotencyKey) {
      const res = await http.post(
        MONETIZATION_PATHS.payoutRequest,
        buildPayoutRequestBody(idempotencyKey),
        { headers: contractHeaders({ 'Idempotency-Key': idempotencyKey }) },
      );
      return res.data;
    },
  };
}

/* ── Web ad-surface gate stubs (consent + age + Monetag flag) ─────────── */

/**
 * Monetag stays OFF unless explicitly enabled. Default off until the
 * keep/remove decision is made; enabling also still requires advertising
 * consent + confirmed adult (see ConsentGate / MonetagTag).
 */
export function isMonetagEnabled(flagValue) {
  return flagValue === 'true';
}

export function canLoadMonetag({ flagValue, advertisingAllowed } = {}) {
  return isMonetagEnabled(flagValue) && advertisingAllowed === true;
}

/**
 * Gate state for a web ad surface. Returns { allowed:true } or an explicit
 * fail-closed state. No ads before consent, ever; unknown age = blocked.
 */
export function adSurfaceGate({ consent, ageStatus, monetagFlag } = {}) {
  if (!isMonetagEnabled(monetagFlag)) {
    return { allowed: false, state: FAIL_CLOSED_STATES.PROVIDER_NOT_CONFIGURED };
  }
  if (ageStatus !== 'adult') {
    return { allowed: false, state: FAIL_CLOSED_STATES.AGE_GATE_REQUIRED };
  }
  if (!consent?.advertising) {
    return { allowed: false, state: FAIL_CLOSED_STATES.CONSENT_REQUIRED };
  }
  return { allowed: true, state: null };
}
