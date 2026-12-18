import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TERMINAL_REFRESH_CODES,
  classifyRefreshFailure,
  createRefreshCoordinator,
  generateCorrelationId,
  isAuthUnauthenticatedError,
  isValidJwtFormat,
} from '../src/utils/authRefreshManager.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

test('classifyRefreshFailure preserves credentials on network timeouts, 429, and 5xx outages', () => {
  assert.deepEqual(
    classifyRefreshFailure({ code: 'ECONNABORTED', message: 'timeout of 5000ms exceeded' }),
    {
      outcome: 'transient',
      code: 'ECONNABORTED',
      status: null,
      clearCredentials: false,
      correlationId: null,
    },
  );

  assert.deepEqual(
    classifyRefreshFailure({
      response: {
        status: 503,
        data: { code: 'SERVICE_UNAVAILABLE', correlation_id: 'corr-503' },
        headers: {},
      },
    }),
    {
      outcome: 'transient',
      code: 'SERVICE_UNAVAILABLE',
      status: 503,
      clearCredentials: false,
      correlationId: 'corr-503',
    },
  );

  assert.deepEqual(
    classifyRefreshFailure({
      response: {
        status: 429,
        data: { code: 'RATE_LIMITED' },
        headers: { 'x-correlation-id': 'corr-429' },
      },
    }),
    {
      outcome: 'transient',
      code: 'RATE_LIMITED',
      status: 429,
      clearCredentials: false,
      correlationId: 'corr-429',
    },
  );
});

test('classifyRefreshFailure marks definitive 401/403 refresh rejections as terminal', () => {
  for (const code of [
    'REFRESH_TOKEN_MISSING',
    'REFRESH_TOKEN_INVALID',
    'REFRESH_TOKEN_REVOKED',
    'REFRESH_TOKEN_EXPIRED',
    'REFRESH_TOKEN_REPLAYED',
    'TOKEN_REUSE_DETECTED',
  ]) {
    assert.equal(TERMINAL_REFRESH_CODES.has(code), true);
    const result = classifyRefreshFailure({
      response: { status: 401, data: { code }, headers: {} },
    });
    assert.equal(result.outcome, 'terminal');
    assert.equal(result.clearCredentials, true);
    assert.equal(result.code, code);
  }

  const forbidden = classifyRefreshFailure({
    response: { status: 403, data: { error: 'ACCOUNT_DEACTIVATED' }, headers: {} },
  });
  assert.equal(forbidden.outcome, 'terminal');
  assert.equal(forbidden.clearCredentials, true);
});

test('classifyRefreshFailure treats unexpected 200 malformed payloads without clearing credentials', () => {
  const err = new Error('Refresh response did not contain a valid JWT access token');
  err.code = 'MALFORMED_REFRESH_RESPONSE';
  err.response = { status: 200, data: '<html>Proxy page</html>', headers: {} };
  const result = classifyRefreshFailure(err);
  assert.equal(result.outcome, 'transient');
  assert.equal(result.clearCredentials, false);
});

test('isValidJwtFormat validates 3-segment non-whitespace JWT shape', () => {
  assert.equal(isValidJwtFormat('header.payload.signature'), true);
  assert.equal(isValidJwtFormat('not-a-jwt'), false);
  assert.equal(isValidJwtFormat('a.b.'), false);
  assert.equal(isValidJwtFormat('a.b c.d'), false);
  assert.equal(isValidJwtFormat(null), false);
});

test('isAuthUnauthenticatedError recognizes GraphQL UNAUTHENTICATED and HTTP 401', () => {
  assert.equal(isAuthUnauthenticatedError({ extensions: { code: 'UNAUTHENTICATED' } }), true);
  assert.equal(isAuthUnauthenticatedError({ response: { status: 401 } }), true);
  assert.equal(isAuthUnauthenticatedError({ response: { status: 503 } }), false);
  assert.equal(isAuthUnauthenticatedError({ message: 'Network Error' }), false);
});

test('generateCorrelationId yields UUIDv4-formatted strings', () => {
  const id = generateCorrelationId();
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});

test('createRefreshCoordinator coalesces concurrent refreshes and coordinates across tabs', async () => {
  const storage = createMemoryStorage({ cpa_access_token: 'old.jwt.token' });
  const broadcasts = [];
  let refreshCount = 0;

  const coordinatorA = createRefreshCoordinator({
    performRefresh: async () => {
      refreshCount += 1;
      await new Promise((r) => setTimeout(r, 20));
      return 'fresh.jwt.token';
    },
    getStorage: () => storage,
    getLocks: () => ({
      async request(_name, fn) {
        return fn();
      },
    }),
    createBroadcastChannel: () => ({
      postMessage(msg) {
        broadcasts.push(msg);
      },
      addEventListener() {},
      close() {},
    }),
  });

  const [t1, t2, t3] = await Promise.all([
    coordinatorA.runSingleFlight({ staleAccessToken: 'old.jwt.token' }),
    coordinatorA.runSingleFlight({ staleAccessToken: 'old.jwt.token' }),
    coordinatorA.runSingleFlight({ staleAccessToken: 'old.jwt.token' }),
  ]);

  assert.equal(refreshCount, 1);
  assert.equal(t1, 'fresh.jwt.token');
  assert.equal(t2, 'fresh.jwt.token');
  assert.equal(t3, 'fresh.jwt.token');
  assert.equal(storage.getItem('cpa_access_token'), 'fresh.jwt.token');
  assert.equal(broadcasts.length, 1);
  assert.equal(broadcasts[0].type, 'TOKEN_REFRESHED');

  // Second tab sees fresh token already stored by Tab A and skips redundant POST /auth/refresh
  const coordinatorB = createRefreshCoordinator({
    performRefresh: async () => {
      refreshCount += 1;
      return 'redundant.jwt.token';
    },
    getStorage: () => storage,
    getLocks: () => null,
    createBroadcastChannel: () => null,
  });

  const tabBToken = await coordinatorB.runSingleFlight({ staleAccessToken: 'old.jwt.token' });
  assert.equal(tabBToken, 'fresh.jwt.token');
  assert.equal(refreshCount, 1);

  coordinatorA.dispose();
  coordinatorB.dispose();
});

test('createRefreshCoordinator rejects malformed non-JWT refresh responses without wiping stored tokens', async () => {
  const storage = createMemoryStorage({ cpa_access_token: 'existing.jwt.token' });
  const coordinator = createRefreshCoordinator({
    performRefresh: async () => '<html>bad-gateway</html>',
    getStorage: () => storage,
    getLocks: () => null,
    createBroadcastChannel: () => null,
  });

  await assert.rejects(
    () => coordinator.runSingleFlight({ force: true }),
    (err) => err.code === 'MALFORMED_REFRESH_RESPONSE',
  );
  assert.equal(storage.getItem('cpa_access_token'), 'existing.jwt.token');
  coordinator.dispose();
});

test('createRefreshCoordinator reuses the same operationId across 1 transient retry for lost-response recovery', async () => {
  const store = new Map(Object.entries({ cpa_access_token: 'expired.jwt.token' }));
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };

  const seenOpIds = [];
  let attempts = 0;
  const coordinator = createRefreshCoordinator({
    retryDelayMs: 5,
    performRefresh: async ({ operationId }) => {
      attempts += 1;
      seenOpIds.push(operationId);
      if (attempts === 1) {
        const err = new Error('Gateway Timeout');
        err.response = { status: 504, data: {}, headers: {} };
        throw err;
      }
      return 'recovered.jwt.token';
    },
    getStorage: () => storage,
    getLocks: () => null,
    createBroadcastChannel: () => null,
  });

  const token = await coordinator.runSingleFlight({ staleAccessToken: 'expired.jwt.token' });
  assert.equal(token, 'recovered.jwt.token');
  assert.equal(attempts, 2);
  assert.equal(seenOpIds.length, 2);
  assert.equal(seenOpIds[0], seenOpIds[1]);

  // A subsequent distinct refresh cycle gets a brand-new operationId
  await coordinator.runSingleFlight({ force: true });
  assert.equal(seenOpIds.length, 3);
  assert.notEqual(seenOpIds[2], seenOpIds[0]);

  coordinator.dispose();
});
