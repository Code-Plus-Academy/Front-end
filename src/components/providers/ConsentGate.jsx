'use client';

/**
 * Consent + minor gate for every third-party tracking/advertising tag
 * (audit R6): GTM, GA4, Consiva and (via MonetagTag) Monetag.
 *
 * Before this component existed, GTM + Consiva loaded in <head> for every
 * visitor, GA4 loaded unconditionally, the Consent Mode default was set only
 * after GTM had already run, and the stored consent key was written by
 * nothing in the repo. Now:
 *
 * 1. Nothing third-party loads until the visitor makes an explicit choice
 *    in the banner below (stored in localStorage `cpa_cookie_consent_v2`).
 * 2. Even with consent, tags load only for signed-in accounts the back end
 *    confirms are adults (GET /account/consent -> is_minor === false).
 *    Minors, accounts without a date of birth, and signed-out visitors
 *    (age unknown) load nothing. Fail closed, mirroring back-end telemetry
 *    eligibility.
 * 3. GTM needs BOTH analytics and advertising consent because the container
 *    can fire tags this repo cannot see. GA4 + first-party telemetry need
 *    analytics consent. Monetag needs advertising consent.
 * 4. Withdrawing consent (or signing out / switching to a minor account)
 *    after tags have loaded reloads the page, because already-loaded
 *    third-party scripts cannot be unloaded any other way.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import api from '../../api/axios';
import {
  CONSENT_STORAGE_KEY,
  CONSENT_CHANGED_EVENT,
  parseConsent,
  buildConsent,
  ageStatusFromConsentPayload,
  ageStatusFromDateOfBirth,
  canLoadAnalytics,
  canLoadAdvertising,
  canLoadTagManager,
  canLoadConsiva,
} from '../../utils/consent';

export const GTM_CONTAINER_ID = 'GTM-548KL4JC';
export const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-FBEPXNWNR0';

const ConsentGateContext = createContext({
  consent: null,
  ageStatus: 'unknown',
  analyticsAllowed: false,
  advertisingAllowed: false,
  openSettings: () => {},
});

export function useConsentGate() {
  return useContext(ConsentGateContext);
}

function readStoredConsent() {
  try {
    return parseConsent(window.localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

function pushConsentUpdate(consent) {
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  gtag('consent', 'update', {
    ad_storage: consent?.advertising ? 'granted' : 'denied',
    analytics_storage: consent?.analytics ? 'granted' : 'denied',
    ad_user_data: consent?.advertising ? 'granted' : 'denied',
    ad_personalization: consent?.advertising ? 'granted' : 'denied',
    personalization_storage: consent?.analytics ? 'granted' : 'denied',
  });
}

function injectScript(id, src, attrs = {}) {
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.src = src;
  script.async = true;
  for (const [key, value] of Object.entries(attrs)) {
    script.setAttribute(key, value);
  }
  document.head.appendChild(script);
}

export function ConsentProvider({ user, loading, children }) {
  const [consent, setConsent] = useState(null);
  const [consentLoaded, setConsentLoaded] = useState(false);
  const [ageStatus, setAgeStatus] = useState('unknown');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const prevAllowedRef = useRef({ analytics: false, advertising: false });

  const userKey = user?.id || user?.user_id || user?._id || '';

  // Read the stored decision once, then stay in sync across tabs/components.
  useEffect(() => {
    setConsent(readStoredConsent());
    setConsentLoaded(true);
    const sync = () => setConsent(readStoredConsent());
    window.addEventListener(CONSENT_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CONSENT_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Age status: signed-out or still-loading auth is 'unknown' (fail closed).
  // Signed-in accounts are checked against the back end, which is the source
  // of truth for date of birth; the user payload does not carry it.
  useEffect(() => {
    if (loading || !userKey) {
      setAgeStatus('unknown');
      return undefined;
    }
    // Fallback only if a future payload includes the date of birth; the
    // back-end check below still runs and wins.
    if (user?.date_of_birth) {
      setAgeStatus(ageStatusFromDateOfBirth(user.date_of_birth));
    }
    let cancelled = false;
    api
      .get('/account/consent')
      .then((response) => {
        if (!cancelled) {
          setAgeStatus(ageStatusFromConsentPayload(response.data));
        }
      })
      .catch(() => {
        if (!cancelled) setAgeStatus('unknown');
      });
    return () => {
      cancelled = true;
    };
  }, [loading, userKey, user?.date_of_birth]);

  const analyticsAllowed = canLoadAnalytics(consent, ageStatus);
  const advertisingAllowed = canLoadAdvertising(consent, ageStatus);
  const tagManagerAllowed = canLoadTagManager(consent, ageStatus);
  const consivaAllowed = canLoadConsiva(consent, ageStatus);

  // Load third-party tags only after consent + adult confirmation, with the
  // Consent Mode update pushed before any tag script is injected.
  useEffect(() => {
    if (!consentLoaded) return;
    const prev = prevAllowedRef.current;
    if (
      (prev.analytics && !analyticsAllowed) ||
      (prev.advertising && !advertisingAllowed)
    ) {
      // Consent withdrawn / signed out / minor account after tags loaded:
      // a reload is the only way to actually stop already-loaded scripts
      // (including Monetag). After reload the withdrawn purpose stays off,
      // so this cannot loop.
      pushConsentUpdate(consent);
      window.location.reload();
      return;
    }
    prevAllowedRef.current = {
      analytics: analyticsAllowed,
      advertising: advertisingAllowed,
    };
    if (!analyticsAllowed && !advertisingAllowed) return;
    pushConsentUpdate(consent);
    if (consivaAllowed) {
      injectScript('cpa-consiva-sdk', 'https://api.consiva.ai/sdk.js', {
        'data-domain-id': 'fda61c8f-5530-4bbe-bf8f-fc274dab6d15',
        'data-api-url': 'https://api.consiva.ai',
      });
    }
    if (analyticsAllowed) {
      injectScript(
        'cpa-ga4',
        `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`,
      );
    }
    if (tagManagerAllowed) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      injectScript(
        'cpa-gtm',
        `https://www.googletagmanager.com/gtm.js?id=${GTM_CONTAINER_ID}`,
      );
    }
  }, [
    consentLoaded,
    consent,
    analyticsAllowed,
    advertisingAllowed,
    tagManagerAllowed,
    consivaAllowed,
  ]);

  const saveConsent = useCallback((choice) => {
    const next = buildConsent(choice);
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable: keep the in-memory choice for this page only.
    }
    setConsent(next);
    setSettingsOpen(false);
    window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
  }, []);

  const openSettings = useCallback(() => setSettingsOpen(true), []);

  const value = useMemo(
    () => ({
      consent,
      ageStatus,
      analyticsAllowed,
      advertisingAllowed,
      openSettings,
    }),
    [consent, ageStatus, analyticsAllowed, advertisingAllowed, openSettings],
  );

  const showBanner = consentLoaded && (consent === null || settingsOpen);

  return (
    <ConsentGateContext.Provider value={value}>
      {children}
      {consentLoaded && consent !== null && !settingsOpen ? (
        <button
          type="button"
          onClick={openSettings}
          style={{
            position: 'fixed',
            left: 12,
            bottom: 12,
            zIndex: 9998,
            border: '1px solid rgba(23,18,51,0.18)',
            borderRadius: 999,
            padding: '6px 12px',
            background: 'rgba(255,255,255,0.92)',
            color: '#171233',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Cookie settings
        </button>
      ) : null}
      {showBanner ? (
        <section
          role="dialog"
          aria-label="Cookie consent"
          style={{
            position: 'fixed',
            left: 12,
            right: 12,
            bottom: 12,
            zIndex: 9999,
            maxWidth: 560,
            margin: '0 auto',
            boxSizing: 'border-box',
            borderRadius: 16,
            padding: 18,
            background: '#ffffff',
            color: '#171233',
            boxShadow: '0 18px 50px rgba(11,8,48,0.28)',
            fontFamily: 'inherit',
          }}
        >
          <p style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800 }}>
            Cookies and ads
          </p>
          <p style={{ margin: '0 0 14px', fontSize: 13.5, lineHeight: 1.55, color: '#554e73' }}>
            We load analytics and advertising tags only if you agree, and only
            on accounts confirmed to be 18 or older. Nothing is loaded for
            minors or when age is unknown. See our{' '}
            <a href="/privacy" style={{ color: '#3b5bff', fontWeight: 700 }}>
              Privacy Policy
            </a>
            .
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              onClick={() => saveConsent({ analytics: true, advertising: true })}
              style={{
                border: 0,
                borderRadius: 999,
                padding: '10px 16px',
                background: '#3b5bff',
                color: '#ffffff',
                fontSize: 14,
                fontWeight: 750,
                cursor: 'pointer',
              }}
            >
              Accept all
            </button>
            <button
              type="button"
              onClick={() => saveConsent({ analytics: true, advertising: false })}
              style={{
                border: '1px solid #cfc9e8',
                borderRadius: 999,
                padding: '10px 16px',
                background: '#ffffff',
                color: '#171233',
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Analytics only
            </button>
            <button
              type="button"
              onClick={() => saveConsent({ analytics: false, advertising: false })}
              style={{
                border: '1px solid #cfc9e8',
                borderRadius: 999,
                padding: '10px 16px',
                background: '#ffffff',
                color: '#171233',
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Reject all
            </button>
          </div>
        </section>
      ) : null}
    </ConsentGateContext.Provider>
  );
}
