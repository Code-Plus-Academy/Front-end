'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { baseApiUrl, clearStoredAuthCredentials, refreshSessionAccessToken } from '../api/axios';
import { getGraphQLMe, normalizeGraphQLUser } from '../api/graphql';
import supabase from '../lib/supabaseClient';
import {
  AUTH_STATUS_EVENT,
  AUTH_SYNC_CHANNEL_NAME,
  classifyRefreshFailure,
  isAuthUnauthenticatedError,
} from '../utils/authRefreshManager';
import {
  getRedirectTarget,
  getStoredRedirect,
  clearStoredRedirect,
  stripAuthCredentialsFromRedirect,
} from '../utils/navigation';

const AuthContext = createContext(null);

/**
 * Native Supabase Session Management with GraphQL Auth & Instant Hydration:
 * - Instant 0ms hydration from localStorage cached profile (`cpa_user`)
 * - Zero blocking waterfall: Bearer token is sent with all requests automatically
 * - Background profile sync & revalidation via GraphQL `ME_QUERY`
 * - Synchronizes with supabase.auth.onAuthStateChange
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const token = localStorage.getItem('cpa_access_token');
        const cached = localStorage.getItem('cpa_user');
        if (token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
        if (cached) {
          return JSON.parse(cached);
        }
      } catch (_) {}
    }
    return null;
  });

  // Cached browser data is display-only. Do not mark a user authenticated until
  // the backend verifies the HttpOnly session via /auth/me (or refresh recovery).
  const [authStatus, setAuthStatus] = useState('loading');

  const [loading, setLoading] = useState(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('cpa_access_token');
      const cached = localStorage.getItem('cpa_user');
      if (token && cached) {
        // Instant hydration! No blocking blank screen on reload.
        return false;
      }
    }
    return true;
  });

  const fetchAuthenticatedUser = useCallback(async () => {
    try {
      const meData = await getGraphQLMe();
      if (meData) return meData;
    } catch (gqlErr) {
      if (isAuthUnauthenticatedError(gqlErr)) {
        throw gqlErr;
      }
    }
    const res = await api.get('/auth/me');
    return normalizeGraphQLUser(res.data?.user || res.data);
  }, []);

  const revalidateOrRecoverSession = useCallback(async () => {
    try {
      const resolvedUser = await fetchAuthenticatedUser();
      if (resolvedUser) {
        setUser(resolvedUser);
        setAuthStatus('authenticated');
        if (typeof window !== 'undefined') {
          localStorage.setItem('cpa_user', JSON.stringify(resolvedUser));
        }
        return resolvedUser;
      }
      return null;
    } catch (err) {
      if (!isAuthUnauthenticatedError(err)) {
        // Transient network / 5xx during /auth/me: preserve cached session state
        setAuthStatus('temporarily_unavailable');
        return null;
      }

      // Single controlled recovery via HttpOnly refresh cookie before concluding unauthenticated
      try {
        const staleToken = typeof window !== 'undefined' ? localStorage.getItem('cpa_access_token') : null;
        await refreshSessionAccessToken({ staleAccessToken: staleToken });
        const recoveredUser = await fetchAuthenticatedUser();
        if (recoveredUser) {
          setUser(recoveredUser);
          setAuthStatus('authenticated');
          if (typeof window !== 'undefined') {
            localStorage.setItem('cpa_user', JSON.stringify(recoveredUser));
          }
          return recoveredUser;
        }
        setAuthStatus('temporarily_unavailable');
        return null;
      } catch (recoveryErr) {
        const classification = classifyRefreshFailure(recoveryErr);
        if (classification.clearCredentials) {
          setUser(null);
          setAuthStatus('unauthenticated');
          clearStoredAuthCredentials();
        } else {
          setAuthStatus('temporarily_unavailable');
        }
        return null;
      }
    }
  }, [fetchAuthenticatedUser]);

  // Synchronize user and API token via GraphQL / REST with transient preservation
  const syncSession = useCallback(async (session) => {
    if (session?.access_token) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('cpa_access_token', session.access_token);
      }
      api.defaults.headers.common['Authorization'] = `Bearer ${session.access_token}`;
    }

    try {
      await revalidateOrRecoverSession();
    } finally {
      setLoading(false);
    }
  }, [revalidateOrRecoverSession]);

  useEffect(() => {
    // 1. Check URL parameters for OAuth or magic link tokens
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlAccessToken = params.get('access_token');
      const urlRefreshToken = params.get('token');
      const isResetPasswordRoute = window.location.pathname.startsWith('/reset-password');

      if (!isResetPasswordRoute && (urlAccessToken || urlRefreshToken)) {
        if (urlAccessToken) {
          localStorage.setItem('cpa_access_token', urlAccessToken);
          api.defaults.headers.common['Authorization'] = `Bearer ${urlAccessToken}`;
        }
        if (urlRefreshToken) {
          localStorage.setItem('cpa_refresh_token', urlRefreshToken);
        }

        // Authorize and resolve URL-based redirect target (from query params or pre-OAuth session)
        const redirectTarget = getRedirectTarget(window.location.search) || getStoredRedirect();
        clearStoredRedirect();

        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);

        if (redirectTarget) {
          if (redirectTarget.startsWith('http://') || redirectTarget.startsWith('https://')) {
            // Never copy bearer credentials or user payloads into external URLs.
            window.location.href = stripAuthCredentialsFromRedirect(redirectTarget);
            return;
          } else if (window.location.pathname !== redirectTarget || window.location.pathname === '/login' || window.location.pathname === '/') {
            window.location.href = redirectTarget;
            return;
          }
        }
      }
    }

    // 2. Initial Session Check via Supabase, GraphQL & /auth/refresh recovery
    let isMounted = true;
    const handleAuthStatusEvent = (event) => {
      if (!isMounted || !event?.detail?.status) return;
      const nextStatus = event.detail.status;
      if (nextStatus === 'authenticated') {
        // A client event is only a revalidation signal, never proof of identity.
        revalidateOrRecoverSession().catch(() => {});
        return;
      }
      setAuthStatus(nextStatus);
      if (nextStatus === 'unauthenticated') {
        setUser(null);
      }
    };
    const handleStorageSync = (event) => {
      if (!isMounted) return;
      if (event.key === 'cpa_access_token' && event.newValue) {
        api.defaults.headers.common['Authorization'] = `Bearer ${event.newValue}`;
        revalidateOrRecoverSession().catch(() => {});
      } else if (event.key === 'cpa_user' && event.newValue === null) {
        setUser(null);
        revalidateOrRecoverSession().catch(() => {});
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener(AUTH_STATUS_EVENT, handleAuthStatusEvent);
      window.addEventListener('storage', handleStorageSync);
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!isMounted) return;
      if (session) {
        await syncSession(session);
      } else {
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('cpa_access_token');
          if (token && !api.defaults.headers.common['Authorization']) {
            api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          }
        }
        await revalidateOrRecoverSession();
        if (isMounted) setLoading(false);
      }
    }).catch(() => {
      if (isMounted) {
        setAuthStatus((prev) => (prev === 'loading' ? 'temporarily_unavailable' : prev));
        setLoading(false);
      }
    });

    // 3. Supabase Auth State Change Listener (Native Session Persistence & Refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        if (session?.access_token) {
          localStorage.setItem('cpa_access_token', session.access_token);
          api.defaults.headers.common['Authorization'] = `Bearer ${session.access_token}`;
        }
        revalidateOrRecoverSession().catch(() => {});
      } else if (event === 'SIGNED_OUT') {
        // Supabase sign-out must not clear the backend session: new users
        // who never had a Supabase session were being logged out here.
        // Revalidate the backend session; only that decides auth state.
        revalidateOrRecoverSession().catch(() => {});
      }
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
      if (typeof window !== 'undefined') {
        window.removeEventListener(AUTH_STATUS_EVENT, handleAuthStatusEvent);
        window.removeEventListener('storage', handleStorageSync);
      }
    };
  }, [syncSession, revalidateOrRecoverSession]);

  const login = useCallback((userData) => {
    if (userData?.access_token) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('cpa_access_token', userData.access_token);
      }
      api.defaults.headers.common['Authorization'] = `Bearer ${userData.access_token}`;
    }
    const rawUser = userData?.user || userData;
    const normalized = normalizeGraphQLUser(rawUser);
    if (normalized && typeof window !== 'undefined') {
      localStorage.setItem('cpa_user', JSON.stringify(normalized));
    }
    setUser(normalized || rawUser);
    // Login response data is not cached-session proof. Confirm the HttpOnly
    // session with the backend before marking the client authenticated.
    setAuthStatus('loading');
    setLoading(true);
    revalidateOrRecoverSession().finally(() => setLoading(false));
  }, [revalidateOrRecoverSession]);

  const logout = useCallback(async () => {
    const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('cpa_refresh_token') : null;
    const accessToken = typeof window !== 'undefined' ? localStorage.getItem('cpa_access_token') : null;

    setUser(null);
    setAuthStatus('unauthenticated');
    clearStoredAuthCredentials();
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const ch = new BroadcastChannel(AUTH_SYNC_CHANNEL_NAME);
        ch.postMessage({ type: 'SIGNED_OUT', reason: 'explicit_logout' });
        ch.close();
      } catch {}
    }

    try {
      await supabase.auth.signOut();
    } catch {}

    try {
      await api.post('/auth/logout', { refresh_token: refreshToken, token: accessToken });
    } catch {
      try {
        const logoutUrl = baseApiUrl + '/auth/logout';
        await fetch(logoutUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({ refresh_token: refreshToken, token: accessToken }),
          credentials: 'include',
          keepalive: true,
        });
      } catch {}
    }
  }, []);

  const updateUser = useCallback((patch) => {
    setUser(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      if (typeof window !== 'undefined') {
        localStorage.setItem('cpa_user', JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    return revalidateOrRecoverSession();
  }, [revalidateOrRecoverSession]);

  return (
    <AuthContext.Provider value={{ user, loading, authStatus, login, logout, updateUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

