import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLiveDeploy } from '../scripts/verify-live-deploy.mjs';
test('old build id = deploy not landed (PR170 07:23 merge vs 07:25 build)', () => {
  assert.match(checkLiveDeploy({ status: 200, buildId: 'old', html: 'fg-boot', oldBuildId: 'old' }).join(), /unchanged/);
});
test('new build + fg-boot passes; missing marker fails', () => {
  assert.deepEqual(checkLiveDeploy({ status: 200, buildId: 'new', html: 'x fg-boot y', oldBuildId: 'old' }), []);
  assert.match(checkLiveDeploy({ status: 200, buildId: 'new', html: 'no marker' }).join(), /fg-boot/);
});
