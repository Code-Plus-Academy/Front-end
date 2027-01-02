import test from 'node:test';
import assert from 'node:assert/strict';
import nextConfig from '../next.config.mjs';

test('www sends HSTS, nosniff, anti-framing, and a safe referrer policy globally', async () => {
  const rules = await nextConfig.headers();
  const rule = rules.find((item) => item.source === '/:path*');
  assert.ok(rule, 'global response-header rule is required');
  const headers = Object.fromEntries(rule.headers.map(({ key, value }) => [key.toLowerCase(), value]));

  assert.equal(headers['strict-transport-security'], 'max-age=31536000; includeSubDomains');
  assert.equal(headers['x-content-type-options'], 'nosniff');
  assert.equal(headers['x-frame-options'], 'DENY');
  assert.equal(headers['content-security-policy'], "frame-ancestors 'none'");
  assert.equal(headers['referrer-policy'], 'strict-origin-when-cross-origin');
});

test('full resource CSP remains report-only until deployed violations are reviewed', async () => {
  const rules = await nextConfig.headers();
  const headers = Object.fromEntries(
    rules.find((item) => item.source === '/:path*').headers.map(({ key, value }) => [key.toLowerCase(), value])
  );
  const policy = headers['content-security-policy-report-only'];
  assert.ok(policy);
  assert.match(policy, /object-src 'none'/);
  assert.match(policy, /base-uri 'self'/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.equal(headers['content-security-policy'], "frame-ancestors 'none'");
});
