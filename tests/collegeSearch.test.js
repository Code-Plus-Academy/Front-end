import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCollegeSearchParams,
  buildCollegeSearchUrl,
  normalizeCollegeSearchResponse,
  buildCollegeRestFilters,
  escapeIlikePattern,
} from '../src/lib/collegeSearch.js';
import { parseContentRangeTotal, resolveStatCount } from '../src/lib/notesStats.js';

test('stats: exact total is read from Content-Range, not page length', () => {
  assert.equal(parseContentRangeTotal('0-0/1307'), 1307);
  assert.equal(parseContentRangeTotal('*/1307'), 1307);
  assert.equal(parseContentRangeTotal('0-999/*'), null);
  assert.equal(parseContentRangeTotal(null), null);
  assert.equal(parseContentRangeTotal('garbage'), null);
});

test('stats: exact count wins over a 1000-capped fallback', () => {
  assert.equal(resolveStatCount(1307, 1000), 1307);
  assert.equal(resolveStatCount(null, 42), 42);
  assert.equal(resolveStatCount(undefined, undefined), 0);
});

test('params: defaults, clamping and type aliases', () => {
  assert.deepEqual(parseCollegeSearchParams(new URLSearchParams('')), {
    q: '', limit: 20, offset: 0, institutionType: 'all',
  });
  assert.deepEqual(
    parseCollegeSearchParams(new URLSearchParams('q=pune&limit=500&offset=-3&type=University')),
    { q: 'pune', limit: 50, offset: 0, institutionType: 'university' },
  );
  assert.equal(
    parseCollegeSearchParams(new URLSearchParams('institution_type=institute')).institutionType,
    'institute',
  );
  assert.equal(
    parseCollegeSearchParams(new URLSearchParams('type=bogus')).institutionType,
    'all',
  );
});

test('client URL carries q/limit/offset/type (+ institution_type alias)', () => {
  const url = buildCollegeSearchUrl({ q: 'pune uni', limit: 20, offset: 40, institutionType: 'college' });
  const params = new URLSearchParams(url.split('?')[1]);
  assert.equal(params.get('q'), 'pune uni');
  assert.equal(params.get('limit'), '20');
  assert.equal(params.get('offset'), '40');
  assert.equal(params.get('type'), 'college');
  assert.equal(params.get('institution_type'), 'college');
});

test('response: pagination derives from server total/has_more', () => {
  const page = normalizeCollegeSearchResponse(
    { colleges: [{ id: 1, name: 'A' }], total: 1307, limit: 20, offset: 0 },
    {},
  );
  assert.equal(page.total, 1307);
  assert.equal(page.hasMore, true);
  assert.equal(page.nextOffset, 1);

  const last = normalizeCollegeSearchResponse(
    { results: [{ id: 2, name: 'B' }], total: 21, limit: 20, offset: 20 },
    {},
  );
  assert.equal(last.hasMore, false);
  assert.equal(last.nextOffset, null);

  const noTotal = normalizeCollegeSearchResponse({ colleges: [] }, { limit: 20, offset: 0 });
  assert.equal(noTotal.hasMore, false);
});

test('REST filters: search, type filter only when concrete, escaping', () => {
  const all = buildCollegeRestFilters({ q: 'pune', limit: 20, offset: 0, institutionType: 'all' });
  assert.equal(all.institution_type, undefined);
  assert.match(all.or, /name\.ilike\.\*pune\*/);

  const uni = buildCollegeRestFilters({ q: '', limit: 20, offset: 20, institutionType: 'university' });
  assert.equal(uni.institution_type, 'eq.university');
  assert.equal(uni.or, undefined);
  assert.equal(uni.offset, '20');

  assert.equal(escapeIlikePattern('a%b_c,d(e)'), 'a\\%b\\_c d e');
});
