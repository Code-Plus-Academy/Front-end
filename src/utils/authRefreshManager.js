/**
 * FocusGram Web Auth Refresh & Session Resilience Coordinator
 *
 * Centralizes:
 * - Machine-readable terminal vs transient refresh error classification
 * - JWT format validation prior to queuing/caching
 * - Single-flight mutex + cross-tab coordination (navigator.locks + BroadcastChannel + storage fallback)
 * - Correlation ID generation
 */

export const TERMINAL_REFRESH_CODES = new Set([
  'REFRESH_TOKEN_MISSING',
  'REFRESH_TOKEN_INVALID',
  'REFRESH_TOKEN_REVOKED',
  'REFRESH_TOKEN_EXPIRED',
  'REFRESH_TOKEN_REPLAYED',
  'TOKEN_REUSE_DETECTED',
  'SESSION_EXPIRED',
  'SESSION_REVOKED',
  'INVALID_REFRESH_TOKEN',
  'TOKEN_REQUIRED',
]);

export const AUTH_SYNC_CHANNEL_NAME = 'focusgram_auth_sync';
export const AUTH_STATUS_EVENT = 'focusgram:auth-status';
const REFRESH_LOCK_NAME = 'focusgram_auth_refresh';
const REFRESH_STORAGE_LOCK_KEY = 'focusgram_refresh_inflight_at';
const REFRESH_STORAGE_RESULT_KEY = 'focusgram_refresh_completed_at';
const REFRESH_LOCK_TTL_MS = 8000;
const RECENT_REFRESH_WINDOW_MS = 4000;

export function generateCorrelationId() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    if (typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
    if (typeof globalThis.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      globalThis.crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  }
  return '00000000-0000-4000-8000-' + Math.floor(Date.now()).toString(16).padStart(12, '0').slice(-12);
}

export function isValidJwtFormat(token) {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  const parts = trimmed.split('.');
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

export function isAuthUnauthenticatedError(err) {
  if (!err) return false;
  if (err?.extensions?.code === 'UNAUTHENTICATED' || err?.code === 'UNAUTHENTICATED') {
    return true;
  }
  return err?.response?.status === 401;
}

export function classifyRefreshFailure(error) {
  const status = error?.response?.status ?? null;
  const data = error?.response?.data;
  const serverCode =
    (typeof data?.code === 'string' && data.code) ||
    (typeof data?.error === 'string' && data.error) ||
    (typeof data?.error?.code === 'string' && data.error.code) ||
    null;
  const correlationId =
    data?.correlation_id ||
    error?.response?.headers?.['x-correlation-id'] ||
    error?.correlationId ||
    null;

  // No HTTP response -> timeout, offline, DNS/TLS/proxy drop -> transient
  if (!error?.response) {
    return {
      outcome: 'transient',
      code: error?.code || 'NETWORK_ERROR',
      status: null,
      clearCredentials: false,
      correlationId,
    };
  }

  // Server errors, rate-limits, timeouts -> transient, MUST preserve session
  if (status >= 500 || status === 429 || status === 408) {
    return {
      outcome: 'transient',
      code: serverCode || 'SERVICE_UNAVAILABLE',
      status,
      clearCredentials: false,
      correlationId,
    };
  }

  // Definitive auth rejection from /auth/refresh -> terminal
  if (status === 401 || status === 403) {
    return {
      outcome: 'terminal',
      code: serverCode || (status === 403 ? 'ACCESS_DENIED' : 'REFRESH_TOKEN_INVALID'),
      status,
      clearCredentials: true,
      correlationId,
    };
  }

  if (serverCode && TERMINAL_REFRESH_CODES.has(serverCode)) {
    return {
      outcome: 'terminal',
      code: serverCode,
      status,
      clearCredentials: true,
      correlationId,
    };
  }

  // Anything unexpected (e.g., proxy 200 HTML missing JWT) -> transient
  return {
    outcome: 'transient',
    code: serverCode || 'MALFORMED_REFRESH_RESPONSE',
    status,
    clearCredentials: false,
    correlationId,
  };
}

function readStorageNumber(storage, key) {
  try {
    const raw = storage?.getItem?.(key);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createRefreshCoordinator({
  performRefresh,
  getStorage = () => (typeof window !== 'undefined' ? window.localStorage : null),
  getLocks = () => (typeof navigator !== 'undefined' ? navigator.locks : null),
  createBroadcastChannel = (name) =>
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(name) : null,
  onBroadcastEvent = null,
  maxTransientRetries = 1,
  retryDelayMs = 120,
} = {}) {
  let inflightPromise = null;
  let lastLocalRefreshAt = 0;

  let channel = null;
  try {
    channel = createBroadcastChannel(AUTH_SYNC_CHANNEL_NAME);
    if (channel && typeof channel.addEventListener === 'function') {
      channel.addEventListener('message', (event) => {
        if (event?.data && onBroadcastEvent) {
          onBroadcastEvent(event.data);
        }
      });
    } else if (channel) {
      channel.onmessage = (event) => {
        if (event?.data && onBroadcastEvent) {
          onBroadcastEvent(event.data);
        }
      };
    }
  } catch {
    channel = null;
  }

  const broadcast = (message) => {
    try {
      channel?.postMessage?.(message);
    } catch {
      // Ignore closed/unsupported channel errors
    }
  };

  const executeUnderCrossTabMutex = async (task) => {
    const locks = getLocks();
    if (locks && typeof locks.request === 'function') {
      return locks.request(REFRESH_LOCK_NAME, task);
    }

    const storage = getStorage();
    const waitStartedAt = Date.now();
    while (storage) {
      const lockAt = readStorageNumber(storage, REFRESH_STORAGE_LOCK_KEY);
      if (!lockAt || Date.now() - lockAt > REFRESH_LOCK_TTL_MS) {
        break;
      }
      if (Date.now() - waitStartedAt > REFRESH_LOCK_TTL_MS) {
        break;
      }
      await sleep(40);
    }

    try {
      storage?.setItem?.(REFRESH_STORAGE_LOCK_KEY, String(Date.now()));
    } catch {
      // Ignore storage quota errors
    }

    try {
      return await task();
    } finally {
      try {
        storage?.removeItem?.(REFRESH_STORAGE_LOCK_KEY);
      } catch {
        // Ignore cleanup errors
      }
    }
  };

  const runSingleFlight = async ({ staleAccessToken = null, force = false } = {}) => {
    if (inflightPromise) {
      return inflightPromise;
    }

    inflightPromise = (async () => {
      return executeUnderCrossTabMutex(async () => {
        const storage = getStorage();
        const currentStoredToken = storage?.getItem?.('cpa_access_token') || null;
        const completedAt = readStorageNumber(storage, REFRESH_STORAGE_RESULT_KEY);

        // If another tab just completed a refresh after our failing request used staleAccessToken,
        // adopt the newly stored valid JWT instead of burning the rotated single-use refresh token.
        if (
          !force &&
          isValidJwtFormat(currentStoredToken) &&
          currentStoredToken !== staleAccessToken &&
          (staleAccessToken !== null || (completedAt > 0 && Date.now() - completedAt < RECENT_REFRESH_WINDOW_MS)) &&
          Date.now() - lastLocalRefreshAt > 100
        ) {
          return currentStoredToken;
        }

        const operationId = generateCorrelationId();
        let newToken = null;
        for (let attempt = 0; ; attempt += 1) {
          try {
            newToken = await performRefresh({ operationId, attempt });
            break;
          } catch (attemptErr) {
            const classification = classifyRefreshFailure(attemptErr);
            const canRetryTransient =
              attempt < maxTransientRetries &&
              !classification.clearCredentials &&
              classification.status !== 429 &&
              attemptErr?.code !== 'MALFORMED_REFRESH_RESPONSE';
            if (!canRetryTransient) {
              throw attemptErr;
            }
            const jitter = Math.floor(Math.random() * 40);
            await sleep(retryDelayMs + jitter);
          }
        }
        if (!isValidJwtFormat(newToken)) {
          const invalidErr = new Error('Refresh response did not contain a valid JWT access token');
          invalidErr.code = 'MALFORMED_REFRESH_RESPONSE';
          throw invalidErr;
        }

        lastLocalRefreshAt = Date.now();
        try {
          storage?.setItem?.('cpa_access_token', newToken);
          storage?.setItem?.(REFRESH_STORAGE_RESULT_KEY, String(lastLocalRefreshAt));
        } catch {
          // Ignore storage write failure
        }

        broadcast({ type: 'TOKEN_REFRESHED', accessToken: newToken, at: lastLocalRefreshAt });
        return newToken;
      });
    })();

    try {
      return await inflightPromise;
    } finally {
      inflightPromise = null;
    }
  };

  const dispose = () => {
    try {
      channel?.close?.();
    } catch {
      // Ignore
    }
  };

  return {
    runSingleFlight,
    broadcast,
    dispose,
  };
}
