import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeGraphQLSearchSection,
  normalizeGraphQLSearchResults,
  mapSearchV2ItemToLegacy,
  mapSearchV2ResponseToLegacyResults,
} from '../src/api/searchV2Adapter.js';

test('normalizeGraphQLSearchSection supports posts, notes, projects, and people consistently', () => {
  const postsSec = normalizeGraphQLSearchSection({
    type: 'posts',
    total: 1,
    hasMore: false,
    items: [
      {
        id: 'p1',
        title: 'React Hooks Guide',
        slug: 'react-hooks-guide',
        description: 'Hooks breakdown',
        creatorUsername: 'cpa_admin',
        clapCount: 5,
        viewCount: 40,
      },
    ],
  });
  assert.equal(postsSec.type, 'posts');
  assert.equal(postsSec.items[0].creator_username, 'cpa_admin');
  assert.equal(postsSec.items[0].clap_count, 5);

  const notesSec = normalizeGraphQLSearchSection({
    type: 'notes',
    total: 1,
    hasMore: false,
    items: [
      {
        id: 'n1',
        title: 'Software Engineering Notes',
        subjectName: 'SE',
        upvoteCount: 3,
      },
    ],
  });
  assert.equal(notesSec.type, 'notes');
  assert.equal(notesSec.items[0].subject_name, 'SE');
  assert.equal(notesSec.items[0].upvote_count, 3);
});

test('mapSearchV2ResponseToLegacyResults groups Search v2 items cleanly for Web adapters', () => {
  const payload = {
    query: 'react',
    items: [
      {
        resultId: 'posts:p1',
        contentType: 'posts',
        id: 'p1',
        title: 'React Hooks Guide',
        snippet: 'Guide',
        targetUrl: '/posts/react-hooks-guide',
        thumbnailUrl: null,
        creator: { id: 'u1', username: 'cpa_admin', name: 'CPA Admin', avatarUrl: null, isVerified: true },
        createdAt: '2026-11-01T00:00:00.000Z',
        engagement: { views: 10, likes: 4, comments: 0, shares: 0, upvotes: 0, downloads: 0, stars: 0 },
        metadata: { slug: 'react-hooks-guide', tags: ['react'], postType: 'post' },
      },
      {
        resultId: 'notes:n1',
        contentType: 'notes',
        id: 'n1',
        title: 'React PDF Notes',
        snippet: 'Summary',
        targetUrl: '/notes/resource/react-pdf',
        thumbnailUrl: null,
        creator: { id: 'u1', username: 'cpa_admin', name: 'CPA Admin', avatarUrl: null, isVerified: true },
        createdAt: '2026-11-02T00:00:00.000Z',
        engagement: { views: 0, likes: 0, comments: 0, shares: 0, upvotes: 7, downloads: 12, stars: 0 },
        metadata: { slug: 'react-pdf', fileType: 'pdf', scope: 'global', subjectName: 'Frontend' },
      },
    ],
    creators: [
      {
        resultId: 'people:u1',
        contentType: 'people',
        id: 'u1',
        title: 'CPA Admin',
        snippet: 'Builder',
        targetUrl: '/u/cpa_admin',
        thumbnailUrl: null,
        creator: { id: 'u1', username: 'cpa_admin', name: 'CPA Admin', avatarUrl: null, isVerified: true },
        engagement: { views: 0, likes: 0, comments: 0, shares: 0, upvotes: 0, downloads: 0, stars: 0 },
        metadata: { accountType: 'professional', isPrivate: false, followersCount: 13 },
      },
    ],
    pageInfo: { hasMore: false },
  };

  const normalized = normalizeGraphQLSearchResults(mapSearchV2ResponseToLegacyResults(payload));
  assert.deepEqual(
    normalized.sections.map((s) => s.type),
    ['posts', 'notes', 'people']
  );
  assert.equal(normalized.sections[0].items[0].title, 'React Hooks Guide');
  assert.equal(normalized.sections[1].items[0].upvote_count, 7);
  assert.equal(normalized.sections[2].items[0].username, 'cpa_admin');

  const mappedPerson = mapSearchV2ItemToLegacy(payload.creators[0]);
  assert.equal(mappedPerson.username, 'cpa_admin');
  assert.equal(mappedPerson.followers_count, 13);
});
