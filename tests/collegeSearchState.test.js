import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  INDIAN_STATES,
  buildCollegeRestFilters,
  buildCollegeSearchUrl,
  normalizeState,
  parseCollegeSearchParams,
} from '../src/lib/collegeSearch.js';

test('INDIAN_STATES: 34 states/UTs present in the directory, unique, alphabetical', () => {
  assert.equal(INDIAN_STATES.length, 34);
  assert.equal(new Set(INDIAN_STATES).size, 34);
  assert.deepEqual(INDIAN_STATES, [...INDIAN_STATES].sort());
  for (const s of ['Maharashtra', 'Delhi', 'Karnataka', 'Tamil Nadu', 'Uttar Pradesh', 'West Bengal']) {
    assert.ok(INDIAN_STATES.includes(s), s);
  }
});

test('normalizeState: canonicalises case/whitespace/aliases, rejects junk', () => {
  assert.equal(normalizeState('Maharashtra'), 'Maharashtra');
  assert.equal(normalizeState('  maharashtra '), 'Maharashtra');
  assert.equal(normalizeState('TAMIL   NADU'), 'Tamil Nadu');
  assert.equal(normalizeState('NCT of Delhi'), 'Delhi');
  assert.equal(normalizeState('Jammu & Kashmir'), 'Jammu and Kashmir');
  assert.equal(normalizeState('Orissa'), 'Odisha');
  assert.equal(normalizeState(''), '');
  assert.equal(normalizeState('all'), '');
  assert.equal(normalizeState('Narnia'), '');
  assert.equal(normalizeState(undefined), '');
  assert.equal(normalizeState(null), '');
  // Not offered in the dropdown yet, but a hand-typed value still resolves.
  assert.equal(normalizeState('Lakshadweep'), 'Lakshadweep');
});

test('parse/build params carry state, omitted when unset or invalid', () => {
  const parsed = parseCollegeSearchParams(new URLSearchParams('q=pune&type=college&state=maharashtra'));
  assert.equal(parsed.state, 'Maharashtra');
  assert.equal(parseCollegeSearchParams({ state: 'bogus' }).state, '');
  assert.equal(parseCollegeSearchParams({}).state, '');

  const url = buildCollegeSearchUrl({ q: 'pune', institutionType: 'college', state: 'maharashtra' });
  const params = new URLSearchParams(url.split('?')[1]);
  assert.equal(params.get('state'), 'Maharashtra');
  assert.equal(params.get('type'), 'college');

  const noState = buildCollegeSearchUrl({ q: 'pune' });
  assert.equal(new URLSearchParams(noState.split('?')[1]).has('state'), false);
  const badState = buildCollegeSearchUrl({ q: 'pune', state: 'bogus' });
  assert.equal(new URLSearchParams(badState.split('?')[1]).has('state'), false);
});

test('buildCollegeRestFilters: state eq filter + geo/slug in search or', () => {
  const filters = buildCollegeRestFilters({ q: 'Pune', limit: 24, offset: 0, institutionType: 'college', state: 'maharashtra' });
  assert.equal(filters.state, 'eq.Maharashtra');
  assert.equal(filters.institution_type, 'eq.college');
  for (const col of ['name', 'university', 'location', 'state', 'district', 'slug']) {
    assert.ok(filters.or.includes(`${col}.ilike.*Pune*`), col);
  }

  const noState = buildCollegeRestFilters({ q: 'Pune' });
  assert.equal('state' in noState, false);
  const badState = buildCollegeRestFilters({ state: 'bogus' });
  assert.equal('state' in badState, false);
  assert.equal('or' in badState, false);

  // Pre-migration retry: no state/district references at all.
  const legacy = buildCollegeRestFilters({ q: 'Pune', state: 'Maharashtra', includeGeoColumns: false });
  assert.equal('state' in legacy, false);
  assert.ok(!legacy.or.includes('state.ilike'));
  assert.ok(!legacy.or.includes('district.ilike'));
  assert.ok(legacy.or.includes('slug.ilike.*Pune*'));
});

test('searchCollegesPage: RPC search_colleges_page first, REST fallback', () => {
  const src = readFileSync(new URL('../src/lib/supabaseContent.js', import.meta.url), 'utf8');
  assert.match(src, /rpc\('search_colleges_page', \{\s*p_q:/);
  assert.match(src, /p_type: type/);
  assert.match(src, /p_state: normalizedState \|\| null/);
  assert.match(src, /p_limit: pageLimit/);
  assert.match(src, /p_offset: pageOffset/);
  assert.match(src, /normalizeState\(state\)/);
  // RPC attempt precedes the REST run() definition/fallback.
  assert.ok(src.indexOf("rpc('search_colleges_page'") < src.indexOf('const run = async'));
  assert.match(src, /falling back to REST/);
  assert.match(src, /state_applied/);
});

test('directory page: state dropdown, preserved in chips/pagination, count text', () => {
  const page = readFileSync(new URL('../app/notes/colleges/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /<select name="state" defaultValue=\{state\}/);
  assert.match(page, /<option value="">All states<\/option>/);
  assert.match(page, /INDIAN_STATES\.map/);
  assert.match(page, /normalizeState\(sp\.state\)/);
  assert.match(page, /searchCollegesPage\(\{ q, limit: PAGE_SIZE, offset, institutionType: type, state \}\)/);
  assert.match(page, /pageHref\(\{ q, type: value, state, page: 1 \}\)/);
  assert.match(page, /pageHref\(\{ q, type, state, page: page - 1 \}\)/);
  assert.match(page, /pageHref\(\{ q, type, state, page: p \}\)/);
  assert.match(page, /pageHref\(\{ q, type, state, page: page \+ 1 \}\)/);
  assert.match(page, /if \(state\) params\.set\('state', state\)/);
  assert.match(page, /in \$\{state\}/);
});
