// Shared contract for college / university / institute search.
//
// Client -> GET /api/notes/autosuggest/college
//   ?q=<text>&limit=<1..50>&offset=<n>&type=<all|university|college|institute>
//   &state=<canonical Indian state/UT name, omitted for all states>
//   (`institution_type` is accepted as an alias for `type` server-side, and the
//    client sends both so a parallel backend that expects either name works.)
// Response:
//   { colleges: [{id,name,slug,university,location,state,verified,logo_url,institution_type}],
//     total, limit, offset, has_more, next_offset, institution_type }
// `total`/`has_more` come from the server (exact count), never from the length
// of a page — a page length is capped and must not be treated as a total.

export const INSTITUTION_TYPES = ['all', 'university', 'college', 'institute'];
export const COLLEGE_PAGE_SIZE = 20;
export const COLLEGE_MAX_LIMIT = 50;

export function normalizeInstitutionType(value) {
  const t = String(value || '').trim().toLowerCase();
  return INSTITUTION_TYPES.includes(t) ? t : 'all';
}

// States/UTs present in the colleges directory (34), alphabetical for the
// filter dropdown. Dadra and Nagar Haveli and Daman and Diu and Lakshadweep
// have no listed institutions yet, so they are not offered as filters —
// normalizeState still recognises them (and common aliases) so a hand-typed
// ?state= value keeps working if rows appear before this list is updated.
export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

const STATE_ALIASES = {
  'dadra and nagar haveli and daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  lakshadweep: 'Lakshadweep',
  'nct of delhi': 'Delhi',
  'national capital territory of delhi': 'Delhi',
  'jammu & kashmir': 'Jammu and Kashmir',
  'j&k': 'Jammu and Kashmir',
  'andaman & nicobar islands': 'Andaman and Nicobar Islands',
  'andaman and nicobar': 'Andaman and Nicobar Islands',
  orissa: 'Odisha',
  uttaranchal: 'Uttarakhand',
  pondicherry: 'Puducherry',
  chhatisgarh: 'Chhattisgarh',
};

const STATE_BY_KEY = new Map([
  ...INDIAN_STATES.map((s) => [s.toLowerCase(), s]),
  ...Object.entries(STATE_ALIASES),
]);

/**
 * Canonical state/UT name for a user-supplied value, or '' for
 * empty/'all'/unrecognised input ('' means: no state filter). Matching is
 * case-insensitive and collapses repeated whitespace, so the value is safe
 * to pass to an exact `state=eq.` filter or the search RPC.
 */
export function normalizeState(value) {
  const key = String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
  if (!key || key === 'all') return '';
  return STATE_BY_KEY.get(key) || '';
}

function clampInt(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Parse q/limit/offset/type/state from a URLSearchParams (or plain object). */
export function parseCollegeSearchParams(params) {
  const get = (key) =>
    params && typeof params.get === 'function' ? params.get(key) : params?.[key];
  return {
    q: String(get('q') || get('query') || '').trim().slice(0, 100),
    limit: clampInt(get('limit'), COLLEGE_PAGE_SIZE, 1, COLLEGE_MAX_LIMIT),
    offset: clampInt(get('offset'), 0, 0, 100000),
    // `type` is the documented param; `institution_type` is the backend alias.
    institutionType: normalizeInstitutionType(get('type') || get('institution_type')),
    state: normalizeState(get('state')),
  };
}

export function buildCollegeSearchUrl({ q = '', limit = COLLEGE_PAGE_SIZE, offset = 0, institutionType = 'all', state = '' } = {}) {
  const type = normalizeInstitutionType(institutionType);
  const params = new URLSearchParams({
    q: String(q || '').trim(),
    limit: String(clampInt(limit, COLLEGE_PAGE_SIZE, 1, COLLEGE_MAX_LIMIT)),
    offset: String(clampInt(offset, 0, 0, 100000)),
    type,
    institution_type: type,
  });
  const normalizedState = normalizeState(state);
  if (normalizedState) params.set('state', normalizedState);
  return `/api/notes/autosuggest/college?${params.toString()}`;
}

/** Normalise any server payload shape into one predictable page object. */
export function normalizeCollegeSearchResponse(payload, requested = {}) {
  const rows = Array.isArray(payload?.colleges)
    ? payload.colleges
    : Array.isArray(payload?.results)
      ? payload.results
      : Array.isArray(payload)
        ? payload
        : [];
  const colleges = rows.filter((c) => c && c.id != null && c.name);
  const limit = clampInt(payload?.limit ?? requested.limit, COLLEGE_PAGE_SIZE, 1, COLLEGE_MAX_LIMIT);
  const offset = clampInt(payload?.offset ?? requested.offset, 0, 0, 100000);
  const totalRaw = payload?.total == null ? NaN : Number(payload.total);
  const total = Number.isFinite(totalRaw) && totalRaw >= 0 ? totalRaw : null;
  const hasMore =
    typeof payload?.has_more === 'boolean'
      ? payload.has_more
      : total != null
        ? offset + colleges.length < total
        : colleges.length === limit;
  return {
    colleges,
    total,
    limit,
    offset,
    hasMore,
    nextOffset: hasMore ? offset + colleges.length : null,
  };
}

/** Escape a user query for a PostgREST `ilike` pattern inside `or=(...)`. */
export function escapeIlikePattern(q) {
  // %, _ and \ are LIKE wildcards; , ( ) " delimit PostgREST or-filters.
  return String(q || '')
    .replace(/[\\%_]/g, '\\$&')
    .replace(/[,()"]/g, ' ')
    .trim();
}

/**
 * PostgREST filters for one search page. `institution_type` is only added
 * when a concrete type is requested, so "all" works before and after the
 * backend column migration. A recognised `state` adds an exact `state=eq.`
 * filter; the free-text `or` also matches state/district/slug so searching
 * "Pune", "Maharashtra" or a slug fragment finds the institution.
 * `includeGeoColumns: false` drops the state/district references for the
 * pre-migration retry, where those columns may not exist yet.
 */
export function buildCollegeRestFilters({ q = '', limit, offset, institutionType = 'all', state = '', includeGeoColumns = true } = {}) {
  const filters = {
    order: 'verified.desc,name.asc',
    limit: String(clampInt(limit, COLLEGE_PAGE_SIZE, 1, COLLEGE_MAX_LIMIT)),
    offset: String(clampInt(offset, 0, 0, 100000)),
  };
  const pattern = escapeIlikePattern(q);
  if (pattern) {
    const columns = includeGeoColumns
      ? ['name', 'university', 'location', 'state', 'district', 'slug']
      : ['name', 'university', 'location', 'slug'];
    filters.or = `(${columns.map((c) => `${c}.ilike.*${pattern}*`).join(',')})`;
  }
  const type = normalizeInstitutionType(institutionType);
  if (type !== 'all') filters.institution_type = `eq.${type}`;
  const normalizedState = includeGeoColumns ? normalizeState(state) : '';
  if (normalizedState) filters.state = `eq.${normalizedState}`;
  return filters;
}
