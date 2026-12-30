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
 * Until that decision, NEXT_PUBLIC_MONETAG_ENABLED defaults off.
 */

import { useEffect } from 'react';
import { useConsentGate } from '../providers/ConsentGate';
import { canLoadMonetag } from '../../monetization/monetization';

const MONETAG_ZONE_ID = process.env.NEXT_PUBLIC_MONETAG_ZONE_ID || '290172';

export default function MonetagTag() {
  const { advertisingAllowed } = useConsentGate();
  // Default OFF until the keep/remove decision: Monetag loads only when
  // NEXT_PUBLIC_MONETAG_ENABLED === 'true' AND advertising consent +
  // confirmed adult. No ads before consent, ever.
  const monetagFlag = process.env.NEXT_PUBLIC_MONETAG_ENABLED;

  useEffect(() => {
    if (!canLoadMonetag({ flagValue: monetagFlag, advertisingAllowed })) return;
    if (document.getElementById('monetag-tag-notes-detail')) return;
    const script = document.createElement('script');
    script.id = 'monetag-tag-notes-detail';
    script.src = 'https://quge5.com/88/tag.min.js';
    script.async = true;
    script.setAttribute('data-zone', MONETAG_ZONE_ID);
    script.setAttribute('data-cfasync', 'false');
    document.head.appendChild(script);
  }, [advertisingAllowed, monetagFlag]);

  return null;
}
