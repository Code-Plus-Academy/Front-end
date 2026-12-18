import test from 'node:test';
import assert from 'node:assert/strict';

import { createMfaClient } from '../src/lib/mfaClient.js';

test('Phase 4 MFA client sends exact backend MFA and Step-Up payloads & headers', async () => {
  const calls = [];
  const fakeHttp = {
    async get(url) {
      calls.push({ method: 'GET', url });
      return {
        data: {
          factors: [{ id: 'f1', factor_type: 'totp', status: 'verified' }],
          mfa_enabled: true,
          mfa_required: true,
          recovery_codes_remaining: 7,
        },
      };
    },
    async post(url, body, config) {
      calls.push({ method: 'POST', url, body, config });
      if (url === '/auth/mfa/enroll/start') {
        return {
          data: {
            factor_id: 'f1',
            factor_type: 'totp',
            secret: 'JBSWY3DPEHPK3PXP',
            otpauth_uri: 'otpauth://totp/FocusGram:u?secret=JBSWY3DPEHPK3PXP',
          },
        };
      }
      if (url === '/auth/mfa/enroll/confirm') {
        return { data: { mfa_enabled: true, recovery_codes: ['AAAA-BBBB'] } };
      }
      if (url === '/auth/mfa/challenge/verify') {
        return { data: { mfa_verified: true, access_token: 'jwt-123' } };
      }
      if (url === '/auth/mfa/step-up/verify') {
        return { data: { step_up_token: 'step-tok-1', action: body.action, expires_in: 300 } };
      }
      return { data: { recovery_codes: ['CCCC-DDDD'] } };
    },
    async delete(url, config) {
      calls.push({ method: 'DELETE', url, config });
      return { data: { mfa_enabled: false } };
    },
  };

  const client = createMfaClient(fakeHttp);

  const started = await client.enrollMFA({ challengeId: 'ch-admin-1' });
  assert.equal(started.factor_id, 'f1');
  assert.equal(started.totp.secret, 'JBSWY3DPEHPK3PXP');

  const confirmed = await client.confirmEnrollmentMFA({
    factorId: 'f1',
    code: ' 123456 ',
    challengeId: 'ch-admin-1',
  });
  assert.equal(confirmed.mfa_enabled, true);
  assert.deepEqual(calls.at(-1).body, { factor_id: 'f1', code: '123456', challenge_id: 'ch-admin-1' });

  const verified = await client.verifyMfaChallenge({
    challengeId: 'ch-2',
    code: '654321',
    method: 'totp',
  });
  assert.equal(verified.access_token, 'jwt-123');

  const stepUp = await client.verifyStepUpMFA({ action: 'creator_payout_request', code: '111222' });
  assert.equal(stepUp.step_up_token, 'step-tok-1');

  await client.unenrollMFA({ factorId: 'f1', stepUpToken: 'step-tok-1' });
  assert.equal(calls.at(-1).method, 'DELETE');
  assert.equal(calls.at(-1).config.headers['X-Step-Up-Token'], 'step-tok-1');

  await client.regenerateRecoveryCodes({ stepUpToken: 'step-tok-1' });
  assert.equal(calls.at(-1).config.headers['X-Step-Up-Token'], 'step-tok-1');

  const factors = await client.getMFAFactors();
  assert.equal(factors.mfa_enabled, true);
  assert.equal(factors.mfa_required, true);
  assert.equal(factors.recovery_codes_remaining, 7);
});
