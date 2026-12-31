// Send-button state machine for the share sheet.
// Behaviour adapted (not copied) from dilums/send-button-animation:
// press -> button morphs, paper plane flies along an arc leaving a trail,
// plane becomes a tick, "Sent!" is revealed. That repo has no licence
// file, so no code, paths or assets from it are used here.

export const SEND_STATES = ['idle', 'sending', 'success', 'error'];

const TRANSITIONS = {
  idle: { SEND: 'sending' },
  sending: { SUCCESS: 'success', FAILURE: 'error' },
  success: { RESET: 'idle' },
  error: { RETRY: 'sending', RESET: 'idle' },
};

export function nextSendState(state, event) {
  const table = TRANSITIONS[state];
  if (!table) return 'idle';
  return table[event] || state;
}

export function canSend(state) {
  return state === 'idle' || state === 'error';
}

export function isSendBusy(state) {
  return state === 'sending' || state === 'success';
}

export function sendButtonLabel(state, recipientName) {
  const who = recipientName ? ` to ${recipientName}` : '';
  switch (state) {
    case 'sending': return `Sending${who}…`;
    case 'success': return `Sent${who}`;
    case 'error': return `Failed${who}. Tap to retry`;
    default: return `Send${who}`;
  }
}

// How long the success animation stays visible before the sheet closes.
// Reduced-motion users get a short, static confirmation instead.
export function successHoldMs(prefersReducedMotion) {
  return prefersReducedMotion ? 350 : 1100;
}

export function errorHoldMs(prefersReducedMotion) {
  return prefersReducedMotion ? 900 : 1600;
}
