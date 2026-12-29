/**
 * Pure authentication redirect & SSO PKCE transaction utilities.
 *
 * Security invariants:
 * - Never copy bearer tokens, refresh tokens, session cookies, or serialized
 *   user profiles into redirect URLs.
 * - Only explicitly registered application identifiers (`simulation_arena`)
 *   activate Simulation Arena branding and PKCE SSO continuation.
 * - `sessionStorage` stores ONLY public non-secret SSO request parameters
 *   (never verifiers, secrets, or tokens).
 */

export const REGISTERED_SSO_CLIENT_ID = 'simulation_arena';
const SSO_TX_STORAGE_KEY = 'cpa_sso_tx';
const LEGACY_AUTH_QUERY_KEYS = Object.freeze([
  'access_token',
  'accessToken',
  'refresh_token',
  'refreshToken',
  'token',
  'cpa_access_token',
  'cpa_refresh_token',
  'cpa_token',
  'focusgram_token',
]);

const PRESERVED_TOKEN_QUERY_PATHS = ['/reset-password', '/recovery'];

/**
 * Return a clean relative URL when legacy auth credentials appear in the
 * current page query string. Reset/recovery links retain their purpose-bound
 * `token` parameter, which is consumed by those flows and never stored here.
 *
 * The caller must replace the current history entry with the returned URL;
 * this helper never reads or writes browser storage.
 */
export function stripLegacyAuthTokensFromLocation(locationLike) {
  if (!locationLike || typeof locationLike.pathname !== 'string') return null;

  const pathname = locationLike.pathname;
  if (PRESERVED_TOKEN_QUERY_PATHS.some((path) =>
    pathname === path || pathname.startsWith(path + '/')
  )) {
    return null;
  }

  const params = new URLSearchParams(String(locationLike.search || ''));
  const hasLegacyCredential = LEGACY_AUTH_QUERY_KEYS.some((key) => params.has(key));
  if (!hasLegacyCredential) return null;

  for (const key of LEGACY_AUTH_QUERY_KEYS) {
    params.delete(key);
  }

  const query = params.toString();
  const hash = typeof locationLike.hash === 'string' ? locationLike.hash : '';
  return pathname + (query ? '?' + query : '') + hash;
}


const SENSITIVE_QUERY_KEYS = [
  'token',
  'access_token',
  'accessToken',
  'refresh_token',
  'refreshToken',
  'cpa_access_token',
  'cpa_refresh_token',
  'cpa_token',
  'focusgram_token',
  'user',
];

/**
 * Remove legacy bearer/profile parameters before navigating to another app.
 */
export function stripAuthCredentialsFromRedirect(target) {
  if (typeof target !== 'string' || !target.trim()) return target;
  try {
    const url = new URL(target);
    SENSITIVE_QUERY_KEYS.forEach((key) => url.searchParams.delete(key));
    return url.toString();
  } catch {
    return target;
  }
}

function toSearchParams(input) {
  if (!input) return null;
  if (input instanceof URLSearchParams) return input;
  if (typeof input === 'object' && typeof input.search === 'string') {
    return new URLSearchParams(input.search);
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('?')) return new URLSearchParams(trimmed);
    if (trimmed.includes('://')) {
      try {
        return new URL(trimmed).searchParams;
      } catch {
        return null;
      }
    }
    if (trimmed.includes('=')) {
      return new URLSearchParams(trimmed);
    }
  }
  return null;
}

/**
 * Determines whether the request explicitly targets Simulation Arena using
 * registered client/app identifiers (never arbitrary redirect substrings).
 */
export function isSimulationArenaRequest(input) {
  const params = toSearchParams(input);
  if (!params) return false;
  const clientId = params.get('client_id');
  const app = params.get('app');
  return clientId === REGISTERED_SSO_CLIENT_ID || app === REGISTERED_SSO_CLIENT_ID;
}

/**
 * Extracts a validated PKCE S256 SSO transaction from query params.
 * Returns null unless `client_id === 'simulation_arena'`, `redirect_uri`,
 * `code_challenge`, `code_challenge_method === 'S256'`, and `state` are present.
 */
export function extractSsoTransaction(input) {
  const params = toSearchParams(input);
  if (!params) return null;

  const clientId = (params.get('client_id') || '').trim();
  const redirectUri = (params.get('redirect_uri') || '').trim();
  const responseType = (params.get('response_type') || 'code').trim();
  const codeChallenge = (params.get('code_challenge') || '').trim();
  const codeChallengeMethod = (params.get('code_challenge_method') || '').trim();
  const state = (params.get('state') || '').trim();
  const scope = (params.get('scope') || '').trim();

  if (clientId !== REGISTERED_SSO_CLIENT_ID) return null;
  if (responseType !== 'code') return null;
  if (!redirectUri || !codeChallenge || codeChallengeMethod !== 'S256' || !state) {
    return null;
  }

  return {
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state,
    ...(scope ? { scope } : {}),
  };
}

export function buildSsoAuthorizePayload(tx) {
  if (!tx || tx.client_id !== REGISTERED_SSO_CLIENT_ID) return null;
  return {
    client_id: tx.client_id,
    redirect_uri: tx.redirect_uri,
    response_type: 'code',
    code_challenge: tx.code_challenge,
    code_challenge_method: 'S256',
    state: tx.state,
    ...(tx.scope ? { scope: tx.scope } : {}),
  };
}

export function persistSsoTransaction(tx) {
  if (typeof window === 'undefined' || !tx) return;
  try {
    const clean = buildSsoAuthorizePayload(tx);
    if (clean) {
      sessionStorage.setItem(SSO_TX_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage restriction
  }
}

export function getStoredSsoTransaction() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SSO_TX_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.client_id === REGISTERED_SSO_CLIENT_ID &&
      parsed.response_type === 'code' &&
      parsed.code_challenge_method === 'S256' &&
      parsed.redirect_uri &&
      parsed.code_challenge &&
      parsed.state
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearStoredSsoTransaction() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(SSO_TX_STORAGE_KEY);
  } catch {
    // Ignore storage restriction
  }
}
