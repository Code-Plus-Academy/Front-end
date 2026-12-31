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
