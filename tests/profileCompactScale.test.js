import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const profile = read('../src/views/PublicProfile.jsx');
const redesign = read('../src/components/profile/ProfileRedesign.jsx');

test('profile content and banner share compact 920px width, 4:1 banner kept', () => {
  assert.match(profile, /width: "min\(920px, calc\(100% - 32px\)\)"/);
  assert.match(profile, /aspectRatio: "4 \/ 1"/);
  assert.doesNotMatch(profile, /1080px/);
  assert.match(redesign, /\.fg-profile\{width:100%;max-width:920px/);
  assert.doesNotMatch(redesign, /max-width:1080px/);
});

test('desktop header scaled down: avatar, capped stats, name', () => {
  assert.match(redesign, /\.fg-avatar\{width:104px;height:104px;margin-top:-44px/);
  assert.match(redesign, /\.fg-stats\{[^}]*flex:0 1 480px;margin-left:auto/);
  assert.match(redesign, /clamp\(20px, 4vw, 22px\)/);
  assert.match(redesign, /fg-stat-num" style=\{\{ fontSize: 18/);
});

test('mobile scale unchanged and stats stretch again', () => {
  assert.match(redesign, /\.fg-avatar\{width:84px;height:84px;margin-top:-36px\}/);
  assert.match(redesign, /\.fg-stats\{gap:8px;flex:1;margin-left:0\}/);
  assert.match(redesign, /calc\(124px \+ env\(safe-area-inset-bottom\)\)/);
});
