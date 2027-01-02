import test from 'node:test';
import assert from 'node:assert/strict';
import nextConfig from '../next.config.mjs';

test('www sends HSTS, nosniff, anti-framing, referrer and permissions policies globally', async () => {
  const rules = await nextConfig.headers();
  const rule = rules.find((item) => item.source === '/:path*');
  assert.ok(rule, 'global response-header rule is required');
  const headers = Object.fromEntries(rule.headers.map(({ key, value }) => [key.toLowerCase(), value]));

  assert.equal(headers['strict-transport-security'], 'max-age=31536000; includeSubDomains');
  assert.equal(headers['x-content-type-options'], 'nosniff');
  // SAMEORIGIN/'self', not DENY: the Material PDF viewer frames a same-origin embed.
  assert.equal(headers['x-frame-options'], 'SAMEORIGIN');
  assert.equal(headers['content-security-policy'], "frame-ancestors 'self'");
  assert.equal(headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.match(headers['permissions-policy'], /camera=\(self\)/);
  assert.match(headers['permissions-policy'], /geolocation=\(\)/);
  assert.match(headers['permissions-policy'], /payment=\(\)/);
});

test('full resource CSP remains report-only until deployed violations are reviewed', async () => {
  const rules = await nextConfig.headers();
  const headers = Object.fromEntries(
    rules.find((item) => item.source === '/:path*').headers.map(({ key, value }) => [key.toLowerCase(), value])
  );
  const policy = headers['content-security-policy-report-only'];
  assert.ok(policy);
  assert.match(policy, /default-src 'self'/);
  assert.match(policy, /base-uri 'self'/);
  assert.match(policy, /frame-ancestors 'self'/);
  assert.equal(headers['content-security-policy'], "frame-ancestors 'self'");
});

test('typo routes redirect permanently to canonical routes', async () => {
  const redirects = await nextConfig.redirects();
  const bySource = Object.fromEntries(redirects.map((r) => [r.source, r]));
  assert.equal(bySource['/articel/:path*']?.destination, '/articles/:path*');
  assert.equal(bySource['/articel/:path*']?.permanent, true);
  assert.equal(bySource['/attendace']?.destination, '/attendance');
  assert.equal(bySource['/attendace']?.permanent, true);
});
