import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nextSendState, canSend, isSendBusy, sendButtonLabel, successHoldMs, errorHoldMs,
} from '../src/lib/sendButtonState.js';

test('idle -> sending -> success -> idle', () => {
  assert.equal(nextSendState('idle', 'SEND'), 'sending');
  assert.equal(nextSendState('sending', 'SUCCESS'), 'success');
  assert.equal(nextSendState('success', 'RESET'), 'idle');
});

test('failure -> error -> retry -> sending', () => {
  assert.equal(nextSendState('sending', 'FAILURE'), 'error');
  assert.equal(nextSendState('error', 'RETRY'), 'sending');
  assert.equal(nextSendState('error', 'RESET'), 'idle');
});

test('double-send prevention: cannot send while sending or success', () => {
  assert.equal(canSend('idle'), true);
  assert.equal(canSend('error'), true);
  assert.equal(canSend('sending'), false);
  assert.equal(canSend('success'), false);
  assert.equal(nextSendState('sending', 'SEND'), 'sending');
  assert.equal(nextSendState('success', 'SEND'), 'success');
});

test('busy states', () => {
  assert.equal(isSendBusy('sending'), true);
  assert.equal(isSendBusy('success'), true);
  assert.equal(isSendBusy('idle'), false);
  assert.equal(isSendBusy('error'), false);
});

test('labels name the recipient', () => {
  assert.equal(sendButtonLabel('idle', 'Ajay'), 'Send to Ajay');
  assert.equal(sendButtonLabel('sending', 'Ajay'), 'Sending to Ajay…');
  assert.equal(sendButtonLabel('success', 'Ajay'), 'Sent to Ajay');
  assert.match(sendButtonLabel('error', 'Ajay'), /retry/);
  assert.equal(sendButtonLabel('idle', ''), 'Send');
});

test('reduced motion holds are shorter', () => {
  assert.ok(successHoldMs(true) < successHoldMs(false));
  assert.ok(errorHoldMs(true) < errorHoldMs(false));
});

test('unknown state/event is safe', () => {
  assert.equal(nextSendState('nope', 'SEND'), 'idle');
  assert.equal(nextSendState('idle', 'NOPE'), 'idle');
});
