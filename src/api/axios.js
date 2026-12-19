'use client';
/**
 * Axios instance — CPA Frontend
 *
 * Per dev_team_brief.md (TASK FE-1):
 * All HTTP calls MUST use this instance so `withCredentials: true` is always set.
 * This ensures the `cpa_token` HTTP-only cookie is sent on every request cross-origin.
 */
import axios from 'axios';
import {
  AUTH_STATUS_EVENT,
  classifyRefreshFailure,
  createRefreshCoordinator,
  generateCorrelationId,
} from '../utils/authRefreshManager';

const PROD_API_URL = 'https://api.codeplusacademy.in/api';

export let baseApiUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

if (typeof window !== 'undefined') {
  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocalhost) {
    if (!baseApiUrl || !baseApiUrl.startsWith('http') || baseApiUrl.includes('localhost')) {
      baseApiUrl = `http://${window.location.hostname}:3001/api`;
    }
  } else {
    // In production or on any remote/deployed host, baseApiUrl MUST be an absolute URL pointing to the production backend.
    // If NEXT_PUBLIC_API_BASE_URL is missing, relative (/api), or points to localhost, force PROD_API_URL.
    if (!baseApiUrl || !baseApiUrl.startsWith('http') || baseApiUrl.includes('localhost')) {
      baseApiUrl = PROD_API_URL;
    }
  }
} else {
  // Server-side
  if (!baseApiUrl || !baseApiUrl.startsWith('http') || (process.env.NODE_ENV === 'production' && baseApiUrl.includes('localhost'))) {
    baseApiUrl = process.env.NODE_ENV === 'production' ? PROD_API_URL : 'http://localhost:3001/api';
  }
}

if (baseApiUrl) {
  baseApiUrl = baseApiUrl.trim().replace(/\/+$/, '');
  if (!baseApiUrl.endsWith('/api')) {
    baseApiUrl = `${baseApiUrl}/api`;
  }
} else {
  baseApiUrl = PROD_API_URL;
}

const api = axios.create({
  baseURL: baseApiUrl,
  withCredentials: true, // REQUIRED — sends cpa_token HTTP-only cookie cross-origin
  headers: {
    'Content-Type': 'application/json',
    'X-Client': 'focusgram-web',
  },
});

api.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  if (!config.headers['X-Correlation-ID'] && !config.headers['x-correlation-id']) {
    config.headers['X-Correlation-ID'] = generateCorrelationId();
  }
  if (!config.headers['X-Client']) {
    config.headers['X-Client'] = 'focusgram-web';
  }
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('cpa_access_token');
    if (token && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return config;
});

// Auth is handled via HTTP-only cookie (withCredentials: true above).
// Access tokens live strictly in memory/localStorage and NEVER overwrite cpa_token via document.cookie.

// These endpoints return 401 as part of normal auth flow — do NOT trigger automatic /refresh loop or page redirect
const AUTH_EXPLICIT_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/verify-otp', '/auth/me', '/auth/refresh', '/career/positions'];

const emitAuthStatus = (detail) => {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(AUTH_STATUS_EVENT, { detail }));
  }
};

export const clearStoredAuthCredentials = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('cpa_access_token');
    localStorage.removeItem('cpa_refresh_token');
    localStorage.removeItem('cpa_user');
  }
  delete api.defaults.headers.common['Authorization'];
};

export const refreshCoordinator = createRefreshCoordinator({
  performRefresh: async ({ operationId } = {}) => {
    const corrId = operationId || generateCorrelationId();
    const refreshRes = await api.post('/auth/refresh', undefined, {
      headers: {
        'X-Correlation-ID': corrId,
        'X-Refresh-Operation-Id': corrId,
        'X-Client': 'focusgram-web',
      },
    });
    return refreshRes.data?.access_token || refreshRes.data?.accessToken || null;
  },
  onBroadcastEvent: (msg) => {
    if (msg?.type === 'TOKEN_REFRESHED' && msg.accessToken) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('cpa_access_token', msg.accessToken);
      }
      api.defaults.headers.common['Authorization'] = `Bearer ${msg.accessToken}`;
      emitAuthStatus({ status: 'authenticated' });
    } else if (msg?.type === 'SIGNED_OUT') {
      clearStoredAuthCredentials();
      emitAuthStatus({ status: 'unauthenticated', reason: msg.reason || 'signed_out' });
    }
  },
});

export const refreshSessionAccessToken = async ({ staleAccessToken = null, force = false } = {}) => {
  const newAccessToken = await refreshCoordinator.runSingleFlight({ staleAccessToken, force });
  api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
  emitAuthStatus({ status: 'authenticated' });
  return newAccessToken;
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url || '';
    const isExpectedAuth = AUTH_EXPLICIT_ENDPOINTS.some(path => url.includes(path));

    if (error.response?.status === 401 && !isExpectedAuth && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      const authHeader = originalRequest.headers?.['Authorization'] || originalRequest.headers?.Authorization;
      const staleAccessToken =
        typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : null;

      try {
        const newAccessToken = await refreshSessionAccessToken({ staleAccessToken });
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshErr) {
        const classification = classifyRefreshFailure(refreshErr);
        if (classification.clearCredentials) {
          clearStoredAuthCredentials();
          refreshCoordinator.broadcast({ type: 'SIGNED_OUT', reason: classification.code });
          emitAuthStatus({ status: 'unauthenticated', reason: classification.code });

          if (typeof window !== 'undefined') {
            // Only redirect to login if currently on a strictly protected route
            const protectedPrefixes = [
              '/feed', '/network', '/direct', '/saved', '/notifications',
              '/settings', '/creator/dashboard', '/posts/new',
              '/notes/upload', '/notes/colleges/add', '/support/manage',
              '/support/claims', '/support/standing'
            ];
            const currentPath = window.location.pathname;
            const isProtectedRoute = protectedPrefixes.some(prefix => currentPath.startsWith(prefix));

            if (isProtectedRoute && !currentPath.startsWith('/login') && !currentPath.startsWith('/register')) {
              const next = encodeURIComponent(currentPath + window.location.search);
              window.location.href = `/login?next=${next}&reason=session_expired`;
            }
          }
        } else {
          // Transient outage / 429 / 5xx / network error: preserve tokens & cached profile
          emitAuthStatus({
            status: 'temporarily_unavailable',
            reason: classification.code,
            correlationId: classification.correlationId,
          });
        }
        return Promise.reject(refreshErr);
      }
    }

    // Let the error propagate so components can show their own error messages
    return Promise.reject(error);
  }
);

// Response interceptor — map backend error codes to user-friendly messages
export const ERROR_MAP = {
  EMAIL_EXISTS:           'An account with this email already exists.',
  INVALID_CREDENTIALS:    'Incorrect email or password.',
  EMAIL_NOT_VERIFIED:     'Please verify your email first.',
  ACCOUNT_DEACTIVATED:    'Your account has been deactivated. Contact support.',
  TOKEN_INVALID_OR_EXPIRED: 'This link has expired. Request a new one.',
  TOKEN_ALREADY_USED:     'This link has already been used.',
  PROFESSIONAL_REQUIRED:  'This action requires a Professional account.',
  AUTH_REQUIRED:          'Please sign in to continue.',
  ADMIN_REQUIRED:         'You don\'t have permission to access this page.',
  NOT_FOUND:              'The requested resource was not found.',
  ONBOARDING_INCOMPLETE:  'Please complete onboarding to access this feature.',
};

export const getErrorMessage = (error) => {
  const payload = error?.response?.data?.error;
  if (payload && typeof payload === 'object') {
    return ERROR_MAP[payload.code] || payload.message || 'Something went wrong. Try again.';
  }
  const code = typeof payload === 'string' ? payload : null;
  return ERROR_MAP[code] || error?.response?.data?.message || 'Something went wrong. Try again.';
};

if (typeof window !== 'undefined') {
  window.api = api;
}

export { api };
export default api;


