/**
 * Pure backend-controlled MFA & Step-Up HTTP contract factory (Phase 4).
 * Decoupled from browser/axios singletons for testability.
 */
export function createMfaClient(httpClient) {
  async function enrollMFA({ friendlyName = 'Authenticator App', challengeId = null } = {}) {
    const res = await httpClient.post('/auth/mfa/enroll/start', {
      friendly_name: friendlyName,
      ...(challengeId ? { challenge_id: challengeId } : {}),
    });
    const data = res.data || {};
    return {
      id: data.factor_id,
      factor_id: data.factor_id,
      type: data.factor_type || 'totp',
      friendly_name: data.friendly_name || friendlyName,
      secret: data.secret,
      otpauth_uri: data.otpauth_uri,
      totp: {
        secret: data.secret,
        uri: data.otpauth_uri,
        qr_code: data.qr_code || null,
      },
    };
  }

  async function confirmEnrollmentMFA({ factorId, code, challengeId = null }) {
    const res = await httpClient.post('/auth/mfa/enroll/confirm', {
      factor_id: factorId,
      code: String(code || '').trim(),
      ...(challengeId ? { challenge_id: challengeId } : {}),
    });
    return res.data;
  }

  async function verifyMfaChallenge({ challengeId, code, method = 'totp', factorId = null }) {
    const res = await httpClient.post('/auth/mfa/challenge/verify', {
      challenge_id: challengeId,
      code: String(code || '').trim(),
      method,
      ...(factorId ? { factor_id: factorId } : {}),
    });
    return res.data;
  }

  async function verifyStepUpMFA({ action, code, method = 'totp', factorId = null }) {
    const res = await httpClient.post('/auth/mfa/step-up/verify', {
      action,
      code: String(code || '').trim(),
      method,
      ...(factorId ? { factor_id: factorId } : {}),
    });
    return res.data;
  }

  async function unenrollMFA({ factorId, stepUpToken = null }) {
    const res = await httpClient.delete(`/auth/mfa/factors/${factorId}`, {
      headers: stepUpToken ? { 'X-Step-Up-Token': stepUpToken } : undefined,
    });
    return res.data;
  }

  async function regenerateRecoveryCodes({ stepUpToken = null } = {}) {
    const res = await httpClient.post(
      '/auth/mfa/recovery-codes/regenerate',
      {},
      { headers: stepUpToken ? { 'X-Step-Up-Token': stepUpToken } : undefined }
    );
    return res.data;
  }

  async function getMFAFactors() {
    const res = await httpClient.get('/auth/mfa/factors');
    const data = res.data || {};
    const factors = Array.isArray(data.factors) ? data.factors : [];
    return {
      all: factors,
      totp: factors.filter((f) => f.factor_type === 'totp'),
      mfa_enabled: Boolean(data.mfa_enabled),
      mfa_required: Boolean(data.mfa_required),
      recovery_codes_remaining: Number(data.recovery_codes_remaining || 0),
    };
  }

  async function verifyMFA({ factorId, code, challengeId = null, method = 'totp' }) {
    if (challengeId) {
      return verifyMfaChallenge({ challengeId, code, method, factorId });
    }
    return verifyStepUpMFA({ action: 'admin_sensitive_action', code, method, factorId });
  }

  async function getAAL() {
    const factors = await getMFAFactors();
    return {
      currentLevel: factors.mfa_enabled ? 'aal1' : 'aal1',
      nextLevel: factors.mfa_enabled ? 'aal2' : 'aal1',
    };
  }

  async function verifyBackupCodeOnServer(code, email = null, challengeId = null) {
    if (challengeId) {
      return verifyMfaChallenge({
        challengeId,
        code: String(code || '').trim().toUpperCase(),
        method: 'recovery_code',
      });
    }
    const res = await httpClient.post('/auth/mfa/verify-backup-code', {
      code: String(code || '').trim().toUpperCase(),
      email,
    });
    return res.data;
  }

  return {
    enrollMFA,
    confirmEnrollmentMFA,
    verifyMfaChallenge,
    verifyStepUpMFA,
    unenrollMFA,
    regenerateRecoveryCodes,
    getMFAFactors,
    verifyMFA,
    getAAL,
    verifyBackupCodeOnServer,
  };
}
