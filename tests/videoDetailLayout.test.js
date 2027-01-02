import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const page = read('../src/views/VideoDetailPage.jsx');
const rec = read('../src/components/videos/RecommendedVideos.jsx');
const comments = read('../src/components/ui/CommentSheet.jsx');

test('desktop grid: 1280 max, 24 gutter, 32 padding, sticky side', () => {
  assert.match(page, /grid-template-columns:minmax\(0,2fr\) minmax\(320px,1fr\)/);
  assert.match(page, /gap:24px/);
  assert.match(page, /max-width:1280px/);
  assert.match(page, /padding:0 32px/);
  assert.match(page, /\.vd-side\{position:sticky;top:76px/);
});

test('single column at 1024, side static; 768 padding', () => {
  assert.match(page, /@media\(max-width:1024px\)\{\.vd-layout\{grid-template-columns:minmax\(0,1fr\)/);
  assert.match(page, /\.vd-side\{position:static;/);
  assert.match(page, /@media\(max-width:768px\)\{\.vd-layout\{padding:0 16px\}/);
});

test('main order: player, title, actions, creator, recommended grid', () => {
  const order = ['<VideoPlayer', '<h1', '<ActionBar', '<CPACreatorCard', 'variant="grid"'];
  const idx = order.map((s) => page.indexOf(s));
  assert.ok(idx.every((v) => v >= 0), JSON.stringify(idx));
  assert.deepEqual([...idx].sort((a, b) => a - b), idx);
});

test('action row is clap, share, save with aria labels', () => {
  const like = page.indexOf("key: 'like'");
  const share = page.indexOf("key: 'share'");
  const save = page.indexOf("key: 'save'");
  assert.ok(like < share && share < save);
  assert.doesNotMatch(page, /key: 'comment'/);
  assert.match(page, /ariaLabel: `Clap,/);
  assert.match(page, /aria-label=\{b\.ariaLabel\}/);
});

test('side column: description then capped inline comments, no Up Next rail', () => {
  const aside = page.slice(page.indexOf('className="vd-side"'));
  assert.ok(aside.indexOf('<DescriptionCard') < aside.indexOf('<CommentSheet'));
  assert.match(aside, /inline\s+capped/);
  assert.doesNotMatch(page, /RIGHT: Recommended sidebar/);
  assert.match(page, /aria-expanded=\{expanded\}/);
});

test('recommended grid 3 cols, 2 at 768; Quick Bites rail affordances', () => {
  assert.match(rec, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(rec, /@media\(max-width:768px\)\{\.vd-rec-grid\{grid-template-columns:repeat\(2/);
  assert.match(rec, /aria-label="Scroll Quick Bites left"/);
  assert.match(rec, /aria-label="Scroll Quick Bites right"/);
  assert.match(rec, /scrollSnapType/);
  assert.match(rec, /'Quick Bites'/);
  assert.match(rec, /horizontal=\{!isGrid\}/);
});

test('capped comments: own scroll list, composer stays in panel', () => {
  assert.match(comments, /capped = false/);
  assert.match(comments, /height: capped \? 'auto'/);
  assert.match(comments, /maxHeight: capped \? 'min\(640px/);
  assert.match(comments, /overflowY: capped \? 'auto'/);
  assert.match(comments, /aria-label="Sort comments"/);
});

test('open-ui polish: compact empty comments, tags collapse, DOM order, keyboard quick bites', () => {
  assert.match(page, /video\.tags\.slice\(0, 6\)/);
  assert.match(page, /WebkitLineClamp: expanded \? undefined : 2/);
  assert.match(page, /vd-action-btn:active/);
  assert.match(page, /prefers-reduced-motion:reduce/);
  assert.match(comments, /padding: capped \? '28px 24px'/);
  assert.ok(rec.indexOf("'Recommended'") < rec.indexOf("'Quick Bites'"), 'Recommended before Quick Bites in DOM');
  assert.match(rec, /Watch Quick Bite:/);
  assert.match(rec, /width: 44, height: 44/);
  assert.match(rec, /prefers-reduced-motion: reduce/);
});

test('render loop: tags expand without description, difficulty fallback, sticky side capped', () => {
  // Show more is outside the description-only block so >6 tags stay reachable
  const noDesc = page.indexOf('No description provided.');
  const showMore = page.indexOf('vd-show-more');
  assert.ok(noDesc >= 0 && showMore > noDesc, 'show-more after no-description branch');
  assert.match(page, /\(video\.description\?\.length \|\| 0\) > 90/);
  assert.match(page, /difficultyColor = DIFFICULTY_COLORS\[video\.difficulty\] \|\| t\.purple/);
  assert.doesNotMatch(page, /DIFFICULTY_COLORS\[video\.difficulty\]\}22/);
  // Sticky side taller than viewport must scroll internally on desktop,
  // and return to normal flow at <=1024 (no nested scroll on mobile)
  assert.match(page, /\.vd-side\{[^}]*max-height:calc\(100dvh - 92px\);overflow-y:auto/);
  assert.match(page, /\.vd-side\{position:static;max-height:none;overflow-y:visible\}/);
});

test('founder 2027-01-03: sidebar description collapsed to exactly 2 lines', () => {
  assert.match(page, /WebkitLineClamp: expanded \? undefined : 2,/);
  assert.doesNotMatch(page, /WebkitLineClamp: expanded \? undefined : 4/);
  // toggle reachable whenever 2-line clamp could hide text, tags still 6 collapsed
  assert.match(page, /video\.tags\.slice\(0, 6\)/);
  assert.match(page, /aria-expanded=\{expanded\}/);
});

test('same-bug fix: hard 2-line cap, tags hidden collapsed, reduced top space', () => {
  // maxHeight cap holds even where -webkit-line-clamp alone did not on live
  assert.match(page, /maxHeight: expanded \? 'none' : 'calc\(2 \* 1\.55em\)'/);
  assert.match(page, /lineClamp: expanded \? undefined : 2/);
  assert.match(page, /video\.description\.trim\(\)/);
  // tag wall only appears after Show more expands the sidebar
  assert.match(page, /video\.tags\?\.length > 0 && \(expanded \|\| !video\.description\)/);
  // reduced space from top: page padding, card margin, sticky offset
  assert.match(page, /paddingTop: isMobile \? 64 : 68/);
  assert.match(page, /\.vd-side\{position:sticky;top:76px;align-self:start;margin-top:0;/);
});
