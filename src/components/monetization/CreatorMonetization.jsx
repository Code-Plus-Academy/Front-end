'use client';

/**
 * Creator monetization screen (Phase 2, draft PR #128).
 *
 * Renders ONLY server-returned integer minor-unit fields from
 * GET /api/v1/creator/earnings/statement and GET /api/v1/creator/payouts
 * (contract header X-FocusGram-Contract-Version: 1, schemaVersion: 1).
 * No revenue / eCPM / fee / holdback / tax / net / eligibility math and no
 * KYC/TDS self-assertion happens on the client. Blocked states
 * (POLICY_UNCONFIGURED, KYC_REQUIRED, PROVIDER_NOT_CONFIGURED, consent /
 * age gate, contract mismatch, load failure) render explicitly and the
 * payout button stays disabled unless the server says eligible === true.
 * Copy promises an eligible opportunity only — never earning or payout.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import api from '../../api/axios';
import { useConsentGate } from '../providers/ConsentGate';
import {
  FAIL_CLOSED_STATES,
  createMonetizationClient,
  errorCodeFrom,
  failClosedStateForCode,
  formatBpsPercent,
  formatCount,
  formatMinor,
  newIdempotencyKey,
} from '../../monetization/monetization';

const client = createMonetizationClient(api);

function Row({ label, value, T, strong }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '8px 0',
        borderBottom: `1px solid ${T.border}`,
        fontSize: 12.5,
      }}
    >
      <span style={{ color: T.txt2 }}>{label}</span>
      <span style={{ color: T.txt, fontWeight: strong ? 700 : 600 }}>
        {value ?? '—'}
      </span>
    </div>
  );
}

function BlockedState({ state, T }) {
  if (!state) return null;
  return (
    <div
      role="status"
      data-monetization-state={state.code}
      style={{
        padding: '14px',
        borderRadius: 10,
        border: `1px solid ${T.border}`,
        background: T.surf,
        marginBottom: 12,
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 700, color: T.txt }}>
        {state.title}
      </div>
      <div style={{ fontSize: 12, color: T.txt2, marginTop: 4, lineHeight: 1.5 }}>
        {state.message}
      </div>
      <div style={{ fontSize: 10, color: T.txt3, marginTop: 6 }}>{state.code}</div>
    </div>
  );
}

export default function CreatorMonetization({ T }) {
  const { advertisingAllowed, ageStatus } = useConsentGate();
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(null);
  const [statement, setStatement] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [payoutCurrency, setPayoutCurrency] = useState('INR');
  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState(null);
  // One idempotency key per payout intent; retries reuse it verbatim.
  const idempotencyKeyRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statementResult, historyResult] = await Promise.all([
        client.fetchStatement(),
        client.fetchPayoutHistory(),
      ]);
      if (!statementResult.ok) {
        setBlocked(statementResult.state);
        setStatement(null);
      } else {
        setBlocked(null);
        setStatement(statementResult.statement);
      }
      setPayouts(historyResult.ok ? historyResult.payouts : []);
      if (historyResult.currency) setPayoutCurrency(historyResult.currency);
    } catch (error) {
      const state =
        failClosedStateForCode(errorCodeFrom(error)) ||
        FAIL_CLOSED_STATES.UNAVAILABLE;
      setBlocked(state);
      setStatement(null);
      setPayouts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const eligibility = statement?.eligibility || {};
  const payoutBlockedState =
    failClosedStateForCode(eligibility.state || eligibility.code) ||
    (eligibility.kycStatus === 'required'
      ? FAIL_CLOSED_STATES.KYC_REQUIRED
      : null) ||
    (eligibility.providerStatus === 'not_configured'
      ? FAIL_CLOSED_STATES.PROVIDER_NOT_CONFIGURED
      : null) ||
    (eligibility.policyStatus === 'unconfigured'
      ? FAIL_CLOSED_STATES.POLICY_UNCONFIGURED
      : null);
  const canRequest =
    !loading && !requesting && !blocked && !payoutBlockedState &&
    eligibility.eligible === true;

  const onRequestPayout = async () => {
    if (!canRequest) return;
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = newIdempotencyKey();
    }
    setRequesting(true);
    setRequestError(null);
    try {
      await client.requestPayout(idempotencyKeyRef.current);
      idempotencyKeyRef.current = null; // next intent gets a fresh key
      await load();
    } catch (error) {
      // Keep the same key so a retry cannot create a duplicate payout.
      const state = failClosedStateForCode(errorCodeFrom(error));
      setRequestError(state ? state.message : 'Payout request failed. Try again.');
    } finally {
      setRequesting(false);
    }
  };

  const currency = statement?.currency || 'INR';
  const card = {
    background: T.card,
    border: `1px solid ${T.border}`,
    borderRadius: 10,
    boxShadow: T.shadow,
    padding: 14,
    marginBottom: 12,
  };

  // Ad-surface consent/age state (ads never load before consent + adult).
  const adGateState = !advertisingAllowed
    ? ageStatus !== 'adult'
      ? FAIL_CLOSED_STATES.AGE_GATE_REQUIRED
      : FAIL_CLOSED_STATES.CONSENT_REQUIRED
    : null;

  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 800, color: T.txt, marginBottom: 6 }}>
        Earnings Center
      </div>
      <p style={{ fontSize: 12, color: T.txt2, lineHeight: 1.5, marginBottom: 14 }}>
        Eligible creators have an opportunity to earn from ads shown with their
        content. Amounts below are calculated by the server after invalid
        traffic filtering and reconciliation; earning and payout are not
        guaranteed.
      </p>

      {loading && (
        <div style={{ ...card, color: T.txt3, fontSize: 12 }}>Loading…</div>
      )}

      {!loading && blocked && <BlockedState state={blocked} T={T} />}
      {!loading && !blocked && payoutBlockedState && (
        <BlockedState state={payoutBlockedState} T={T} />
      )}

      {!loading && statement && (
        <>
          <div style={card}>
            <Row
              label="Eligible impressions"
              value={formatCount(statement.impressions.eligibleImpressions)}
              T={T}
            />
            <Row
              label="Filtered impressions"
              value={formatCount(statement.impressions.filteredImpressions)}
              T={T}
            />
            <Row
              label="Effective eCPM"
              value={formatMinor(statement.effectiveEcpmMinor, currency)}
              T={T}
            />
          </div>

          <div style={card}>
            <Row label="Gross" value={formatMinor(statement.breakdown.grossMinor, currency)} T={T} />
            <Row label="Platform fee" value={formatMinor(statement.breakdown.platformFeeMinor, currency)} T={T} />
            <Row label="Holdback" value={formatMinor(statement.breakdown.holdbackMinor, currency)} T={T} />
            <Row label="Tax withheld" value={formatMinor(statement.breakdown.taxMinor, currency)} T={T} />
            <Row label="Net" value={formatMinor(statement.breakdown.netMinor, currency)} T={T} strong />
          </div>

          <div style={card}>
            <Row label="Pending" value={formatMinor(statement.balances.pendingMinor, currency)} T={T} />
            <Row label="Available" value={formatMinor(statement.balances.availableMinor, currency)} T={T} strong />
            <Row
              label="Payout eligibility progress"
              value={formatBpsPercent(eligibility.progressBps)}
              T={T}
            />
            {Array.isArray(eligibility.reasons) &&
              eligibility.reasons.length > 0 && (
                <div style={{ fontSize: 11.5, color: T.txt3, paddingTop: 8 }}>
                  {eligibility.reasons.join(', ')}
                </div>
              )}
          </div>
        </>
      )}

      <button
        type="button"
        disabled={!canRequest}
        onClick={onRequestPayout}
        style={{
          width: '100%',
          padding: 12,
          borderRadius: 9,
          fontSize: 13,
          fontWeight: 700,
          border: 'none',
          background: canRequest ? T.green : T.surf,
          color: canRequest ? '#fff' : T.txt3,
          cursor: canRequest ? 'pointer' : 'not-allowed',
          marginBottom: 12,
        }}
      >
        {requesting ? 'Requesting…' : 'Request payout'}
      </button>
      {requestError && (
        <div role="alert" style={{ fontSize: 12, color: T.red, marginBottom: 12 }}>
          {requestError}
        </div>
      )}

      <div style={card}>
        <div style={{ fontSize: 13, fontWeight: 700, color: T.txt, marginBottom: 8 }}>
          Payout history
        </div>
        {payouts.length === 0 ? (
          <div style={{ fontSize: 12, color: T.txt3 }}>No payout requests yet.</div>
        ) : (
          payouts.map((payout) => (
            <Row
              key={payout.id}
              label={`${payout.state || 'UNKNOWN'} · ${payout.requestedAt || ''}`}
              value={formatMinor(payout.amountMinor, payout.currency || payoutCurrency)}
              T={T}
            />
          ))
        )}
      </div>

      {adGateState && <BlockedState state={adGateState} T={T} />}
    </div>
  );
}
