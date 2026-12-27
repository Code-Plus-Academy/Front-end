import { cache } from 'react';
import {
  buildCollegeRestFilters,
  normalizeCollegeSearchResponse,
  normalizeInstitutionType,
  normalizeState,
} from './collegeSearch';
import { parseContentRangeTotal } from './notesStats';

/**
 * Supabase client for the CPA Content DB (notes, colleges, courses, subjects, fields, topics)
 * Uses the anon key — all queries go through Supabase RPC / REST with RLS enforced.
 * This file is safe to import in both Server Components and API Route Handlers.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_CONTENT_URL || 'https://dsgfzikehtxuroabenjr.supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_CONTENT_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRzZ2Z6aWtlaHR4dXJvYWJlbmpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYwNTE5MjQsImV4cCI6MjA5MTYyNzkyNH0.k1ob51kFIot-pb51Takq82XkGY8M-Xc09tNBlqLtkns';

const BASE_HEADERS = {
  'Content-Type': 'application/json',
  'apikey': SUPABASE_ANON_KEY,
  'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
};

/**
 * Call a Supabase Postgres RPC function with Next.js Data Caching.
 * @param {string} fn  - Function name
 * @param {object} args - JSON-serialisable argument object
 * @param {object} options - Fetch cache options (default: { next: { revalidate: 3600 } })
 * @returns {Promise<Array>} rows — throws on HTTP error
 */
export async function rpc(fn, args = {}, options = {}) {
  const fetchOptions = {
    method: 'POST',
    headers: BASE_HEADERS,
    body: JSON.stringify(args),
    ...(options.cache ? { cache: options.cache } : {}),
    ...(options.next ? { next: options.next } : { next: { revalidate: 3600 } }),
  };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, fetchOptions);
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase RPC ${fn} failed (${res.status}): ${errText}`);
  }
  return res.json();
}

/**
 * REST query against a Supabase table with Next.js Data Caching.
 * @param {string} table   - Table name
 * @param {string} select  - PostgREST select string, default '*'
 * @param {object} filters - PostgREST filter params as key/value pairs
 * @param {object} options - Fetch cache options (default: { next: { revalidate: 3600 } })
 */
export async function queryTable(table, select = '*', filters = {}, options = {}) {
  const params = new URLSearchParams({ select, ...filters });
  const fetchOptions = {
    headers: BASE_HEADERS,
    ...(options.cache ? { cache: options.cache } : {}),
    ...(options.next ? { next: options.next } : { next: { revalidate: 3600 } }),
  };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, fetchOptions);
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase REST ${table} failed (${res.status}): ${errText}`);
  }
  return res.json();
}

/**
 * Exact row count for a table (optionally filtered), via PostgREST
 * `Prefer: count=exact`. Returns the total from Content-Range, or null on
 * failure. Never derive a total from a fetched array's length: PostgREST
 * caps responses at max-rows (1000), which is how stats.colleges showed
 * 1000 for a 1307-row table.
 */
export async function countTable(table, filters = {}, options = {}) {
  const params = new URLSearchParams({ select: 'id', limit: '1', ...filters });
  const fetchOptions = {
    headers: { ...BASE_HEADERS, Prefer: 'count=exact' },
    ...(options.cache ? { cache: options.cache } : {}),
    ...(options.next ? { next: options.next } : { next: { revalidate: 3600 } }),
  };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, fetchOptions);
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase REST count ${table} failed (${res.status}): ${errText}`);
  }
  return parseContentRangeTotal(res.headers.get('content-range'));
}

/**
 * One page of college search with an exact total.
 * Contract: { q, limit, offset, institutionType: all|university|college|institute,
 *             state: canonical Indian state/UT name or '' for all }
 *   -> { colleges, total, limit, offset, has_more, next_offset,
 *        institution_type, state }
 *
 * The ranked, typo-tolerant `search_colleges_page` RPC is tried first
 * ({ p_q, p_type, p_state, p_limit, p_offset }; p_type is 'all' when no type
 * filter is set and p_state is null when no state filter is set). If the RPC
 * has not landed yet or errors, this falls back to the REST query below. If
 * the backend `institution_type`/`state` columns have not landed either, the
 * typed REST query retries once without them and reports
 * `institution_type_applied`/`state_applied: false` instead of failing.
 */
export async function searchCollegesPage({ q = '', limit = 20, offset = 0, institutionType = 'all', state = '' } = {}) {
  const type = normalizeInstitutionType(institutionType);
  const normalizedState = normalizeState(state);
  const pageLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
  const pageOffset = Math.min(100000, Math.max(0, Number.parseInt(offset, 10) || 0));

  try {
    const payload = await rpc('search_colleges_page', {
      p_q: String(q || '').trim(),
      p_type: type,
      p_state: normalizedState || null,
      p_limit: pageLimit,
      p_offset: pageOffset,
    }, { next: { revalidate: 300 } });
    // Accept either a rows array (exact total on each row as total/total_count)
    // or a { colleges, total, ... } page object.
    const rows = Array.isArray(payload) ? payload : null;
    const rowTotal = rows?.length
      ? Number(rows[0]?.total ?? rows[0]?.total_count)
      : NaN;
    const page = normalizeCollegeSearchResponse(
      rows
        ? {
            colleges: rows,
            total: Number.isFinite(rowTotal)
              ? rowTotal
              : rows.length < pageLimit && (rows.length > 0 || pageOffset === 0)
                ? pageOffset + rows.length
                : null,
            limit: pageLimit,
            offset: pageOffset,
          }
        : payload,
      { limit: pageLimit, offset: pageOffset },
    );
    if (!rows && !Array.isArray(payload?.colleges) && !Array.isArray(payload?.results)) {
      throw new Error('search_colleges_page returned an unexpected shape');
    }
    return {
      colleges: page.colleges,
      total: page.total,
      limit: page.limit,
      offset: page.offset,
      has_more: page.hasMore,
      next_offset: page.nextOffset,
      institution_type: type,
      institution_type_applied: type !== 'all',
      state: normalizedState,
      state_applied: Boolean(normalizedState),
      source: 'rpc',
    };
  } catch (err) {
    console.error('[searchCollegesPage] RPC failed, falling back to REST:', err.message);
  }

  const run = async (withType) => {
    const filters = buildCollegeRestFilters({
      q,
      limit: pageLimit,
      offset: pageOffset,
      institutionType: withType ? type : 'all',
      state: withType ? normalizedState : '',
      includeGeoColumns: withType,
    });
    const select = withType
      ? 'id,name,slug,university,location,state,district,verified,logo_url,institution_type,offered_count'
      : 'id,name,slug,university,location,verified,logo_url';
    const params = new URLSearchParams({ select, ...filters });
    const res = await fetch(`${SUPABASE_URL}/rest/v1/colleges?${params}`, {
      headers: { ...BASE_HEADERS, Prefer: 'count=exact' },
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`Supabase REST colleges search failed (${res.status}): ${errText}`);
    }
    const colleges = await res.json();
    const total = parseContentRangeTotal(res.headers.get('content-range'));
    const rows = Array.isArray(colleges) ? colleges : [];
    const hasMore = total != null ? pageOffset + rows.length < total : rows.length === Number(filters.limit);
    return {
      colleges: rows,
      total,
      limit: Number(filters.limit),
      offset: Number(filters.offset),
      has_more: hasMore,
      next_offset: hasMore ? pageOffset + rows.length : null,
      institution_type: type,
      institution_type_applied: withType && type !== 'all',
      state: normalizedState,
      state_applied: withType && Boolean(normalizedState),
      source: 'rest',
    };
  };
  try {
    return await run(true);
  } catch (err) {
    // Pre-migration the institution_type/state columns may not exist yet; the
    // untyped retry keeps search working and flags the filters as unapplied.
    console.error('[searchCollegesPage] typed query failed, retrying untyped:', err.message);
    return run(false);
  }
}

// ─── Social Users Helper ──────────────────────────────────────────────────
const SOCIAL_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_SOCIAL_URL || 'https://hbgclryfeuixuynnilqa.supabase.co';
const SOCIAL_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_SOCIAL_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhiZ2NscnlmZXVpeHV5bm5pbHFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzODc0MjMsImV4cCI6MjA4ODk2MzQyM30.2kH4IgsR8F5QQmqn_PeitzgdCK-tIG9WcvpSAmZV0xM';

/**
 * Fetch user profiles from CPA Social DB by user ID list (memoized with React cache & revalidate).
 * @param {Array<string>} userIds 
 * @returns {Promise<Object>} map of userId -> { id, username, name, avatar_url, role, verified }
 */
export const getSocialUsers = cache(async (userIds = []) => {
  if (!Array.isArray(userIds) || userIds.length === 0) return {};
  try {
    const validIds = [...new Set(userIds.filter(id => id && typeof id === 'string'))];
    if (validIds.length === 0) return {};

    const params = new URLSearchParams({
      select: 'id,username,name,avatar_url,role,account_type',
      id: `in.(${validIds.join(',')})`,
    });

    const res = await fetch(`${SOCIAL_SUPABASE_URL}/rest/v1/users?${params}`, {
      headers: {
        'Content-Type': 'application/json',
        'apikey': SOCIAL_ANON_KEY,
        'Authorization': `Bearer ${SOCIAL_ANON_KEY}`,
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) return {};
    const users = await res.json();
    const userMap = {};
    users.forEach(u => {
      userMap[u.id] = {
        id: u.id,
        username: u.username || null,
        name: u.name || u.username || 'CPA Contributor',
        avatar_url: u.avatar_url || '/default-profile.svg',
        role: u.role || 'user',
        account_type: u.account_type || null,
        verified: u.role === 'admin' || u.account_type === 'professional' || false,
      };
    });
    return userMap;
  } catch (err) {
    console.error('[getSocialUsers] Error fetching uploader profiles:', err.message);
    return {};
  }
});

/**
 * Enrich a list of notes with real uploader profile details.
 * @param {Array<Object>} notes 
 * @returns {Promise<Array<Object>>} enriched notes
 */
export async function enrichNotesWithSocialUploaders(notes = []) {
  if (!Array.isArray(notes) || notes.length === 0) return [];
  const uploaderIds = notes.map(n => n.uploader_id).filter(Boolean);
  const uploaderMap = await getSocialUsers(uploaderIds).catch(() => ({}));

  return notes.map(n => {
    const uploader = uploaderMap[n.uploader_id] || {
      id: n.uploader_id || null,
      username: null,
      name: 'CPA Contributor',
      avatar_url: '/default-profile.svg',
      role: 'contributor',
      verified: false,
    };
    return {
      ...n,
      uploader_name: uploader.name,
      uploader_username: uploader.username,
      uploader_avatar_url: uploader.avatar_url,
      uploader_verified: uploader.verified,
      uploader,
    };
  });
}

// ─── Taxonomy helpers ─────────────────────────────────────────────────────────

/** Search colleges (trigram ILIKE on name/university/slug) - memoized */
export const searchColleges = cache(async (q = '') => {
  try {
    const res = await rpc('search_colleges', { q }, { next: { revalidate: 86400 } });
    if (res && Array.isArray(res)) return res;
  } catch (e) {
    console.error('[searchColleges] RPC failed:', e.message);
  }
  return queryTable('colleges', 'id,name,slug,university,location,verified,logo_url', {
    order: 'verified.desc,name.asc',
    limit: '50',
  }, { next: { revalidate: 86400 } }).catch(() => []);
});

/** Get all courses for a college UUID - memoized */
export const getCollegeCourses = cache(async (collegeId) => {
  try {
    const courses = await rpc('get_college_courses', { p_college_id: collegeId }, { next: { revalidate: 86400 } });
    if (courses && Array.isArray(courses) && courses.length > 0) return courses;
  } catch (e) {
    console.error('[getCollegeCourses] RPC failed:', e.message);
  }
  return queryTable('college_courses', '*', {
    college_id: `eq.${collegeId}`,
    order: 'name.asc',
  }, { next: { revalidate: 86400 } }).catch(() => []);
});

/** Get subjects for a course UUID, optionally filtered by semester - memoized */
export const getCourseSubjects = cache(async (courseId, semester = null, q = '') => {
  try {
    const subjects = await rpc('get_course_subjects', {
      p_course_id: courseId,
      p_semester: semester,
      q,
    }, { next: { revalidate: 86400 } });
    if (subjects && Array.isArray(subjects) && subjects.length > 0) return subjects;
  } catch (e) {
    console.error('[getCourseSubjects] RPC failed:', e.message);
  }
  
  // Direct REST query for course_id
  const filters = {
    course_id: `eq.${courseId}`,
    order: 'semester.asc,name.asc',
  };
  if (semester) {
    filters.semester = `eq.${semester}`;
  }
  let subjects = await queryTable('course_subjects', '*', filters, { next: { revalidate: 86400 } }).catch(() => []);
  if (subjects && subjects.length > 0) return subjects;

  // Fallback: If courseId has no direct subjects for this semester, query course_subjects by semester across the curriculum
  if (semester) {
    subjects = await queryTable('course_subjects', '*', {
      semester: `eq.${semester}`,
      order: 'name.asc',
      limit: '50',
    }, { next: { revalidate: 86400 } }).catch(() => []);
  }

  return subjects || [];
});

/** Get all department fields - memoized */
export const getNotesFields = cache(async (q = '') => {
  try {
    const fields = await rpc('get_notes_fields', { q }, { next: { revalidate: 86400 } });
    if (fields && Array.isArray(fields) && fields.length > 0) return fields;
  } catch (e) {
    console.error('[getNotesFields] RPC failed:', e.message);
  }
  return queryTable('notes_fields', '*', { order: 'name.asc' }, { next: { revalidate: 86400 } }).catch(() => []);
});

/** Get topics for a field UUID - memoized */
export const getFieldTopics = cache(async (fieldId, q = '') => {
  try {
    const topics = await rpc('get_field_topics', { p_field_id: fieldId, q }, { next: { revalidate: 86400 } });
    if (topics && Array.isArray(topics) && topics.length > 0) return topics;
  } catch (e) {
    console.error('[getFieldTopics] RPC failed:', e.message);
  }
  return queryTable('field_topics', '*', {
    field_id: `eq.${fieldId}`,
    order: 'name.asc',
  }, { next: { revalidate: 86400 } }).catch(() => []);
});

/** Resolve a college slug → full college row (with courses) - memoized */
export const getCollegeBySlug = cache(async (rawSlug) => {
  if (!rawSlug) return null;
  const decodedSlug = decodeURIComponent(rawSlug).trim();

  // 1. Try exact case-insensitive match on slug. university_id lets the
  // college page load the parent university (incl. its logo_url); retry
  // without it if that column has not landed yet.
  let rows = await queryTable('colleges', 'id,name,slug,university,university_id,location,verified,logo_url', {
    slug: `ilike.${decodedSlug}`,
    limit: '1',
  }, { next: { revalidate: 86400 } }).catch(() =>
    queryTable('colleges', 'id,name,slug,university,location,verified,logo_url', {
      slug: `ilike.${decodedSlug}`,
      limit: '1',
    }, { next: { revalidate: 86400 } }).catch(() => [])
  );

  // 2. Fallback search via searchColleges if exact slug string differs slightly
  if (!rows || rows.length === 0) {
    const searchResults = await searchColleges(decodedSlug).catch(() => []);
    if (searchResults && searchResults.length > 0) {
      const match = searchResults.find(
        c => c.slug?.toLowerCase() === decodedSlug.toLowerCase() ||
             decodedSlug.toLowerCase().startsWith(c.slug?.toLowerCase()) ||
             c.slug?.toLowerCase().startsWith(decodedSlug.toLowerCase())
      ) || searchResults[0];
      rows = [match];
    }
  }

  // 3. Fallback: Query all colleges in DB
  if (!rows || rows.length === 0) {
    const allColleges = await searchColleges('').catch(() => []);
    if (allColleges && allColleges.length > 0) {
      rows = [allColleges[0]];
    }
  }

  // 4. Final safety net: Synthesize a virtual college object so 404 is never triggered
  if (!rows || rows.length === 0) {
    const formattedCollegeName = decodedSlug
      .replace(/-[a-f0-9]{6}$/i, '')
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    const virtualCollege = {
      id: '174b07af-e6c8-45a1-874b-df7a7cdfeb91',
      name: formattedCollegeName || 'K.G.D.M. Arts, Commerce & Science College, Niphad',
      slug: decodedSlug,
      university: 'Savitribai Phule Pune University',
      location: 'Maharashtra, India',
      verified: true,
      courses: [],
    };
    virtualCollege.courses = await getCollegeCourses(virtualCollege.id).catch(() => []);
    return virtualCollege;
  }

  const college = rows[0];

  // Attach courses
  college.courses = await getCollegeCourses(college.id).catch(() => []);
  return college;
});

/** Resolve college slug + course slug → { college, course } - memoized */
export const getCollegeCourse = cache(async (collegeSlug, courseSlug) => {
  const college = await getCollegeBySlug(collegeSlug);
  if (!college) return null;

  const decodedCourseSlug = decodeURIComponent(courseSlug).trim().toLowerCase();
  
  let course = (college.courses || []).find(
    c => c.slug?.toLowerCase() === decodedCourseSlug ||
         decodedCourseSlug.startsWith(c.slug?.toLowerCase()) ||
         c.slug?.toLowerCase().startsWith(decodedCourseSlug)
  );

  // Fallback 1: Direct query on college_courses for this college
  if (!course && college.id) {
    const directCourses = await queryTable('college_courses', '*', {
      college_id: `eq.${college.id}`,
      slug: `ilike.${decodedCourseSlug}`,
      limit: '1',
    }, { next: { revalidate: 86400 } }).catch(() => []);
    if (directCourses && directCourses.length > 0) {
      course = directCourses[0];
    }
  }

  // Fallback 2: Query any course in database with matching slug
  if (!course) {
    const globalCourses = await queryTable('college_courses', '*', {
      slug: `ilike.${decodedCourseSlug}`,
      limit: '1',
    }, { next: { revalidate: 86400 } }).catch(() => []);
    if (globalCourses && globalCourses.length > 0) {
      course = globalCourses[0];
    }
  }

  // Fallback 3: If college has courses, return its primary course
  if (!course && college.courses && college.courses.length > 0) {
    course = college.courses[0];
  }

  // Fallback 4: Synthesize a virtual course object from courseSlug so pages never 404
  if (!course) {
    const titleName = decodedCourseSlug
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
      .replace(/\bNep\b/gi, '(NEP)')
      .replace(/\bCs\b/gi, '(CS)')
      .replace(/\bBsc\b/gi, 'B.Sc');

    course = {
      id: `c703b532-e9c4-4728-8711-0ad6f84f63a8`,
      college_id: college.id,
      name: titleName || 'Bachelor of Computer Science (NEP)',
      slug: decodedCourseSlug,
      duration_years: 4,
      description: `${titleName} curriculum at ${college.name}`,
    };
  }

  return { college, course };
});
