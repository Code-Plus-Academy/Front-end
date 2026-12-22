'use client';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Terminal } from 'lucide-react';
import AuthTerminalLayout from '../../components/layout/AuthTerminalLayout';
import VantaNetBackground from '../../components/layout/VantaNetBackground';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import TwoFactorModal from '../../components/auth/TwoFactorModal';
import { enrollMFA } from '../../lib/mfa';
import {
  getRedirectTarget,
  getStoredRedirect,
  clearStoredRedirect,
  buildOAuthUrl,
  stripAuthCredentialsFromRedirect,
  isSimulationArenaRequest,
  extractSsoTransaction,
  buildSsoAuthorizePayload,
  persistSsoTransaction,
  getStoredSsoTransaction,
  clearStoredSsoTransaction,
} from '../../utils/navigation';
import useAnalytics from '../../hooks/useAnalytics';
import { recordConsivaFormConsent } from '../../utils/consivaConsent';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialConsent, setSocialConsent] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const [showMfaModal, setShowMfaModal] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState(null);
  const [mfaChallengeId, setMfaChallengeId] = useState(null);
  const [mfaModalMode, setMfaModalMode] = useState('verify');
  const [mfaEnrollData, setMfaEnrollData] = useState(null);
  const { login, refreshUser } = useAuth();
  const { trackEvent, GA_EVENTS } = useAnalytics();
  const navigate = useNavigate();
  const location = useLocation();

  const urlParams = new URLSearchParams(location.search);
  const rawOauthError = urlParams.get('error');
  const oauthError = rawOauthError
    ? (rawOauthError === 'oauth' || rawOauthError === 'oauth_failed'
        ? 'Sign-in with provider failed. Please try again.'
        : 'Sign-in could not be completed. Please try again.')
    : '';

  const ssoTxFromUrl = extractSsoTransaction(location.search);
  const ssoTx = ssoTxFromUrl || getStoredSsoTransaction();

  // Only an explicit registered application identifier enables the
  // co-branded Simulation Arena experience. Never infer trust from URL substrings.
  const isSimulationApp =
    isSimulationArenaRequest(location.search) ||
    Boolean(ssoTx && ssoTx.client_id === 'simulation_arena');

  useEffect(() => {
    if (ssoTxFromUrl) {
      persistSsoTransaction(ssoTxFromUrl);
    }
  }, [ssoTxFromUrl]);

  const handleSocialLogin = async (provider) => {
    if (loading || socialLoading) return;
    if (!socialConsent) {
      setError('Please agree to the social sign-in consent box before continuing.');
      return;
    }

    setError('');
    setSocialLoading(true);
    const label = provider === 'google' ? 'Google' : 'GitHub';
    const recorded = await recordConsivaFormConsent({
      formType: 'social_login',
      formLabel: `Social Login (${label})`,
      consentText: 'I agree to the processing of my personal data for social sign-in (Google / GitHub).',
      consentGiven: true,
      fieldsDisclosed: ['email', 'name', 'avatar', 'oauth_provider'],
    });
    if (!recorded) {
      setSocialLoading(false);
      setError('Could not record your consent. Please check your connection or disable blockers for consiva.ai and try again.');
      return;
    }

    trackEvent(GA_EVENTS.LOGIN_ATTEMPT, { method: `${provider}_oauth` });
    window.location.href = buildOAuthUrl(provider, location.search);
  };
  const handleGoogle = () => { void handleSocialLogin('google'); };
  const handleGithub = () => { void handleSocialLogin('github'); };

  const completeLoginNavigation = async () => {
    const activeSsoTx = extractSsoTransaction(location.search) || getStoredSsoTransaction();
    if (activeSsoTx) {
      const res = await api.post('/auth/sso/authorize', buildSsoAuthorizePayload(activeSsoTx));
      const redirectTo = res.data?.redirectTo;
      if (!redirectTo) {
        throw new Error('Authorization server did not return a callback URL.');
      }
      clearStoredSsoTransaction();
      clearStoredRedirect();
      window.location.href = redirectTo;
      return;
    }

    const target = getRedirectTarget(location.search) || getStoredRedirect() || '/feed';
    clearStoredRedirect();
    if (target.startsWith('http://') || target.startsWith('https://')) {
      // The API has already issued its HttpOnly cpa_token session cookie.
      // Never copy access/refresh tokens or profile JSON into another app URL.
      window.location.href = stripAuthCredentialsFromRedirect(target);
    } else {
      navigate(target, { replace: true });
    }
  };

  useEffect(() => {
    const challengeFromUrl = urlParams.get('mfa_challenge');
    if (challengeFromUrl) {
      const enrollFromUrl = urlParams.get('mfa_enroll') === '1';
      // Scrub MFA challenge identifiers from browser history and referrer logs
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('mfa_challenge');
        cleanUrl.searchParams.delete('mfa_enroll');
        window.history.replaceState({}, '', `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      } catch {
        // Ignore history API restrictions in non-browser contexts
      }
      setMfaChallengeId(challengeFromUrl);
      if (enrollFromUrl) {
        enrollMFA({ challengeId: challengeFromUrl })
          .then((enrollRes) => {
            setMfaEnrollData(enrollRes);
            setMfaFactorId(enrollRes.factor_id);
            setMfaModalMode('enroll');
            setShowMfaModal(true);
          })
          .catch((err) => {
            setError(err?.response?.data?.message || 'Unable to start mandatory MFA setup. Please sign in again.');
          });
      } else {
        setMfaModalMode('verify');
        setShowMfaModal(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    trackEvent(GA_EVENTS.LOGIN_ATTEMPT, { method: 'password' });
    try {
      const res = await api.post('/auth/login', formData);
      if (res.data?.mfa_required) {
        const challengeId = res.data.challenge_id || null;
        setMfaChallengeId(challengeId);
        setMfaFactorId(res.data.factor_id || null);
        if (res.data?.enrollment_required && challengeId) {
          const enrollRes = await enrollMFA({ challengeId });
          setMfaEnrollData(enrollRes);
          setMfaFactorId(enrollRes.factor_id);
          setMfaModalMode('enroll');
        } else {
          setMfaEnrollData(null);
          setMfaModalMode('verify');
        }
        setShowMfaModal(true);
        trackEvent(GA_EVENTS.TWO_FACTOR_CHALLENGE, { status: 'prompted' });
        setLoading(false);
        return;
      }
      if (login) {
        login(res.data);
      }
      trackEvent(GA_EVENTS.LOGIN_SUCCESS, { method: 'password' });
      await refreshUser();
      await completeLoginNavigation();
    } catch (err) {
      const status = err.response?.status || 500;
      trackEvent(GA_EVENTS.LOGIN_FAILURE, {
        method: 'password',
        status_code: status,
        error_category: status === 401 ? 'invalid_credentials' : 'network_error',
      });
      if (status === 401) {
        setError(
          isSimulationApp
            ? 'Invalid email or password. Please check your credentials and try again.'
            : 'AUTHENTICATION_FAILED: Invalid credentials.'
        );
      } else {
        setError(
          err.response?.data?.message ||
          (isSimulationApp
            ? 'Unable to reach FocusGram authentication right now. Please try again.'
            : 'Connection to auth cluster refused.')
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSuccess = async (result) => {
    setLoading(true);
    setError('');
    try {
      if (login && (result?.access_token || result?.accessToken || result?.user)) {
        login(result);
      }
      trackEvent(GA_EVENTS.LOGIN_SUCCESS, { method: 'mfa' });
      if (result?.redirect_to) {
        clearStoredSsoTransaction();
        window.location.href = stripAuthCredentialsFromRedirect(result.redirect_to);
        return;
      }
      await refreshUser();
      await completeLoginNavigation();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Multi-factor verification succeeded, but Simulation Arena authorization failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <TwoFactorModal
        isOpen={showMfaModal}
        onClose={() => setShowMfaModal(false)}
        onSuccess={handleMfaSuccess}
        factorId={mfaFactorId}
        challengeId={mfaChallengeId}
        userEmail={formData.email}
        mode={mfaModalMode}
        enrollData={mfaEnrollData}
        title={mfaModalMode === 'enroll' ? 'Mandatory Authenticator Setup' : 'Two-Factor Authentication Required'}
        description={
          mfaModalMode === 'enroll'
            ? 'Your administrator account requires multi-factor authentication. Add this secret to your authenticator app and confirm below.'
            : 'Enter the 6-digit code from your authenticator app or use a recovery code.'
        }
      />
      <AuthTerminalLayout
        title={isSimulationApp ? 'Continue to Simulation Arena' : 'Login'}
        processName={isSimulationApp ? 'FOCUSGRAM_SSO' : 'IDENTITY_HANDSHAKE.EXE'}
        pid="1024.SYS"
        pageClassName={isSimulationApp ? 'simulation-arena-login' : ''}
        classNameName={isSimulationApp ? 'Continue to Simulation Arena' : 'Session'}
        description={
          isSimulationApp
            ? 'Sign in with your FocusGram account to continue to your Simulation Arena laboratories. FocusGram verifies your credentials; Simulation Arena does not store your password.'
            : 'Sign in to your FocusGram account to continue.'
        }
        logs={isSimulationApp ? [] : [
          { time: '12:00:01', text: 'WAITING_FOR_CREDENTIALS' },
          { time: '12:00:03', text: 'Ready to establish secure handshake...', dim: true },
          { time: '12:00:05', text: 'AWAITING_INPUT', isCursor: true },
        ]}
        onSubmit={handleSubmit}
        background={<VantaNetBackground color={0xd13fff} maxDistance={31} />}
      >
        {/* Simulation Arena × FocusGram co-branded SSO context */}
        {isSimulationApp && (
          <section
            aria-label="Simulation Arena and FocusGram unified sign-in"
            style={{
              background: 'linear-gradient(135deg, #ede9fe 0%, #e0f2fe 100%)',
              border: '1px solid rgba(109, 40, 217, 0.28)',
              borderRadius: '14px',
              padding: '12px 14px',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '11px',
                background: 'linear-gradient(135deg, #6d28d9, #0891b2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontSize: '18px',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={20} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#111827', letterSpacing: '0.01em' }}>
                  Simulation Arena
                </span>
                <span aria-hidden="true" style={{ fontSize: '12px', fontWeight: 900, color: '#0e7490' }}>×</span>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#5b21b6', letterSpacing: '0.01em' }}>
                  FocusGram
                </span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#334155', lineHeight: 1.45 }}>
                3D STEM Virtual Laboratories • Verified FocusGram Sign-In
              </p>
            </div>
          </section>
        )}

        {/* Email */}
        <div className="auth-field">
          <label className="auth-label" htmlFor="focusgram-login-email">Email address</label>
          <div className="auth-input-wrap">
            {!isSimulationApp && <span className="auth-prompt" aria-hidden="true">&gt;</span>}
            <input
              id="focusgram-login-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="auth-input"
              value={formData.email}
              onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
              placeholder="you@example.com"
            />
          </div>
        </div>

        {/* Password */}
        <div className="auth-field">
          <div className="auth-label-row">
            <label className="auth-label" htmlFor="focusgram-login-password">Password</label>
            <Link
              to={`/forgot-password${location.search}`}
              className="auth-bypass"
              style={isSimulationApp ? { color: '#5b21b6', fontSize: '12px', fontWeight: 700, textTransform: 'none', letterSpacing: 0 } : undefined}
            >
              Forgot password?
            </Link>
          </div>
          <div className="auth-input-wrap">
            {!isSimulationApp && <span className="auth-prompt" aria-hidden="true">&gt;</span>}
            <input
              id="focusgram-login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              className="auth-input"
              value={formData.password}
              onChange={(e) => setFormData(p => ({ ...p, password: e.target.value }))}
              placeholder="Enter your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(p => !p)}
              style={{
                background: 'none',
                border: 'none',
                color: isSimulationApp ? '#475569' : 'var(--text-dim)',
                cursor: 'pointer',
                minWidth: '40px',
                minHeight: '40px',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '8px',
                transition: 'color 0.2s ease',
                flexShrink: 0,
              }}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Error */}
        {(error || oauthError) && (
          <div className="auth-error" role="alert" aria-live="assertive">{error || oauthError}</div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="auth-btn-primary"
          style={isSimulationApp ? { textTransform: 'none', letterSpacing: '0.01em' } : undefined}
        >
          {isSimulationApp ? <ShieldCheck size={17} aria-hidden="true" /> : <Terminal size={16} aria-hidden="true" />}
          {loading
            ? (isSimulationApp ? 'Signing in...' : 'AUTHENTICATING...')
            : (isSimulationApp ? 'Continue to Simulation Arena' : 'EXECUTE_HANDSHAKE')}
        </button>

        {/* Social */}
        <div className="auth-social">
          <div className="auth-divider">{isSimulationApp ? 'or continue with' : 'or mount via'}</div>
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              fontSize: 12,
              lineHeight: 1.45,
              color: isSimulationApp ? '#334155' : 'var(--text-muted, #94a3b8)',
              cursor: 'pointer',
              textAlign: 'left',
              marginBottom: 8,
            }}
          >
            <input
              type="checkbox"
              name="social_consent"
              checked={socialConsent}
              onChange={(e) => {
                setSocialConsent(e.target.checked);
                if (e.target.checked) setError('');
              }}
              style={{ marginTop: 2, flexShrink: 0 }}
            />
            <span>
              I agree to the processing of my personal data for social sign-in (Google / GitHub).{' '}
              <a
                href="/privacy"
                target="_blank"
                rel="noreferrer"
                style={{ color: 'inherit', textDecoration: 'underline' }}
              >
                Privacy Notice
              </a>
            </span>
          </label>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={!socialConsent || loading || socialLoading}
            className="auth-btn-social"
            style={{
              ...(isSimulationApp ? { textTransform: 'none', letterSpacing: '0.01em' } : {}),
              opacity: !socialConsent || loading || socialLoading ? 0.55 : 1,
              cursor: !socialConsent || loading || socialLoading ? 'not-allowed' : 'pointer',
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 16, height: 16 }}>
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            {isSimulationApp ? 'Continue with Google' : 'MOUNT_VIA_GOOGLE'}
          </button>
          <button
            type="button"
            onClick={handleGithub}
            disabled={!socialConsent || loading || socialLoading}
            className="auth-btn-social"
            style={{
              ...(isSimulationApp ? { textTransform: 'none', letterSpacing: '0.01em' } : {}),
              opacity: !socialConsent || loading || socialLoading ? 0.55 : 1,
              cursor: !socialConsent || loading || socialLoading ? 'not-allowed' : 'pointer',
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 16, height: 16, fill: 'currentColor' }}>
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
            </svg>
            {isSimulationApp ? 'Continue with GitHub' : 'MOUNT_VIA_GITHUB'}
          </button>
        </div>

        {/* Register link */}
        <p className="auth-footer-text">
          {isSimulationApp ? 'New to FocusGram? ' : 'No node cluster? '}{' '}
          <Link to={`/register${location.search}`}>{isSimulationApp ? 'Create a FocusGram account' : '[INIT_REGISTRATION]'}</Link>
        </p>
      </AuthTerminalLayout>
    </>
  );
}
