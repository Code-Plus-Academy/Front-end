'use client';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLocation, Navigate } from 'react-router-dom'; // Will resolve to routerShim
import api from '../../api/axios';

import Navbar from './Navbar';
import SidebarRail from './SidebarRail';
import Footer from './Footer';
import MobileBottomNav from './MobileBottomNav';
import { useImmersiveChrome } from '../../context/ImmersiveChromeContext';

import {
  getRedirectTarget,
  getStoredRedirect,
  clearStoredRedirect,
  stripAuthCredentialsFromRedirect,
  extractSsoTransaction,
  getStoredSsoTransaction,
  clearStoredSsoTransaction,
  buildSsoAuthorizePayload,
} from '../../utils/navigation';

function SsoAuthorizationBridge({ ssoTx, fallbackChildren }) {
  const { logout } = useAuth();
  const [status, setStatus] = useState('authorizing'); // authorizing | fallback | error
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const authorize = async () => {
      setStatus('authorizing');
      setErrorMessage('');
      try {
        const res = await api.post('/auth/sso/authorize', buildSsoAuthorizePayload(ssoTx));
        if (!active) return;
        const redirectTo = res.data?.redirectTo;
        if (!redirectTo) {
          throw new Error('Authorization server did not return a callback URL.');
        }
        clearStoredSsoTransaction();
        clearStoredRedirect();
        window.location.replace(redirectTo);
      } catch (err) {
        if (!active) return;
        const httpStatus = err?.response?.status;
        if (httpStatus === 401) {
          // Cached client user without a valid server session: clear stale local
          // state and present the sign-in form rather than looping.
          try {
            await logout();
          } catch {}
          setStatus('fallback');
          return;
        }
        setErrorMessage(
          err?.response?.data?.message ||
          'Unable to complete Simulation Arena sign-in authorization. Please try again.'
        );
        setStatus('error');
      }
    };
    authorize();
    return () => { active = false; };
  }, [ssoTx, attempt, logout]);

  if (status === 'fallback') {
    return fallbackChildren;
  }

  if (status === 'error') {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--bg, #f8fafc)', color: 'var(--text, #0f172a)' }}>
        <section role="alert" style={{ maxWidth: 440, width: '100%', padding: 28, borderRadius: 20, background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 20px 50px rgba(15,23,42,0.12)', textAlign: 'center', fontFamily: 'Geist, system-ui, sans-serif' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 10 }}>Simulation Arena Authorization Failed</h1>
          <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6, marginBottom: 20 }}>{errorMessage}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              onClick={() => setAttempt((a) => a + 1)}
              style={{ minHeight: 44, borderRadius: 12, border: 'none', background: '#6d28d9', color: '#ffffff', fontWeight: 700, fontSize: 14, cursor: 'pointer', padding: '10px 16px' }}
            >
              Retry authorization
            </button>
            <button
              type="button"
              onClick={async () => {
                try { await logout(); } catch {}
                setStatus('fallback');
              }}
              style={{ minHeight: 44, borderRadius: 12, border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 600, fontSize: 13, cursor: 'pointer', padding: '10px 16px' }}
            >
              Use a different FocusGram account
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg, #0f172a)', color: 'var(--text, #f8fafc)', fontFamily: 'Geist, system-ui, sans-serif' }}>
      <p style={{ fontSize: 14, fontWeight: 600 }}>Continuing to Simulation Arena...</p>
    </main>
  );
}

export function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div role="status" aria-label="Loading" style={{ minHeight: '100vh', background: 'var(--bg)', padding: 'calc(var(--fg-header-h, 64px) + 24px) 24px 24px', boxSizing: 'border-box' }}><div style={{ height: 18, width: 'min(320px,70%)', borderRadius: 8, background: 'var(--s2, #e2e8f0)', marginBottom: 16 }} /><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 16 }}>{[0,1,2,3].map(i=><div key={i} style={{ aspectRatio: '16/10', borderRadius: 16, background: 'var(--s2, #e2e8f0)' }} />)}</div></div>;
  if (!user) {
    if (location.pathname.startsWith('/login') || location.pathname.startsWith('/register')) {
      return children;
    }
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (user.onboarding_completed === false && !location.pathname.startsWith('/register')) {
    return <Navigate to={`/register?step=${user.onboarding_step || 2}`} replace />;
  }
  return children;
}

export function ProfessionalRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div role="status" aria-label="Loading" style={{ minHeight: '100vh', background: 'var(--bg)', padding: 'calc(var(--fg-header-h, 64px) + 24px) 24px 24px', boxSizing: 'border-box' }}><div style={{ height: 18, width: 'min(320px,70%)', borderRadius: 8, background: 'var(--s2, #e2e8f0)', marginBottom: 16 }} /><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 16 }}>{[0,1,2,3].map(i=><div key={i} style={{ aspectRatio: '16/10', borderRadius: 16, background: 'var(--s2, #e2e8f0)' }} />)}</div></div>;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (user.onboarding_completed === false && !location.pathname.startsWith('/register')) {
    return <Navigate to={`/register?step=${user.onboarding_step || 2}`} replace />;
  }
  if (user.account_type === 'personal') {
    const target = getRedirectTarget(location.search, '/feed');
    return <Navigate to={target} replace />;
  }
  return children;
}

export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div role="status" aria-label="Loading" style={{ minHeight: '100vh', background: 'var(--bg)', padding: 'calc(var(--fg-header-h, 64px) + 24px) 24px 24px', boxSizing: 'border-box' }}><div style={{ height: 18, width: 'min(320px,70%)', borderRadius: 8, background: 'var(--s2, #e2e8f0)', marginBottom: 16 }} /><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 16 }}>{[0,1,2,3].map(i=><div key={i} style={{ aspectRatio: '16/10', borderRadius: 16, background: 'var(--s2, #e2e8f0)' }} />)}</div></div>;
  if (user) {
    if (user.onboarding_completed === false && (location.pathname.startsWith('/register') || location.pathname.startsWith('/login'))) {
      return children;
    }
    const ssoTx = extractSsoTransaction(location.search) || getStoredSsoTransaction();
    if (ssoTx) {
      return <SsoAuthorizationBridge ssoTx={ssoTx} fallbackChildren={children} />;
    }
    const target = getRedirectTarget(location.search) || getStoredRedirect();
    if (target) {
      clearStoredRedirect();
      if (target.startsWith('http://') || target.startsWith('https://')) {
        // Never append bearer tokens or user JSON into external redirect URLs.
        window.location.href = stripAuthCredentialsFromRedirect(target);
        return null;
      }
      return <Navigate to={target} replace />;
    }
    return <Navigate to="/feed" replace />;
  }
  return children;
}

export function RegisterRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div role="status" aria-label="Loading" style={{ minHeight: '100vh', background: 'var(--bg)', padding: 'calc(var(--fg-header-h, 64px) + 24px) 24px 24px', boxSizing: 'border-box' }}><div style={{ height: 18, width: 'min(320px,70%)', borderRadius: 8, background: 'var(--s2, #e2e8f0)', marginBottom: 16 }} /><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 16 }}>{[0,1,2,3].map(i=><div key={i} style={{ aspectRatio: '16/10', borderRadius: 16, background: 'var(--s2, #e2e8f0)' }} />)}</div></div>;
  if (user && user.onboarding_completed) {
    const ssoTx = extractSsoTransaction(location.search) || getStoredSsoTransaction();
    if (ssoTx) {
      return <SsoAuthorizationBridge ssoTx={ssoTx} fallbackChildren={children} />;
    }
    const target = getRedirectTarget(location.search) || getStoredRedirect() || '/feed';
    clearStoredRedirect();
    if (target.startsWith('http://') || target.startsWith('https://')) {
      window.location.href = stripAuthCredentialsFromRedirect(target);
      return null;
    }
    return <Navigate to={target} replace />;
  }
  return children;
}

export function AppLayout({ children, hideNav = false, noPadding = false, fullBleed = false, showFooter: showFooterProp }) {
  const location = useLocation();
  const { chromeVisible, chromeMode } = useImmersiveChrome();
  const chatMode = chromeMode === 'chat';
  // Chat open astana main header (logo/bell/search/menu) hide — fakt chat pill disel
  const effectiveHideNav = hideNav || (!chromeVisible && !chatMode);
  const isPrivate = (pathname) => {
    const privatePatterns = [
      /^\/feed(\/.*)?$/i,
      /^\/network(\/.*)?$/i,
      /^\/direct(\/.*)?$/i,
      /^\/saved(\/.*)?$/i,
      /^\/notifications(\/.*)?$/i,
      /^\/settings(\/.*)?$/i,
      /^\/videos$/i,
      /^\/posts\/new(\/.*)?$/i,
      /^\/posts\/publish(\/.*)?$/i,
      /^\/posts\/.*\/edit(\/.*)?$/i,
      /^\/creator\/dashboard(\/.*)?$/i
    ];
    return privatePatterns.some(pattern => pattern.test(pathname));
  };
  const showFooter = showFooterProp !== undefined ? showFooterProp : !isPrivate(location.pathname);

  return (
    // fullBleed uses lvh (not dvh): on the founder's mobile browser dvh
    // stayed shorter than the visible screen, leaving a white gap below
    // the chat input; lvh fills the screen and the keyboard offset in
    // MessageInput handles the virtual keyboard (2027-01-02).
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: fullBleed ? '100lvh' : '100vh', ...(fullBleed ? { height: '100lvh', overflow: 'hidden' } : {}), background: 'var(--bg)', color: 'var(--text)' }}>
      {!effectiveHideNav && <Navbar />}
      {!effectiveHideNav && <SidebarRail forceCollapsed={chatMode} />}
      {/* Layouts that manage their own spacing pass noPadding=true */}
      <main className="app-main" style={{
        flex: 1,
        minHeight: 0,
        marginLeft: effectiveHideNav ? 0 : (chatMode ? '92px' : 'var(--fg-sidebar-offset, 248px)'),
        marginTop: effectiveHideNav ? 0 : 'var(--fg-header-h, 64px)',
        transition: 'margin-left 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div className={`app-content-pad${(noPadding||fullBleed) ? ' no-pad' : ''}`} style={{
          flex: 1, minHeight: 0, display:'flex', flexDirection:'column',
          // fullBleed fills the flex column (main already offsets the
          // header); a dvh calc here mismatched the wrapper height and
          // left a white gap under the chat input (2027-01-02).
          ...(fullBleed ? {overflow:'hidden'} : noPadding ? {} : { padding: '16px 24px' }),
        }}>
          {(noPadding||fullBleed) ? children : (
            <div style={{ width: '100%', minWidth:0 }}>
              {children}
            </div>
          )}
        </div>
        {showFooter && <Footer />}
      </main>
      {!effectiveHideNav && !chatMode && <MobileBottomNav />}
    </div>
  );
}
