import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { webcrypto } from 'node:crypto';

test('browser refresh reuses the initiating request correlation ID', async () => {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({
      path: req.url,
      correlationId: req.headers['x-correlation-id'],
      client: req.headers['x-client'],
      authorization: req.headers.authorization,
    });
    res.setHeader('Content-Type', 'application/json');

    if (req.url === '/api/protected/data') {
      if (req.headers.authorization === 'Bearer refreshed-access') {
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true }));
      } else {
        res.writeHead(401);
        res.end(JSON.stringify({ error: 'access_expired' }));
      }
      return;
    }

    if (req.url === '/api/auth/refresh') {
      res.writeHead(200);
      res.end(JSON.stringify({ access_token: 'refreshed-access' }));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'not_found' }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const previousBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  process.env.NEXT_PUBLIC_API_BASE_URL = `http://127.0.0.1:${address.port}/api`;
  const stored = new Map();

  const localStorageMock = {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: (key) => stored.delete(key),
  };
  globalThis.localStorage = localStorageMock;
  globalThis.window = {
    location: { hostname: '127.0.0.1', pathname: '/feed', search: '' },
    crypto: webcrypto,
    localStorage: localStorageMock,
  };

  try {
    const { default: api } = await import('../src/api/axios.js?auth-correlation-test');
    const response = await api.get('/protected/data');

    assert.equal(response.status, 200);
    assert.equal(requests.length, 3);
    assert.equal(requests[0].path, '/api/protected/data');
    assert.equal(requests[1].path, '/api/auth/refresh');
    assert.equal(requests[2].path, '/api/protected/data');

    const correlationId = requests[0].correlationId;
    assert.equal(typeof correlationId, 'string');
    assert.ok(correlationId.length >= 16);
    assert.equal(requests[1].correlationId, correlationId);
    assert.equal(requests[2].correlationId, correlationId);
    assert.ok(requests.every((request) => request.client === 'focusgram-web'));
    assert.equal(stored.get('cpa_access_token'), 'refreshed-access');
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    delete globalThis.window;
    delete globalThis.localStorage;
    if (previousBaseUrl === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL;
    else process.env.NEXT_PUBLIC_API_BASE_URL = previousBaseUrl;
  }
});
