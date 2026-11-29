import { baseApiUrl } from '../api/axios';
import {
  extractSsoTransaction,
  getStoredSsoTransaction,
  persistSsoTransaction,
  stripAuthCredentialsFromRedirect,
} from './authRedirects.js';

const AUTH_REDIRECT_KEY = 'cpa_auth_redirect';
const LEGACY_KEYS = ['cpa_auth_return', 'cpa_post_login_redirect'];

/**
 * Validates whether a target URL is an authorized and safe redirect destination.
 * Only allows relative paths or domains matching Code Plus Academy and local dev environments.
 */
export function isAuthorizedRedirect(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return false;

  const trimmed = urlStr.trim();
  if (!trimmed) return false;

  // Safe relative paths starting with / (e.g. /feed, /notes/123, /creator/dashboard)
  // Banned: protocol-relative //evil.com or windows path traversal /\evil.com
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return true;
  }

  // Banned: javascript: or data: schemes
  if (trimmed.toLowerCase().startsWith('javascript:') || trimmed.toLowerCase().startsWith('data:')) {
    return false;
  }

  try {
    const url = new URL(trimmed);
    
    // Check same-origin
    if (typeof window !== 'undefined' && url.origin === window.location.origin) {
      return true;
    }

    const hostname = url.hostname.toLowerCase();

    // Allow *.codeplusacademy.in, codeplusacademy.in, and exact registered Simulation Arena host
    if (
      hostname === 'codeplusacademy.in' ||
      hostname.endsWith('.codeplusacademy.in') ||
      hostname === 'simularena.vercel.app'
    ) {
      return true;
    }

    // Allow local development ports
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.localhost')) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Extracts and authorizes a URL-based redirect target from search query, URL, or plain path.
 */
export function getRedirectTarget(input, fallback = null) {
  if (!input) return fallback;
  
  let candidate = null;

  if (typeof input === 'object' && input !== null) {
    if (input instanceof URLSearchParams) {
      candidate = input.get('next') || input.get('redirectTo') || input.get('redirect');
    } else if (input.search) {
      const params = new URLSearchParams(input.search);
      candidate = params.get('next') || params.get('redirectTo') || params.get('redirect');
    }
  } else if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.startsWith('?') || trimmed.includes('=')) {
      const params = new URLSearchParams(trimmed.startsWith('?') ? trimmed : `?${trimmed}`);
      candidate = params.get('next') || params.get('redirectTo') || params.get('redirect');
    }
    
    // If not found in query params but the input itself is a valid candidate URL/path
    if (!candidate && (trimmed.startsWith('/') || trimmed.startsWith('http://') || trimmed.startsWith('https://'))) {
      candidate = trimmed;
    }
  }

  if (!candidate) return fallback;

  try {
    const decoded = decodeURIComponent(candidate);
    if (isAuthorizedRedirect(decoded)) {
      return decoded;
    }
  } catch {
    if (isAuthorizedRedirect(candidate)) {
      return candidate;
    }
  }

  return fallback;
}

/**
 * Stores the validated URL-based redirect target in sessionStorage before OAuth redirects.
 */
export function setStoredRedirect(target) {
  if (typeof window === 'undefined') return;
  const authorized = getRedirectTarget(target, null);
  if (authorized) {
    sessionStorage.setItem(AUTH_REDIRECT_KEY, authorized);
  }
}

/**
 * Retrieves the stored redirect target from sessionStorage.
 */
export function getStoredRedirect() {
  if (typeof window === 'undefined') return null;
  
  const target = sessionStorage.getItem(AUTH_REDIRECT_KEY);
  if (target && isAuthorizedRedirect(target)) {
    return target;
  }

  // Check legacy keys
  for (const key of LEGACY_KEYS) {
    const legacyTarget = sessionStorage.getItem(key);
    if (legacyTarget && isAuthorizedRedirect(legacyTarget)) {
      return legacyTarget;
    }
  }

  return null;
}

/**
 * Clears all stored auth redirect keys from sessionStorage.
 */
export function clearStoredRedirect() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(AUTH_REDIRECT_KEY);
  for (const key of LEGACY_KEYS) {
    sessionStorage.removeItem(key);
  }
}

export {
  stripAuthCredentialsFromRedirect,
  isSimulationArenaRequest,
  extractSsoTransaction,
  buildSsoAuthorizePayload,
  persistSsoTransaction,
  getStoredSsoTransaction,
  clearStoredSsoTransaction,
} from './authRedirects.js';

/**
 * Constructs an OAuth initialization URL for Google/GitHub while preserving
 * either the PKCE SSO transaction (for registered apps) or the relative/safe
 * return target. Never appends tokens or user JSON.
 */
export function buildOAuthUrl(provider, searchOrPath = null) {
  if (typeof window === 'undefined') return '';

  const ssoTx = extractSsoTransaction(searchOrPath) || getStoredSsoTransaction();
  if (ssoTx) {
    persistSsoTransaction(ssoTx);
  } else {
    const target = getRedirectTarget(searchOrPath) || getStoredRedirect() || null;
    if (target) {
      setStoredRedirect(target);
    }
  }

  const origin = window.location.origin;
  const query = new URLSearchParams({ origin });

  if (ssoTx) {
    query.set('client_id', ssoTx.client_id);
    query.set('redirect_uri', ssoTx.redirect_uri);
    query.set('response_type', 'code');
    query.set('code_challenge', ssoTx.code_challenge);
    query.set('code_challenge_method', 'S256');
    query.set('state', ssoTx.state);
    if (ssoTx.scope) {
      query.set('scope', ssoTx.scope);
    }
  } else {
    const target = getRedirectTarget(searchOrPath) || getStoredRedirect() || null;
    if (target) {
      const cleanTarget = stripAuthCredentialsFromRedirect(target);
      query.set('redirect', cleanTarget);
      query.set('next', cleanTarget);
    }
  }

  let apiRoot = baseApiUrl || 'https://api.codeplusacademy.in/api';
  if (!apiRoot.startsWith('http://') && !apiRoot.startsWith('https://')) {
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    apiRoot = isLocalhost ? 'http://localhost:3001/api' : 'https://api.codeplusacademy.in/api';
  }

  return `${apiRoot}/auth/${provider}?${query.toString()}`;
}

