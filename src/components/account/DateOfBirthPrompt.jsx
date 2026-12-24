'use client';

import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

const DISMISS_KEY = 'focusgram_dob_prompt_dismissed_session';

function consentPayload(data) {
  return data?.data && typeof data.data === 'object' ? data.data : data;
}

function localDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DateOfBirthPrompt() {
  const { user, loading } = useAuth();
  const [visible, setVisible] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  const userKey = user?.id || user?.user_id || user?._id || (user ? 'signed-in' : '');
  const today = useMemo(() => localDateInputValue(new Date()), []);
  const earliest = useMemo(() => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 120);
    return localDateInputValue(date);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function checkConsent() {
      if (loading || !userKey) {
        setVisible(false);
        return;
      }

      try {
        if (window.sessionStorage.getItem(DISMISS_KEY) === userKey) return;
      } catch {
        // Session storage can be unavailable in some webviews; still check.
      }

      try {
        const response = await api.get('/account/consent');
        const consent = consentPayload(response.data);
        if (!cancelled && consent?.needs_date_of_birth === true) {
          setVisible(true);
        }
      } catch {
        // Do not block the website if the consent check is unavailable.
        if (!cancelled) setVisible(false);
      }
    }

    checkConsent();
    return () => {
      cancelled = true;
    };
  }, [loading, userKey]);

  if (!visible) return null;

  const dismiss = () => {
    try {
      window.sessionStorage.setItem(DISMISS_KEY, userKey);
    } catch {
      // Closing still works when session storage is unavailable.
    }
    setVisible(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!dateOfBirth || submitting) return;

    setSubmitting(true);
    setError('');

    try {
      const response = await api.patch('/account/date-of-birth', {
        date_of_birth: dateOfBirth,
      });
      const result = consentPayload(response.data);
      setSavedMessage(
        result?.is_minor
          ? 'Date of birth saved. Guardian consent is still required for personalised feedback.'
          : 'Date of birth saved. Your feedback can now be recorded.'
      );
    } catch (requestError) {
      const status = requestError?.response?.status;
      const payload = consentPayload(requestError?.response?.data);
      if (status === 409) {
        setSavedMessage('Your date of birth is already saved.');
      } else {
        setError(
          payload?.message ||
            'Date of birth could not be saved. Check the date and try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'rgba(11, 8, 48, 0.58)',
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="focusgram-dob-title"
        style={{
          width: '100%',
          maxWidth: 430,
          boxSizing: 'border-box',
          borderRadius: 24,
          padding: 28,
          background: '#ffffff',
          color: '#171233',
          boxShadow: '0 24px 70px rgba(11, 8, 48, 0.28)',
          fontFamily: 'inherit',
        }}
      >
        <p
          style={{
            margin: '0 0 8px',
            color: '#6d28d9',
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
          }}
        >
          One quick detail
        </p>
        <h2 id="focusgram-dob-title" style={{ margin: '0 0 10px', fontSize: 28, lineHeight: 1.15 }}>
          Add your date of birth
        </h2>
        <p style={{ margin: '0 0 20px', color: '#554e73', lineHeight: 1.55 }}>
          Your account does not have a date of birth yet. Add it once so FocusGram can
          apply the right age and consent rules and record your feedback correctly.
        </p>

        {savedMessage ? (
          <>
            <p
              role="status"
              style={{
                margin: '0 0 20px',
                borderRadius: 14,
                padding: '12px 14px',
                background: '#ecfdf5',
                color: '#065f46',
                lineHeight: 1.45,
              }}
            >
              {savedMessage}
            </p>
            <button
              type="button"
              onClick={() => setVisible(false)}
              style={{
                width: '100%',
                border: 0,
                borderRadius: 999,
                padding: '13px 18px',
                background: '#3b5bff',
                color: '#ffffff',
                fontSize: 16,
                fontWeight: 750,
                cursor: 'pointer',
              }}
            >
              Continue
            </button>
          </>
        ) : (
          <form onSubmit={submit}>
            <label
              htmlFor="focusgram-date-of-birth"
              style={{ display: 'block', marginBottom: 8, fontWeight: 750 }}
            >
              Date of birth
            </label>
            <input
              id="focusgram-date-of-birth"
              name="date_of_birth"
              type="date"
              required
              min={earliest}
              max={today}
              value={dateOfBirth}
              onChange={(event) => setDateOfBirth(event.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                border: '1px solid #cfc9e8',
                borderRadius: 16,
                padding: '13px 14px',
                background: '#ffffff',
                color: '#171233',
                fontSize: 16,
              }}
            />
            <p style={{ margin: '8px 0 0', color: '#6b6586', fontSize: 13, lineHeight: 1.45 }}>
              This can be added once and cannot be changed from this screen.
            </p>
            {error ? (
              <p
                role="alert"
                style={{
                  margin: '14px 0 0',
                  borderRadius: 14,
                  padding: '11px 13px',
                  background: '#fff1f2',
                  color: '#9f1239',
                  lineHeight: 1.45,
                }}
              >
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={!dateOfBirth || submitting}
              style={{
                width: '100%',
                marginTop: 20,
                border: 0,
                borderRadius: 999,
                padding: '13px 18px',
                background: !dateOfBirth || submitting ? '#a5b4fc' : '#3b5bff',
                color: '#ffffff',
                fontSize: 16,
                fontWeight: 750,
                cursor: !dateOfBirth || submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Saving…' : 'Save date of birth'}
            </button>
            <button
              type="button"
              onClick={dismiss}
              disabled={submitting}
              style={{
                width: '100%',
                marginTop: 10,
                border: 0,
                borderRadius: 999,
                padding: '11px 18px',
                background: 'transparent',
                color: '#554e73',
                fontSize: 15,
                fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              Later
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
