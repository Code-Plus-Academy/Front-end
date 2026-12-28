'use client';

/**
 * Monetag multitag, consent- and age-gated (audit R6).
 *
 * Previously this script was rendered unconditionally on notes resource
 * pages for every visitor, including minors and signed-out visitors, with
 * no consent check. It now loads only when the visitor has granted
 * advertising consent AND the account is confirmed adult (see ConsentGate).
 * Withdrawing consent reloads the page via ConsentGate, which is the only
 * way to stop an already-loaded Monetag script.
 *
 * Note: Monetag revenue still has no per-creator attribution; that is a
 * separate product decision (consent-gate + attribute, or remove).
 */

import { useEffect } from 'react';
import { useConsentGate } from '../providers/ConsentGate';

const MONETAG_ZONE_ID = process.env.NEXT_PUBLIC_MONETAG_ZONE_ID || '290172';

export default function MonetagTag() {
  const { advertisingAllowed } = useConsentGate();

  useEffect(() => {
    if (!advertisingAllowed) return;
    if (document.getElementById('monetag-tag-notes-detail')) return;
    const script = document.createElement('script');
    script.id = 'monetag-tag-notes-detail';
    script.src = 'https://quge5.com/88/tag.min.js';
    script.async = true;
    script.setAttribute('data-zone', MONETAG_ZONE_ID);
    script.setAttribute('data-cfasync', 'false');
    document.head.appendChild(script);
  }, [advertisingAllowed]);

  return null;
}
