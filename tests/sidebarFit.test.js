import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const sidebar = readFileSync(new URL('../src/components/layout/SidebarRail.jsx', import.meta.url), 'utf8');

test('expanded sidebar fits small monitor / 120% zoom without clipped rows', () => {
  // Compact rows + short-screen shrink so MAIN, EXPLORE and PREFERENCES
  // are all visible instead of Material..Studio hiding in internal scroll.
  assert.match(sidebar, /height: 46px;/);
  assert.match(sidebar, /@media \(max-height: 780px\)/);
  assert.match(sidebar, /tp-yt-paper-item \{ height: 39px; \}/);
  assert.match(sidebar, /\.hub-sidebar-manage \{ display: none !important; \}/);
  assert.match(sidebar, /top: 72,/);
  assert.match(sidebar, /bottom: 12,/);
  for (const label of ['Home', 'Explore', 'Create', 'Material', 'Saved', 'Messages', 'Notifications', 'Career', 'Studio']) {
    assert.match(sidebar, new RegExp(`label: '${label}'`));
  }
});

test('preferences are one tile row, legal and toggle share the bottom bar', () => {
  assert.match(sidebar, /hub-sidebar-footer-row/);
  assert.match(sidebar, /hub-sidebar-bottom/);
  assert.match(sidebar, /label: 'Settings', icon: 'settings'/);
  assert.match(sidebar, /label: 'Help', icon: 'help'/);
  assert.match(sidebar, /label: 'Search', icon: 'search'/);
  assert.match(sidebar, /hub-sidebar-search/);
  assert.match(sidebar, /Privacy policy/);
  assert.match(sidebar, /Terms of Service/);
});

test('collapsed rail shows short labels and no scrollbar line', () => {
  // Row must contain tile (34) + gap (2) + short label (9) + padding (9).
  assert.match(sidebar, /\.hub-sidebar--collapsed:not\(\.hub-sidebar--hover-expanded\) tp-yt-paper-item \{\n          flex-direction: column;\n          justify-content: center;\n          align-items: center;\n          height: 56px;/);
  assert.match(sidebar, /yt-icon \{ width: 34px; height: 34px; padding: 8px; \}/);
  assert.match(sidebar, /hub-rail-short/);
  assert.match(sidebar, /scrollbar-width: none;/);
  assert.match(sidebar, /\.hub-sidebar-scroll::-webkit-scrollbar \{ display: none; \}/);
});
