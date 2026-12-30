import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const feed = read('../src/views/Feed.jsx');
const postCard = read('../src/components/posts/PostCard.jsx');
const postCss = read('../src/views/feed-postcard.css');
const navbar = read('../src/components/layout/Navbar.jsx');
const sidebar = read('../src/components/layout/SidebarRail.jsx');
const bottomNav = read('../src/components/layout/MobileBottomNav.jsx');
const wrappers = read('../src/components/layout/RouteWrappers.jsx');
const responsive = read('../src/styles/responsive.css');

test('home feed has no explorer chip strip', () => {
  assert.doesNotMatch(feed, /feed-chip/);
  assert.doesNotMatch(feed, /aria-label="Feed categories"/);
  assert.doesNotMatch(feed, /chipRowRef/);
});

test('feed content and destinations remain', () => {
  assert.match(feed, /<StoryBar \/>/);
  assert.match(feed, /<PostCard/);
  assert.match(feed, /title="Deep Bites" seeAllTo="\/videos"/);
});

test('exactly one MobileBottomNav mount on /feed (RouteWrappers, not Feed)', () => {
  assert.doesNotMatch(feed, /<MobileBottomNav/);
  assert.match(wrappers, /<MobileBottomNav \/>/);
});

test('feed scroll: proximity snap, overscroll containment, reduced motion', () => {
  assert.doesNotMatch(feed, /x mandatory/);
  assert.match(feed, /overscrollBehaviorX: 'contain'/);
  assert.match(feed, /scroll-snap-type: none !important/);
  assert.match(feed, /prefers-reduced-motion: reduce/);
  assert.match(feed, /:focus-visible/);
  assert.match(feed, /aria-busy/);
  assert.doesNotMatch(feed, /addEventListener\('(wheel|touchmove)'/);
});

test('sentinel re-arms after load-more finishes (no stall)', () => {
  assert.match(feed, /\[filters, hasMore, fetchPosts, isLoadingMore, loadMoreError\]/);
});

test('post card: video scope preserved, counts beside icons, slug share', () => {
  assert.match(postCard, /fg-post-card--has-video/);
  assert.match(postCard, /fg-post-card--nonvideo/);
  assert.match(postCard, /hasAnyVideo \? 45 : 24/);
  assert.match(postCard, /fg-post-count/);
  assert.doesNotMatch(postCard, /origin\}\/posts\/\$\{post\.id\}/);
  assert.match(postCard, /origin\}\/posts\/\$\{postSlug\}/);
  assert.doesNotMatch(postCard, /sm:inline/);
  assert.match(postCard, /aria-pressed=\{clapped\}/);
  assert.match(postCard, /useReducedMotion/);
  // every visual rule in the feed sheet is scoped away from video cards
  assert.doesNotMatch(postCss, /\.fg-post-card--has-video\s*[,{]/);
  assert.match(postCss, /\.fg-post-card--nonvideo/);
});

test('navigation: aria-current, real logo link, hidden drawer not focusable', () => {
  assert.match(navbar, /aria-label="Primary"/);
  assert.match(navbar, /aria-controls="fg-mobile-drawer"/);
  assert.match(navbar, /id="fg-mobile-drawer"/);
  assert.match(navbar, /visibility: mobileNavOpen \? 'visible' : 'hidden'/);
  assert.doesNotMatch(navbar, /role="link"/);
  assert.match(navbar, /aria-current=\{location\.pathname\.startsWith\('\/creator'\)/);
  assert.match(bottomNav, /aria-label="Create post"/);
  assert.match(bottomNav, /aria-label="Primary"/);
  assert.match(bottomNav, /visibility: chromeVisible \? 'visible' : 'hidden'/);
});

test('sidebar: single tab stop per item, offset variable consumed', () => {
  assert.doesNotMatch(sidebar, /tabIndex=\{0\}/);
  assert.doesNotMatch(sidebar, /id="items"/);
  assert.doesNotMatch(sidebar, /id="endpoint"/);
  assert.match(wrappers, /var\(--fg-sidebar-offset, 232px\)/);
  assert.doesNotMatch(responsive, /margin-left: 92px !important/);
});
