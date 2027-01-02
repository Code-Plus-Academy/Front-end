import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const feed = read('../src/views/Feed.jsx');
const explore = read('../src/views/Explore.jsx');
const sidebar = read('../src/components/layout/SidebarRail.jsx');
const tokens = read('../src/styles/tokens.css');

test('desktop sidebar synced to mobile groups', () => {
  for (const h of ['MAIN', 'EXPLORE', 'PREFERENCES']) assert.match(sidebar, new RegExp(h));
  assert.doesNotMatch(sidebar, /Manage (your )?profile/);
  assert.match(sidebar, /hub-sidebar-search/);
  assert.match(sidebar, /Privacy policy/);
  assert.match(sidebar, /Terms of Service/);
  assert.match(sidebar, /path: '\/career'/);
  assert.match(sidebar, /path: '\/creator\/dashboard'/);
  // app-only destinations never appear as dead desktop links
  assert.doesNotMatch(sidebar, /label: 'FOCUS Wallet'|label: 'Downloads'/);
  assert.match(sidebar, /--fg-sidebar-offset', collapsed && !hovering \? '92px' : '248px'/);
});

test('feed stories inside post column, no chip strip returns', () => {
  assert.match(feed, /feed-stories/);
  assert.doesNotMatch(feed, /feed-chip/);
  const shell = feed.indexOf('feed-shell');
  assert.ok(feed.indexOf('<StoryBar />') > shell, 'stories after shell start');
});

test('explore tabs: Material label, icons, 44px targets, sticky under header', () => {
  assert.match(explore, /CHIP_LABEL = \{ 'Notes': 'Material' \}/);
  assert.match(explore, /aria-label="Explore content types"/);
  assert.match(explore, /minHeight: 44/);
  assert.match(explore, /top: 'var\(--fg-header-h, 64px\)'/);
  assert.match(explore, /<SectionLabel>Material<\/SectionLabel>/);
  assert.match(explore, /<SectionLabel>Quick Bites<\/SectionLabel>/);
});

test('shared mobile-sync tokens exist in both themes', () => {
  assert.match(tokens, /--fg-brand-gradient: linear-gradient\(90deg, #FF3DA6, #8B3DFF, #22C3EE\)/);
  assert.match(tokens, /--fg-tile-bg: #EFE9FF/);
  assert.match(tokens, /--fg-radius-card: 20px/);
});
