import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (r) => readFileSync(new URL(r, import.meta.url), 'utf8');

test('network chat input floats with clear background', () => {
  const input = read('../src/components/direct/MessageInput.jsx');
  const social = read('../src/views/Social.jsx');
  // Floating mode: absolute over messages, transparent container, glass pill
  assert.match(input, /floating = false/);
  assert.match(input, /data-floating-input/);
  assert.match(input, /absolute left-0 right-0 z-30/);
  assert.match(input, /backgroundColor: 'transparent'/);
  assert.match(input, /rgba\(255, 255, 255, 0\.72\)/);
  // Non-floating (DM page) keeps sticky behaviour
  assert.match(input, /sticky bottom-0 z-20/);
  // Network thread opts in and clears the last message above the bar
  assert.match(social, /themeAccent="#6D28D9"\s*\n\s*floating/);
  assert.match(social, /padding: '6px 10px 86px 10px'/);
  // Gap-reduced redesign (reference screenshot): separate floating header
  // circles/pill + overlay full height so no white gap below the input
  assert.match(social, /data-chat-header="floating"/);
  assert.match(social, /data-chat-overlay="inset"/);
  assert.match(social, /bottom: 0,/);
  assert.match(social, /height: 'calc\(100dvh - 64px\)'/);
  // Retained inbox scroll must not shift the overlay (header hidden +
  // white gap under input): reset container scroll on chat open.
  assert.match(social, /networkMobileRef\.current\.scrollTop = 0/);
  assert.match(social, /window\.scrollTo\(0, 0\)/);
  assert.match(input, /max\(env\(safe-area-inset-bottom, 0px\), 6px\)/);
});
