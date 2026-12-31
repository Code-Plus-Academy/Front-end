import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collageLayout, normalizeMediaItems, formatDuration, safeHttpUrl, domainOf, platformFromUrl, senderLabel } from '../src/lib/chatMediaLayout.js';

test('collage 1 full', () => { const l = collageLayout(1); assert.equal(l.cells.length, 1); assert.equal(l.overflow, 0); });
test('collage 2 side by side', () => { const l = collageLayout(2); assert.equal(l.cells.length, 2); assert.equal(l.columns, 2); assert.equal(l.rows, 1); });
test('collage 3 large + stacked', () => { const l = collageLayout(3); assert.equal(l.cells.length, 3); assert.match(l.cells[0].span, /1 \/ 1 \/ 3/); });
test('collage 4 grid no overlay', () => { const l = collageLayout(4); assert.equal(l.cells.length, 4); assert.equal(l.cells[3].overlay, null); });
test('collage 6 overflow +2', () => { const l = collageLayout(6); assert.equal(l.overflow, 2); assert.equal(l.cells[3].overlay, '+2'); });
test('normalize single + multi', () => {
  assert.equal(normalizeMediaItems({ url: 'a.jpg' }).length, 1);
  const m = normalizeMediaItems({ items: [{ url: 'a.jpg' }, { url: 'b.mp4', duration: 20 }] });
  assert.equal(m[1].type, 'video'); assert.equal(formatDuration(m[1].duration), '0:20');
});
test('safe url + platform', () => {
  assert.equal(safeHttpUrl('javascript:alert(1)'), null);
  assert.equal(domainOf('https://www.facebook.com/reel/1'), 'facebook.com');
  assert.equal(platformFromUrl('https://youtu.be/x'), 'YouTube');
});
test('sender label never phone', () => {
  assert.equal(senderLabel({ sender_name: '+91 99999 88888', sender_username: 'abc' }), '@abc');
  assert.equal(senderLabel({ sender_name: 'Atharva' }), 'Atharva');
});
