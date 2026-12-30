import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseConsent,
  buildConsent,
  ageStatusFromConsentPayload,
  ageStatusFromDateOfBirth,
  canLoadAnalytics,
  canLoadAdvertising,
  canLoadTagManager,
  canLoadConsiva,
} from '../src/utils/consent.js';

const adult = 'adult';
const minor = 'minor';
const unknown = 'unknown';

test('no stored decision means no consent', () => {
  assert.equal(parseConsent(null), null);
  assert.equal(parseConsent(''), null);
  assert.equal(parseConsent('not-json'), null);
  assert.equal(parseConsent('{}'), null);
  // Partial legacy value (only one purpose) is not a decision.
  assert.equal(parseConsent('{"analytics":true}'), null);
});

test('explicit decision round-trips', () => {
  const consent = buildConsent({ analytics: true, advertising: false }, new Date('2026-12-28T00:00:00Z'));
  assert.deepEqual(parseConsent(JSON.stringify(consent)), {
    analytics: true,
    advertising: false,
    functional: true,
    decidedAt: '2026-12-28T00:00:00.000Z',
  });
});

test('age status from /account/consent payload is fail-closed', () => {
  assert.equal(ageStatusFromConsentPayload({ is_minor: false, needs_date_of_birth: false }), 'adult');
  assert.equal(ageStatusFromConsentPayload({ is_minor: true, needs_date_of_birth: false }), 'minor');
  assert.equal(ageStatusFromConsentPayload({ is_minor: null, needs_date_of_birth: true }), 'unknown');
  assert.equal(ageStatusFromConsentPayload({ is_minor: false, needs_date_of_birth: true }), 'unknown');
  assert.equal(ageStatusFromConsentPayload({}), 'unknown');
  assert.equal(ageStatusFromConsentPayload(null), 'unknown');
  assert.equal(ageStatusFromConsentPayload({ data: { is_minor: false } }), 'adult');
});

test('age status from date of birth uses the exact 18th birthday', () => {
  const now = new Date('2026-12-28T00:00:00Z');
  assert.equal(ageStatusFromDateOfBirth('2008-12-28', now), 'adult');
  assert.equal(ageStatusFromDateOfBirth('2008-12-29', now), 'minor');
  assert.equal(ageStatusFromDateOfBirth('2030-01-01', now), 'unknown');
  assert.equal(ageStatusFromDateOfBirth('garbage', now), 'unknown');
  assert.equal(ageStatusFromDateOfBirth(null, now), 'unknown');
});

test('nothing loads without consent, for minors, or for unknown age', () => {
  const all = buildConsent({ analytics: true, advertising: true });
  for (const status of [minor, unknown]) {
    assert.equal(canLoadAnalytics(all, status), false);
    assert.equal(canLoadAdvertising(all, status), false);
    assert.equal(canLoadTagManager(all, status), false);
    assert.equal(canLoadConsiva(all, status), false);
  }
  assert.equal(canLoadAnalytics(null, adult), false);
  assert.equal(canLoadAdvertising(null, adult), false);
  assert.equal(canLoadTagManager(null, adult), false);
  assert.equal(canLoadConsiva(null, adult), false);
});

test('adult with granular consent loads only the granted purpose', () => {
  const analyticsOnly = buildConsent({ analytics: true, advertising: false });
  assert.equal(canLoadAnalytics(analyticsOnly, adult), true);
  assert.equal(canLoadAdvertising(analyticsOnly, adult), false);
  // GTM can fire advertising tags, so analytics-only must not load it.
  assert.equal(canLoadTagManager(analyticsOnly, adult), false);
  assert.equal(canLoadConsiva(analyticsOnly, adult), true);

  const rejected = buildConsent({ analytics: false, advertising: false });
  assert.equal(canLoadAnalytics(rejected, adult), false);
  assert.equal(canLoadAdvertising(rejected, adult), false);
  assert.equal(canLoadTagManager(rejected, adult), false);
  assert.equal(canLoadConsiva(rejected, adult), false);

  const all = buildConsent({ analytics: true, advertising: true });
  assert.equal(canLoadTagManager(all, adult), true);
});
