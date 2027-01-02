// Runtime deploy verification: merged != live until Cloudflare Workers
// Build lands. PR170 merged 07:23 UTC but live build id only changed
// 07:25 UTC; testing in between showed PR169 fails unchanged.
// Usage: node scripts/verify-live-deploy.mjs [url] [oldBuildId]
// Pass requires: HTTP 200, X-Vinext-Build-Id present (and != oldBuildId
// when given), and fg-boot skeleton marker in served HTML.
export function checkLiveDeploy({ status, buildId, html, oldBuildId }) {
  const problems = [];
  if (status !== 200) problems.push(`HTTP ${status}`);
  if (!buildId) problems.push('missing X-Vinext-Build-Id');
  if (oldBuildId && buildId === oldBuildId) problems.push(`build id unchanged (${buildId}) — deploy not landed yet`);
  if (!html?.includes('fg-boot')) problems.push('fg-boot skeleton marker missing — old bundle serving');
  return problems;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.argv[2] || 'https://www.codeplusacademy.in/explore';
  const oldBuildId = process.argv[3];
  const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}cb=${Date.now()}`, { headers: { 'cache-control': 'no-cache' } });
  const html = await res.text();
  const buildId = res.headers.get('x-vinext-build-id');
  const problems = checkLiveDeploy({ status: res.status, buildId, html, oldBuildId });
  console.log(`url=${url} status=${res.status} build=${buildId} fg-boot=${html.includes('fg-boot')}`);
  if (problems.length) { console.error('FAIL:', problems.join('; ')); process.exit(1); }
  console.log('PASS: new build serving');
}
