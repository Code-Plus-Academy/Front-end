import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shortcutLabel, deriveTrendingTopics, deriveSuggestedTopics, formatPostCount } from '../src/lib/searchDiscovery.js';

test('shortcut label is OS aware and never garbled', () => {
  assert.equal(shortcutLabel('MacIntel'), '⌘K');
  assert.equal(shortcutLabel('Win32'), 'Ctrl+K');
  assert.equal(shortcutLabel(''), 'Ctrl+K');
});

test('trending topics derived from real post tags with honest counts', () => {
  const topics = deriveTrendingTopics([
    { tags: ['React', 'Next.js'] },
    { tags: ['react', '#System Design'] },
    { tags: ['React'], category: 'System Design' },
    { tags: ['undefined', null, ''] },
    null,
  ]);
  assert.deepEqual(topics[0], { rank: 1, title: 'React', postCount: 3 });
  assert.equal(topics[1].title, 'System Design');
  assert.equal(topics[1].postCount, 2);
  assert.ok(!topics.some((t) => /undefined/i.test(t.title)));
});

test('suggested topics prefer user interests, dedupe, no invented labels', () => {
  const suggested = deriveSuggestedTopics(
    { tech_interests: ['Tailwind CSS', 'Framer Motion'] },
    [{ title: 'tailwind css' }, { title: 'React' }],
  );
  assert.deepEqual(suggested.map((s) => s.title), ['Tailwind CSS', 'Framer Motion', 'React']);
  assert.deepEqual(deriveSuggestedTopics(null, []), []);
});

test('post count formatting hides unavailable stats', () => {
  assert.equal(formatPostCount(0), null);
  assert.equal(formatPostCount(undefined), null);
  assert.equal(formatPostCount(1), '1 post');
  assert.equal(formatPostCount(12), '12 posts');
});

import { mergeSuggestions, extractVideoSuggestions, formatDuration } from '../src/lib/searchDiscovery.js';

test('suggestions merge recent/results/tags/trending, dedupe, prefix first', () => {
  const out = mergeSuggestions({
    query: 'web',
    recent: ['webdev tutorial', 'react'],
    trending: [{ title: 'Web Design' }],
    sections: [{ type: 'videos', items: [
      { title: 'Webdev roadmap', tags: ['webdev', 'Webdev Tutorial'] },
      { title: 'Learn web basics' },
      { title: 'web' },
    ] }],
  });
  assert.deepEqual(out.map((s) => s.text), ['webdev tutorial', 'Webdev roadmap', 'webdev', 'Web Design', 'Learn web basics']);
  assert.equal(out[0].source, 'recent');
  assert.deepEqual(mergeSuggestions({ query: '' }), []);
});

test('video suggestions only shorts/videos with slug-or-id, real fields', () => {
  const vids = extractVideoSuggestions([
    { type: 'posts', items: [{ id: 'p1', title: 'web post' }] },
    { type: 'shorts', items: [{ id: 's1', title: 'Quick web tip', thumbnail_url: 'https://x/t.jpg', duration_seconds: 75, creator_username: 'asha' }] },
    { type: 'videos', items: [
      { slug: 'web-deep', title: 'Deep web', duration: '12:05' },
      { title: 'No segment' },
      { slug: 'undefined', title: 'Bad' },
    ] },
  ]);
  assert.equal(vids.length, 2);
  assert.equal(vids[0].kind, 'shorts');
  assert.equal(vids[0].duration, '1:15');
  assert.equal(vids[0].creator, 'asha');
  assert.equal(vids[1].duration, '12:05');
});

test('duration formatting', () => {
  assert.equal(formatDuration(0), null);
  assert.equal(formatDuration('abc'), null);
  assert.equal(formatDuration(3661), '1:01:01');
});
