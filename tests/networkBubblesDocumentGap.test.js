import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const read = (p) => fs.readFileSync(path.join(__dirname, p), 'utf8');

test('network chat: short bubbles keep width, timestamp nowrap', () => {
  const s = read('../src/views/Social.jsx');
  assert.match(s, /minWidth: \(isSticker \|\| isGif \|\| isEmojiOnly\) \? 0 : '92px'/);
  assert.match(s, /whiteSpace: 'nowrap'/);
});

test('network chat: document card readable on light wallpaper', () => {
  const c = read('../src/components/direct/cards/DocumentMessageCard.jsx');
  assert.match(c, /data-document-card/);
  assert.match(c, /rgba\(255, 255, 255, 0\.96\)/);
  assert.match(c, /#0F172A/);
  assert.doesNotMatch(c, /rgba\(255, 255, 255, 0\.07\)/);
  assert.doesNotMatch(c, /#F1F5F9/);
});

test('network chat: no vh/dvh mismatch white gap below input', () => {
  const s = read('../src/views/Social.jsx');
  const r = read('../src/components/layout/RouteWrappers.jsx');
  assert.match(s, /height: '100%',\n\s+minHeight: 0,\n\s+paddingBottom: 0/);
  assert.doesNotMatch(s, /height: 'calc\(100dvh - 64px\)'/);
  assert.match(r, /minHeight: fullBleed \? '100lvh' : '100vh'/);
  assert.doesNotMatch(r, /height:'calc\(100dvh - var\(--fg-header-h/);
});
