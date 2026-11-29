'use client';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Terminal } from 'lucide-react';
import AuthTerminalLayout from '../../components/layout/AuthTerminalLayout';
import VantaNetBackground from '../../components/layout/VantaNetBackground';
import { useAuth } from '../../context/AuthContext';
import api, { baseApiUrl } from '../../api/axios';
import TwoFactorModal from '../../components/auth/TwoFactorModal';
import { getRedirectTarget, getStoredRedirect, clearStoredRedirect, buildOAuthUrl } from '../../utils/navigation';
import useAnalytics from '../../hooks/useAnalytics';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showMfaModal, setShowMfaModal] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState(null);
  const { login, refreshUser } = useAuth();
  const { trackEvent, GA_EVENTS } = useAnalytics();
  const navigate = useNavigate();
  const location = useLocation();

  const urlParams = new URLSearchParams(location.search);
  const oauthError = urlParams.get('error') === 'oauth' && 'OAuth initialization failed. Try again.';
  // Only an explicit registered application identifier enables the
  // co-branded Simulation Arena experience. Never infer trust from URL substrings.
  const isSimulationApp =
    urlParams.get('client_id') === 'simulation_arena' ||
    urlParams.get('app') === 'simulation_arena' ||
    urlParams.get('app') === 'simulation';

  const handleGoogle = () => {
    trackEvent(GA_EVENTS.LOGIN_ATTEMPT, { method: 'google_oauth' });
    window.location.href = buildOAuthUrl('google', location.search);
  };
  const handleGithub = () => {
    trackEvent(GA_EVENTS.LOGIN_ATTEMPT, { method: 'github_oauth' });
    window.location.href = buildOAuthUrl('github', location.search);
  };

  const completeLoginNavigation = () => {
    const target = getRedirectTarget(location.search) || getStoredRedirect() || '/feed';
    clearStoredRedirect();
    if (target.startsWith('http://') || target.startsWith('https://')) {
      try {
        const token = localStorage.getItem('cpa_access_token');
        const targetUrl = new URL(target);
        if (token) {
          targetUrl.searchParams.set('token', token);
          targetUrl.searchParams.set('cpa_access_token', token);
          const cachedUser = localStorage.getItem('cpa_user');
          if (cachedUser) {
            targetUrl.searchParams.set('user', encodeURIComponent(cachedUser));
          }
        }
        window.location.href = targetUrl.toString();
      } catch {
        window.location.href = target;
      }
    } else {
      navigate(target, { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    trackEvent(GA_EVENTS.LOGIN_ATTEMPT, { method: 'password' });
    try {
      const res = await api.post('/auth/login', formData);
      if (res.data?.mfa_required) {
        setMfaFactorId(res.data.factor_id || null);
        setShowMfaModal(true);
        trackEvent(GA_EVENTS.TWO_FACTOR_CHALLENGE, { status: 'prompted' });
        setLoading(false);
        return;
      }
      if (login) {
        login(res.data);
      }
      trackEvent(GA_EVENTS.LOGIN_SUCCESS, { method: 'password' });
      await refreshUser(); // Make sure Context is updated immediately
      completeLoginNavigation();
    } catch (err) {
      const status = err.response?.status || 500;
      trackEvent(GA_EVENTS.LOGIN_FAILURE, {
        method: 'password',
        status_code: status,
        error_category: status === 401 ? 'invalid_credentials' : 'network_error',
      });
      if (status === 401) {
        setError('AUTHENTICATION_FAILED: Invalid credentials.');
      } else {
        setError(err.response?.data?.message || 'Connection to auth cluster refused.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSuccess = async () => {
    await refreshUser();
    completeLoginNavigation();
  };

  return (
    <>
      <TwoFactorModal
        isOpen={showMfaModal}
        onClose={() => setShowMfaModal(false)}
        onSuccess={handleMfaSuccess}
        factorId={mfaFactorId}
        userEmail={formData.email}
        mode="verify"
        title="Two-Factor Authentication Required"
        description="Enter the 6-digit code from your authenticator app or use a backup code."
      />
      <AuthTerminalLayout
        title={isSimulationApp ? "Continue to Simulation Arena" : "Login"}
        processName={isSimulationApp ? "FOCUSGRAM_SSO" : "IDENTITY_HANDSHAKE.EXE"}
        pid="1024.SYS"
        pageClassName={isSimulationApp ? "simulation-arena-login" : ""}
        classNameName={isSimulationApp ? "Sign in to continue" : "Session"}
      description={isSimulationApp ? "Sign in securely with your FocusGram account to continue to Simulation Arena." : "Sign in to your FocusGram account to continue."}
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
          aria-label="Simulation Arena sign-in"
          style={{
            background: 'linear-gradient(135deg, #e0f2fe 0%, #eff6ff 100%)',
            border: '1px solid rgba(8, 145, 178, 0.38)',
            borderRadius: '14px',
            padding: '14px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            boxShadow: '0 8px 24px rgba(14, 116, 144, 0.12)',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '11px',
              background: 'linear-gradient(135deg, #7c3aed, #0891b2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontSize: '19px',
              flexShrink: 0,
            }}
          >
            ⚡
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#172033', letterSpacing: '0.01em' }}>
                Simulation Arena
              </span>
              <span aria-hidden="true" style={{ fontSize: '12px', fontWeight: 900, color: '#0e7490' }}>×</span>
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#0e7490', letterSpacing: '0.01em' }}>
                FocusGram
              </span>
            </div>
            <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#334155', lineHeight: 1.55 }}>
              Sign in with FocusGram to continue to your 3D STEM laboratories. Your password is verified by FocusGram and is not shared with Simulation Arena.
            </p>
          </div>
        </section>
      )}

      {/* Email */}
      <div className="auth-field">
        <label className="auth-label" htmlFor="focusgram-login-email">Email address</label>
        <div className="auth-input-wrap">
          <span className="auth-prompt">&gt;</span>
          <input
            id="focusgram-login-email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            className="auth-input"
            value={formData.email}
            onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
            placeholder="developer@domain.com"
          />
        </div>
      </div>

      {/* Password */}
      <div className="auth-field">
        <div className="auth-label-row">
          <label className="auth-label" htmlFor="focusgram-login-password">Password</label>
          <Link to={`/forgot-password${location.search}`} className="auth-bypass" style={isSimulationApp ? { color: "#6d28d9", fontSize: "11px", fontWeight: 700, textTransform: "none", letterSpacing: 0 } : undefined}>Forgot password?</Link>
        </div>
        <div className="auth-input-wrap">
          <span className="auth-prompt">&gt;</span>
          <input
            id="focusgram-login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            className="auth-input"
            value={formData.password}
            onChange={(e) => setFormData(p => ({ ...p, password: e.target.value }))}
            placeholder="••••••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword(p => !p)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-dim)',
              cursor: 'pointer',
              padding: '2px 4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.2s ease',
              flexShrink: 0,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#a855f7')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-dim)')}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {/* Error */}
      {(error || oauthError) && (
        <div className="auth-error" role="alert">{error || oauthError}</div>
      )}

      {/* Submit */}
      <button type="submit" disabled={loading} className="auth-btn-primary" style={isSimulationApp ? { textTransform: "none", letterSpacing: "0.02em" } : undefined}>
        {isSimulationApp ? <ShieldCheck size={17} /> : <Terminal size={16} />}
        {loading ? 'AUTHENTICATING...' : (isSimulationApp ? 'Continue to Simulation Arena' : 'EXECUTE_HANDSHAKE')}
      </button>

      {/* Social */}
      <div className="auth-social">
        <div className="auth-divider">{isSimulationApp ? "or continue with" : "or mount via"}</div>
        <button type="button" onClick={handleGoogle} disabled={loading} className="auth-btn-social" style={isSimulationApp ? { textTransform: "none", letterSpacing: "0.02em" } : undefined}>
          <svg viewBox="0 0 24 24" style={{ width: 16, height: 16 }}>
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          {isSimulationApp ? "Continue with Google" : "MOUNT_VIA_GOOGLE"}
        </button>
        <button type="button" onClick={handleGithub} disabled={loading} className="auth-btn-social" style={isSimulationApp ? { textTransform: "none", letterSpacing: "0.02em" } : undefined}>
          <svg viewBox="0 0 24 24" style={{ width: 16, height: 16, fill: 'currentColor' }}>
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
          </svg>
          {isSimulationApp ? "Continue with GitHub" : "MOUNT_VIA_GITHUB"}
        </button>
      </div>

      {/* Register link */}
      <p className="auth-footer-text">
        {isSimulationApp ? "New to FocusGram? " : "No node cluster? "}{' '}
        <Link to={`/register${location.search}`}>{isSimulationApp ? "Create a FocusGram account" : "[INIT_REGISTRATION]"}</Link>
      </p>
    </AuthTerminalLayout>
    </>
  );
}
