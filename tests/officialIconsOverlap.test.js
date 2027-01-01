import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const icons = read('../src/components/icons/OfficialIcons.jsx');
const explore = read('../src/views/Explore.jsx');
const videoCard = read('../src/components/videos/VideoCard.jsx');
const postCard = read('../src/components/posts/PostCard.jsx');
const sidebar = read('../src/components/layout/SidebarRail.jsx');
const feed = read('../src/views/Feed.jsx');

test('official founder icons embedded and used on explore tabs/sections', () => {
  for (const k of ['deep', 'quick', 'material', 'articles']) assert.match(icons, new RegExp(k + ": 'data:image/webp;base64,"));
  assert.match(explore, /CHIP_ICON = \{ 'Deep Bites': 'deep', 'Quick Bites': 'quick', 'Notes': 'material', 'Articles': 'articles' \}/);
  assert.match(explore, /<OfficialTypeIcon type=\{CHIP_ICON\[chip\]\}/);
  assert.match(explore, /SECTION_ICON/);
});

test('no emoji action icons remain on explore/video/post cards', () => {
  for (const src of [explore, videoCard, postCard]) assert.doesNotMatch(src, /👏|💬|🔖/);
  assert.match(videoCard, /<CommentIcon/); assert.match(videoCard, /<ShareIcon/); assert.match(videoCard, /<SaveIcon/);
  assert.match(postCard, /<CommentIcon/); assert.match(postCard, /<ShareIcon/); assert.match(postCard, /<SaveIcon/);
});

test('overlap fixes: sidebar pushes content, card header shrinks, rail clears dock', () => {
  assert.match(sidebar, /collapsed \? '92px' : '248px'/); // hover overlay, no content shift
  assert.match(videoCard, /group\/creator flex-1 min-w-0/);
  assert.match(videoCard, /flex-nowrap gap-x-4/);
  assert.match(feed, /paddingBottom: 76/);
});
