/**
 * Safely records explicit non-cookie-banner form consent via Consiva's SDK.
 * Consiva sdk.js does NOT auto-detect form submissions — it requires calling
 * window.cmp.submitFormConsent(...) explicitly on submit (POST /api/v1/form-consent/record).
 *
 * Intentionally omits `fieldValues` so raw user PII is never transmitted to Consiva;
 * only field names (`fieldsDisclosed`) and consent metadata are sent.
 *
 * @param {object} details
 * @param {string} details.formType
 * @param {string} details.formLabel
 * @param {string} details.consentText
 * @param {boolean} [details.consentGiven=true]
 * @param {string[]} [details.fieldsDisclosed=[]]
 * @returns {Promise<object | null>}
 */
export async function recordConsivaFormConsent({
  formType,
  formLabel,
  consentText,
  consentGiven = true,
  fieldsDisclosed = [],
}) {
  if (typeof window === 'undefined') return null;

  const cmp = window.cmp || window.ConsentManager;
  if (!cmp || typeof cmp.submitFormConsent !== 'function') {
    return null;
  }

  try {
    return await cmp.submitFormConsent({
      formType,
      formLabel,
      consentText,
      consentGiven,
      fieldsDisclosed,
    });
  } catch (err) {
    console.warn('[Consiva] Form consent recording failed:', err);
    return null;
  }
}
