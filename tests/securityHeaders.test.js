import test from 'node:test';
import assert from 'node:assert/strict';
import nextConfig from '../next.config.mjs';

test('global response headers protect every route from framing and MIME sniffing', async () => {
  const rules = await nextConfig.headers();
  const rule = rules.find((item) => item.source === '/:path*');
  assert.ok(rule, 'a global response-header rule must exist');

  const headers = Object.fromEntries(rule.headers.map(({ key, value }) => [key.toLowerCase(), value]));
  assert.equal(headers['strict-transport-security'], 'max-age=31536000');
  assert.equal(headers['x-content-type-options'], 'nosniff');
  assert.equal(headers['x-frame-options'], 'DENY');
  assert.equal(headers['content-security-policy'], "frame-ancestors 'none'");
  assert.equal(headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.equal(headers['x-permitted-cross-domain-policies'], 'none');
  assert.equal(nextConfig.poweredByHeader, false);
});

test('existing route-specific no-index and cache rules remain configured', async () => {
  const rules = await nextConfig.headers();
  const loginRule = rules.find((item) => item.source === '/login');
  const cacheRule = rules.find((item) => item.source === '/((?!_next/static|_next/image|favicon.ico).*)');

  assert.ok(loginRule);
  assert.ok(loginRule.headers.some(({ key, value }) => key === 'X-Robots-Tag' && value === 'noindex, nofollow'));
  assert.ok(cacheRule);
  assert.ok(cacheRule.headers.some(({ key, value }) => key === 'Cache-Control' && value.includes('no-store')));
});
