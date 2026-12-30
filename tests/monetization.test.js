import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  CONTRACT_HEADER,
  FAIL_CLOSED_STATES,
  MONETIZATION_PATHS,
  adSurfaceGate,
  buildPayoutRequestBody,
  canLoadMonetag,
  createMonetizationClient,
  failClosedStateForCode,
  formatBpsPercent,
  formatCount,
  formatMinor,
  isMonetagEnabled,
  parsePayoutHistory,
  parseStatement,
} from '../src/monetization/monetization.js';

const validStatement = {
  schemaVersion: 1,
  currency: 'INR',
  impressions: { eligibleImpressions: 12345, filteredImpressions: 678 },
  effectiveEcpmMinor: 12345,
  breakdown: {
    grossMinor: 152399,
    platformFeeMinor: 60960,
    holdbackMinor: 9144,
    taxMinor: 8229,
    netMinor: 74066,
  },
  balances: { pendingMinor: 10000, availableMinor: 64066 },
  eligibility: { eligible: true, progressBps: 10000, reasons: [] },
};

test('integer minor-unit formatting is exact, Indian-grouped, no floats', () => {
  assert.equal(formatMinor(0), '₹0.00');
  assert.equal(formatMinor(5), '₹0.05');
  assert.equal(formatMinor(123456), '₹1,234.56');
  assert.equal(formatMinor(123456789), '₹12,34,567.89');
  assert.equal(formatMinor(-250), '-₹2.50');
  assert.equal(formatMinor('9007199254740993'), '₹9,00,71,99,25,47,409.93');
  assert.equal(formatMinor(10.5), null);
  assert.equal(formatMinor('12.34'), null);
  assert.equal(formatMinor(null), null);
  assert.equal(formatMinor(undefined), null);
  assert.equal(formatCount(1234567), '12,34,567');
  assert.equal(formatCount(1.5), null);
  assert.equal(formatBpsPercent(4250), '42.50%');
  assert.equal(formatBpsPercent(10000), '100.00%');
  assert.equal(formatBpsPercent(99999), '100.00%');
  assert.equal(formatBpsPercent(null), null);
});

test('fail-closed states cover policy, KYC, provider, consent and age gate', () => {
  for (const code of [
    'POLICY_UNCONFIGURED',
    'KYC_REQUIRED',
    'PROVIDER_NOT_CONFIGURED',
    'CONSENT_REQUIRED',
    'AGE_GATE_REQUIRED',
  ]) {
    assert.equal(failClosedStateForCode(code).code, code);
    assert.ok(FAIL_CLOSED_STATES[code].message.length > 0);
  }
  assert.equal(failClosedStateForCode('SOMETHING_ELSE'), null);
  assert.equal(failClosedStateForCode(undefined), null);
  // Blocked statement payloads surface their state, with no figures derived.
  for (const code of ['POLICY_UNCONFIGURED', 'KYC_REQUIRED', 'PROVIDER_NOT_CONFIGURED']) {
    const result = parseStatement({ schemaVersion: 1, state: code });
    assert.equal(result.ok, false);
    assert.equal(result.state.code, code);
  }
});

test('statement validation rejects schema mismatch and non-integer money', () => {
  assert.equal(parseStatement(validStatement).ok, true);
  assert.equal(
    parseStatement({ ...validStatement, schemaVersion: 2 }).state.code,
    'CONTRACT_MISMATCH',
  );
  const floatMoney = structuredClone(validStatement);
  floatMoney.breakdown.netMinor = 740.66;
  assert.equal(parseStatement(floatMoney).ok, false);
  const missing = structuredClone(validStatement);
  delete missing.balances.availableMinor;
  assert.equal(parseStatement(missing).ok, false);
  assert.equal(parseStatement(null).state.code, 'UNAVAILABLE');
  assert.equal(parsePayoutHistory({ schemaVersion: 1, payouts: [] }).ok, true);
  assert.equal(parsePayoutHistory({ schemaVersion: 9, payouts: [] }).ok, false);
});

test('client uses /api/v1 paths, contract header and schemaVersion 1', async () => {
  const calls = [];
  const http = {
    get: async (url, config) => {
      calls.push({ method: 'get', url, config });
      return {
        data: url.endsWith('/payouts')
          ? { schemaVersion: 1, currency: 'INR', payouts: [] }
          : validStatement,
      };
    },
    post: async (url, body, config) => {
      calls.push({ method: 'post', url, body, config });
      return { data: { schemaVersion: 1, payout: { id: 'p1', state: 'REQUESTED' } } };
    },
  };
  const client = createMonetizationClient(http);
  await client.fetchStatement();
  await client.fetchPayoutHistory();
  await client.requestPayout('payout-test-key');

  // Axios baseURL ends in /api, so relative /v1/... => final /api/v1/...
  assert.deepEqual(
    calls.map((c) => c.url),
    [
      '/v1/creator/earnings/statement',
      '/v1/creator/payouts',
      '/v1/creator/payouts/request',
    ],
  );
  assert.deepEqual(MONETIZATION_PATHS.statement, '/v1/creator/earnings/statement');
  for (const call of calls) {
    assert.equal(call.config.headers[CONTRACT_HEADER], '1');
  }
  assert.equal(calls[2].config.headers['Idempotency-Key'], 'payout-test-key');
  assert.deepEqual(calls[2].body, {
    schemaVersion: 1,
    idempotencyKey: 'payout-test-key',
  });
});

test('payout request asserts no amount, revenue, eCPM, KYC or TDS', () => {
  const body = buildPayoutRequestBody('key-1');
  assert.deepEqual(Object.keys(body).sort(), ['idempotencyKey', 'schemaVersion']);
  for (const forbidden of [
    'amountMinor',
    'amount',
    'grossMinor',
    'netMinor',
    'effectiveEcpmMinor',
    'kycVerified',
    'kycStatus',
    'taxMinor',
    'tdsBps',
    'destination',
  ]) {
    assert.equal(forbidden in body, false, forbidden);
  }
  assert.throws(() => buildPayoutRequestBody(''), /idempotencyKey/);
});

test('Monetag defaults off and ad surfaces fail closed before consent/adult', () => {
  assert.equal(isMonetagEnabled(undefined), false);
  assert.equal(isMonetagEnabled('false'), false);
  assert.equal(isMonetagEnabled('true'), true);
  assert.equal(canLoadMonetag({ flagValue: undefined, advertisingAllowed: true }), false);
  assert.equal(canLoadMonetag({ flagValue: 'true', advertisingAllowed: false }), false);
  assert.equal(canLoadMonetag({ flagValue: 'true', advertisingAllowed: true }), true);

  assert.equal(
    adSurfaceGate({ consent: { advertising: true }, ageStatus: 'adult' }).state.code,
    'PROVIDER_NOT_CONFIGURED',
  );
  assert.equal(
    adSurfaceGate({
      consent: { advertising: true },
      ageStatus: 'minor',
      monetagFlag: 'true',
    }).state.code,
    'AGE_GATE_REQUIRED',
  );
  assert.equal(
    adSurfaceGate({
      consent: { advertising: true },
      ageStatus: 'unknown',
      monetagFlag: 'true',
    }).state.code,
    'AGE_GATE_REQUIRED',
  );
  assert.equal(
    adSurfaceGate({
      consent: { advertising: false },
      ageStatus: 'adult',
      monetagFlag: 'true',
    }).state.code,
    'CONSENT_REQUIRED',
  );
  assert.equal(
    adSurfaceGate({
      consent: { advertising: true },
      ageStatus: 'adult',
      monetagFlag: 'true',
    }).allowed,
    true,
  );
});

test('no client money calculation or earning-guarantee copy in new code', () => {
  const sources = [
    '../src/monetization/monetization.js',
    '../src/components/monetization/CreatorMonetization.jsx',
  ].map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'));
  const joined = sources.join('\n');
  // No float division/multiplication of money fields, no derived totals.
  assert.doesNotMatch(joined, /grossMinor\s*[-+*/]/);
  assert.doesNotMatch(joined, /netMinor\s*[-+*/]/);
  assert.doesNotMatch(joined, /availableMinor\s*[-+*/]/);
  // Float division by 100 is forbidden; BigInt /100n display formatting is not.
  assert.doesNotMatch(joined, /\/\s*100(?![0-9n])/);
  assert.doesNotMatch(joined, /guaranteed earning|earn guaranteed|guaranteed payout/i);
  assert.match(joined, /eligible opportunity|opportunity to earn/i);
});
