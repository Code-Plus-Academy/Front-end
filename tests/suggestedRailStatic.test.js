import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const feed = read('../src/views/Feed.jsx');
const indexCss = read('../src/index.css');
const globalStyles = read('../src/components/shared/GlobalStyles.jsx');

test('suggested rail is sticky/static in feed, posts scroll past it', () => {
  assert.match(feed, /<aside className="feed-sidebar-desktop" aria-label="Suggested for you" style=\{\{ position: 'sticky'/);
  assert.match(feed, /alignSelf: 'start'/);
  assert.match(feed, /top: 'calc\(var\(--fg-header-h, 64px\) \+ 20px\)'/);
  // grid column must not stretch the rail to posts height
  assert.match(feed, /\.feed-shell \{[^}]*align-items: start;/);
  // rail hidden on narrow screens, in-feed rail takes over
  assert.match(feed, /@media \(max-width: 980px\) \{[\s\S]*?\.feed-sidebar-desktop \{ display: none !important; \}/);
});

test('html/body overflow-x clip so sticky is not broken by a scroll container', () => {
  // overflow-x: hidden on html/body breaks position:sticky; clip does not.
  assert.equal((indexCss.match(/overflow-x: clip;/g) || []).length, 2);
  assert.match(globalStyles, /html, body \{[^}]*overflow-x: hidden; overflow-x: clip; \}/);
});
