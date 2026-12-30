import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const feed = readFileSync(new URL('../src/views/Feed.jsx', import.meta.url), 'utf8');

test('home feed has no explorer chip strip', () => {
  assert.doesNotMatch(feed, /feed-chip/);
  assert.doesNotMatch(feed, /aria-label="Feed categories"/);
  assert.doesNotMatch(feed, /chipRowRef/);
});

test('feed content and destinations remain', () => {
  assert.match(feed, /<StoryBar \/>/);
  assert.match(feed, /<PostCard/);
  assert.match(feed, /<MobileBottomNav \/>/);
  assert.match(feed, /title="Deep Bites" seeAllTo="\/videos"/);
});

test('feed motion respects reduced motion and focus is visible', () => {
  assert.match(feed, /prefers-reduced-motion: reduce/);
  assert.match(feed, /:focus-visible/);
});
