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

import { relevanceScore } from '../src/lib/searchDiscovery.js';

test('strict relevance: webdev never shows css/html filler', () => {
  const out = mergeSuggestions({
    query: 'webdev',
    recent: ['css tricks', 'webdev tutorial for beginners'],
    trending: [{ title: 'css' }, { title: 'html' }, { title: 'Web Development' }],
    sections: [{ type: 'videos', items: [
      { title: 'CSS animations masterclass', tags: ['css'] },
      { title: 'Webdev roadmap 2027', tags: ['webdev'] },
      { title: 'HTML full course' },
    ] }],
  });
  const texts = out.map((s) => s.text.toLowerCase());
  assert.ok(texts.length > 0);
  assert.ok(!texts.some((t) => t.includes('css') || t.includes('html')));
  assert.ok(texts.some((t) => t.includes('webdev')));
  assert.ok(texts.some((t) => t.includes('web development')));
});

test('strict relevance: short query hi does not substring-match this/machine', () => {
  assert.equal(relevanceScore('hi', 'This machine learning video'), 0);
  assert.ok(relevanceScore('hi', 'Hindi tutorial') > 0);
  const out = mergeSuggestions({
    query: 'hi',
    sections: [{ type: 'videos', items: [{ title: 'This is machine learning' }, { title: 'Hindi webdev' }] }],
  });
  assert.deepEqual(out.map((s) => s.text), ['Hindi webdev']);
});

test('strict relevance: multi-token AND + prefix + fuzzy typo', () => {
  assert.ok(relevanceScore('web dev', 'Webdev roadmap') > 0);
  assert.ok(relevanceScore('webdev', 'Web Development full course') > 0);
  assert.equal(relevanceScore('web dev', 'Web design basics'), 0);
  assert.ok(relevanceScore('javscript', 'JavaScript basics') > 0);
  assert.equal(relevanceScore('react', 'Angular tutorial'), 0);
});

test('video suggestions filter irrelevant API filler, rank title first', () => {
  const vids = extractVideoSuggestions([
    { type: 'videos', items: [
      { slug: 'css-anim', title: 'CSS animations', tags: ['css'] },
      { slug: 'html-course', title: 'HTML full course' },
      { slug: 'tagged', title: 'Build projects', tags: ['webdev'] },
      { slug: 'webdev-road', title: 'Webdev roadmap' },
      { slug: 'creator', title: 'Random vlog', creator_username: 'webdev' },
    ] },
    { type: 'shorts', items: [{ slug: 'css-tip', title: 'CSS tip' }] },
  ], 5, 'webdev');
  assert.deepEqual(vids.map((v) => v.title), ['Webdev roadmap', 'Build projects', 'Random vlog']);
  // No relevant videos = empty, never filler.
  assert.deepEqual(extractVideoSuggestions([
    { type: 'videos', items: [{ slug: 'css', title: 'CSS only' }] },
  ], 5, 'webdev'), []);
});

import { normalizeSuggestionsResponse } from '../src/lib/searchDiscovery.js';

test('backend suggestions endpoint: defensive shapes + relevance guard', () => {
  const out = normalizeSuggestionsResponse({
    suggestions: [{ text: 'webdev tutorial' }, { text: 'css tricks' }, 'webdev roadmap'],
    videos: [
      { slug: 'css-anim', title: 'CSS animations', type: 'deep_bites' },
      { slug: 'webdev-road', title: 'Webdev roadmap', type: 'deep_bites', thumbnail_url: 'https://x/t.jpg' },
      { slug: 'webdev-tip', title: 'Webdev tip', type: 'quick_bites' },
    ],
  }, 'webdev');
  assert.deepEqual(out.suggestions.map((s) => s.text), ['webdev roadmap', 'webdev tutorial']);
  assert.deepEqual(out.videos.map((v) => v.title), ['Webdev roadmap', 'Webdev tip']);
  assert.equal(out.videos[1].kind, 'shorts');
  // Alternate shapes + garbage never crash, never filler.
  assert.deepEqual(normalizeSuggestionsResponse(null, 'webdev'), { suggestions: [], videos: [] });
  assert.deepEqual(normalizeSuggestionsResponse({ data: { suggestions: ['react'] } }, 'webdev').suggestions, []);
  assert.equal(normalizeSuggestionsResponse(['webdev basics'], 'webdev').suggestions.length, 1);
});

test('backend v2 contract shape: suggestions/videos/people/topics/source', () => {
  const out = normalizeSuggestionsResponse({
    suggestions: [{ text: 'webdev tutorial', type: 'query' }, { text: 'css tricks', type: 'query' }],
    videos: [{ id: '1', slug: 'webdev-road', title: 'Webdev roadmap', thumbnail: 'https://x/t.jpg', duration: 754, creator: 'asha', targetUrl: '/videos/webdev-road' }],
    people: [{ name: 'Webdev Asha', username: 'asha' }, { name: 'CSS Guru', username: 'cssguru' }],
    topics: [{ title: 'webdev projects' }, { title: 'css' }],
    source: 'opensearch',
  }, 'webdev');
  const texts = out.suggestions.map((s) => s.text);
  assert.ok(texts.includes('webdev projects'));
  assert.ok(!texts.some((t) => /css/i.test(t)));
  assert.equal(out.videos.length, 1);
  assert.equal(out.videos[0].duration, '12:34');
  assert.equal(out.videos[0].creator, 'asha');
  // Silent unavailable shape
  assert.deepEqual(
    normalizeSuggestionsResponse({ suggestions: [], videos: [], people: [], topics: [], source: 'unavailable' }, 'webdev'),
    { suggestions: [], videos: [] },
  );
});
