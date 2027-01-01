// Search discovery helpers — real data only, no invented stats.
// Trending topics are derived from tags/categories on real trending posts;
// counts are post counts (labelled as such), never fabricated search volume.

export function shortcutLabel(platform = '') {
  return /mac|iphone|ipad/i.test(String(platform)) ? '⌘K' : 'Ctrl+K';
}

function cleanTopic(value) {
  const s = String(value || '').trim().replace(/^#/, '');
  if (!s || s.length > 48) return null;
  if (/^(undefined|null)$/i.test(s)) return null;
  return s;
}

export function deriveTrendingTopics(posts, limit = 5) {
  const counts = new Map();
  for (const post of Array.isArray(posts) ? posts : []) {
    const raw = [
      ...(Array.isArray(post?.tags) ? post.tags : []),
      ...(Array.isArray(post?.topics) ? post.topics : []),
      post?.category,
    ];
    const seen = new Set();
    for (const item of raw) {
      const title = cleanTopic(typeof item === 'string' ? item : item?.name || item?.title);
      if (!title) continue;
      const key = title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const prev = counts.get(key);
      counts.set(key, { title: prev?.title || title, postCount: (prev?.postCount || 0) + 1 });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.postCount - a.postCount || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map((topic, i) => ({ rank: i + 1, ...topic }));
}

export function deriveSuggestedTopics(user, trendingTopics, limit = 6) {
  const out = [];
  const seen = new Set();
  const push = (value) => {
    const title = cleanTopic(typeof value === 'string' ? value : value?.name || value?.title);
    if (!title || seen.has(title.toLowerCase())) return;
    seen.add(title.toLowerCase());
    out.push({ title });
  };
  const interests = user?.tech_interests || user?.techInterests || user?.interests || [];
  (Array.isArray(interests) ? interests : []).forEach(push);
  (Array.isArray(trendingTopics) ? trendingTopics : []).forEach((t) => push(t?.title));
  return out.slice(0, limit);
}

export function formatPostCount(count) {
  const n = Number(count);
  if (!Number.isFinite(n) || n <= 0) return null;
  return `${n} ${n === 1 ? 'post' : 'posts'}`;
}

// --- Typing suggestions dropdown (YouTube-style) ---
// No query-suggestion/autocomplete endpoint exists (verified by code
// search 2027-01-01). Suggestions are derived only from real data:
// matching recent searches (local), trending topics, and titles/tags of
// real search-result sections. Nothing is invented.

function cleanSuggestion(value) {
  const s = String(value || '').trim().replace(/\s+/g, ' ');
  if (!s || s.length > 80 || /^(undefined|null)$/i.test(s)) return null;
  return s;
}

// --- Strict relevance (founder bug 2027-01-01: irrelevant suggestions) ---
// Root causes fixed here:
//  1. Videos had NO relevance filter — first 5 shorts/videos from broad
//     API sections were shown whatever the query was.
//  2. Suggestions used raw substring includes(): "hi" matched
//     "this"/"machine", so unrelated titles appeared.
//  3. Trending/recent could surface without a real token match.
// Rule now: every query token must match a candidate token by exact /
// prefix / joined-form (webdev ~ web development) / fuzzy-close
// (edit distance 1, tokens >= 5 chars). No match = not shown, ever.
// No filler: empty result stays empty.

export function normalizeSearchText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[#@_]+/g, ' ')
    .replace(/[^a-z0-9\s.+-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchTokens(value) {
  return normalizeSearchText(value).split(' ').filter(Boolean);
}

function joinedForm(value) {
  return searchTokens(value).join('');
}

function editDistanceAtMost1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; let j = 0; let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i += 1; j += 1; continue; }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else { i += 1; j += 1; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function tokenMatches(queryToken, candidateToken) {
  if (!queryToken || !candidateToken) return false;
  if (candidateToken === queryToken) return true;
  // Prefix completion: "web" -> "webdev", "hi" -> "hindi" (never "this").
  if (candidateToken.startsWith(queryToken)) return true;
  // Joined/spaced variants handled by caller via joined forms.
  // Fuzzy-close for typos on longer tokens: "javscript" ~ "javascript".
  if (queryToken.length >= 5 && candidateToken.length >= 5
    && editDistanceAtMost1(queryToken, candidateToken)) return true;
  return false;
}

// Score one candidate text against the query. 0 = irrelevant (drop).
// Higher = more relevant: exact phrase > phrase prefix > all-token
// title match > partial-field match (caller weights fields).
export function relevanceScore(query, candidate) {
  const qTokens = searchTokens(query);
  const cTokens = searchTokens(candidate);
  if (!qTokens.length || !cTokens.length) return 0;
  const qJoined = qTokens.join('');
  const cJoined = cTokens.join('');
  if (cJoined === qJoined) return 100;
  if (cJoined.startsWith(qJoined)) return 90;
  // Every query token must match some candidate token (AND semantics),
  // or the joined query must prefix-match the joined candidate
  // ("webdev" ~ "web development" -> "webdevelopment").
  const allMatch = qTokens.every((qt) => cTokens.some((ct) => tokenMatches(qt, ct)));
  if (!allMatch) return 0;
  let score = 60;
  if (cTokens[0] && tokenMatches(qTokens[0], cTokens[0])) score += 10;
  if (qTokens.every((qt) => cTokens.includes(qt))) score += 10;
  return score;
}

// Exported for main-results ranking: relevant items first, nothing
// dropped (backend semantic matches + pagination stay intact).
export function searchItemRelevance(query, item) { return fieldScore(query, item); }

function fieldScore(query, item) {
  // Rank: title > tags/topics > creator > category/description.
  const title = relevanceScore(query, item?.title || item?.name || item?.caption);
  if (title) return title + 40;
  const tags = [...(Array.isArray(item?.tags) ? item.tags : []), ...(Array.isArray(item?.topics) ? item.topics : [])];
  for (const tag of tags) {
    const s = relevanceScore(query, typeof tag === 'string' ? tag : tag?.name || tag?.title);
    if (s) return s + 20;
  }
  const creator = relevanceScore(query,
    item?.creator_name || item?.author_name || item?.creator_username || item?.username
    || item?.user?.name || item?.user?.username);
  if (creator) return creator + 10;
  return relevanceScore(query, item?.category || item?.description || item?.bio);
}

export function mergeSuggestions({ query = '', recent = [], trending = [], sections = [] } = {}, limit = 8) {
  const q = String(query || '').trim();
  if (!q) return [];
  const byKey = new Map();
  const push = (value, source, weight) => {
    const text = cleanSuggestion(value);
    if (!text) return;
    const key = normalizeSearchText(text);
    if (!key || key === normalizeSearchText(q)) return;
    const score = relevanceScore(q, text);
    if (!score) return; // strict: no token match, never shown
    const total = score + weight;
    const prev = byKey.get(key);
    if (!prev || total > prev.score) byKey.set(key, { text, source, score: total });
  };
  // Recent/trending only when they actually match the query.
  (Array.isArray(recent) ? recent : []).forEach((r) => push(r, 'recent', 6));
  for (const sec of Array.isArray(sections) ? sections : []) {
    for (const item of Array.isArray(sec?.items) ? sec.items : []) {
      push(item?.title || item?.name, 'result', 4);
      const tags = [...(Array.isArray(item?.tags) ? item.tags : []), ...(Array.isArray(item?.topics) ? item.topics : [])];
      tags.forEach((tag) => push(typeof tag === 'string' ? tag : tag?.name || tag?.title, 'tag', 2));
    }
  }
  (Array.isArray(trending) ? trending : []).forEach((t) => push(t?.title || t, 'trending', 0));
  return [...byKey.values()]
    .sort((a, b) => b.score - a.score || a.text.length - b.text.length || a.text.localeCompare(b.text))
    .slice(0, limit)
    .map(({ text, source }) => ({ text, source }));
}

export function extractVideoSuggestions(sections = [], limit = 5, query = '') {
  const q = String(query || '').trim();
  const out = [];
  const seen = new Set();
  for (const sec of Array.isArray(sections) ? sections : []) {
    const kind = sec?.type === 'shorts' ? 'shorts' : (sec?.type === 'videos' || sec?.type === 'more_videos') ? 'videos' : null;
    if (!kind) continue;
    for (const item of Array.isArray(sec.items) ? sec.items : []) {
      const title = cleanSuggestion(item?.title || item?.name || item?.caption);
      const seg = item?.slug || item?.metadata?.slug || item?.id || item?._id;
      if (!title || !seg || /^(undefined|null)$/i.test(String(seg))) continue;
      const key = String(seg);
      if (seen.has(key)) continue;
      // Strict relevance when a query is given: irrelevant API filler
      // (broad/trending sections) is dropped, never shown.
      const score = q ? fieldScore(q, item) : 1;
      if (!score) continue;
      seen.add(key);
      out.push({
        kind,
        item,
        title,
        score,
        thumbnail: item.thumbnail_url || item.thumbnail || item.cover_image || item.poster_url || null,
        duration: item.duration_formatted || formatDuration(item.duration_seconds ?? item.duration),
        creator: (typeof item.creator === 'string' ? item.creator : item.creator?.name || item.creator?.username) || item.creator_name || item.author_name || item.creator_username || item.username || item.user?.name || item.user?.username || null,
      });
    }
  }
  return out
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score, ...rest }) => rest);
}

export function formatDuration(value) {
  if (typeof value === 'string' && /^\d+:\d{2}(:\d{2})?$/.test(value.trim())) return value.trim();
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  const s = Math.round(n);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

// --- Backend suggestions endpoint (GET /api/v2/search/suggestions?q=&limit=) ---
// Primary dropdown source once deployed. Contract coded defensively:
// accepts {suggestions, videos}, {data:{...}}, {results:[...]},
// {sections:[...]} or a bare array. Until the endpoint exists the
// caller silently falls back to strict-relevance local derivation.
// Endpoint results still pass the same relevance guard — a broad
// backend response can never reintroduce irrelevant filler.
export function normalizeSuggestionsResponse(payload, query = '', limit = 8) {
  const root = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const q = String(query || '').trim();
  let rawSuggestions = [];
  let rawVideos = [];
  if (Array.isArray(root)) {
    rawSuggestions = root;
  } else if (root && typeof root === 'object') {
    rawSuggestions = [
      ...(root.suggestions || root.queries || root.completions || []),
      ...(Array.isArray(root.topics) ? root.topics : []),
      ...(Array.isArray(root.people) ? root.people.map((person) => (
        typeof person === 'string' ? person : person?.name || person?.username
      )) : []),
    ];
    rawVideos = root.videos || root.video_suggestions || root.videoSuggestions || [];
    if (Array.isArray(root.sections) && !rawVideos.length) {
      return {
        suggestions: mergeSuggestions({ query: q, sections: root.sections }, limit),
        videos: extractVideoSuggestions(root.sections, 5, q),
      };
    }
    if (Array.isArray(root.results) && !rawSuggestions.length && !rawVideos.length) {
      rawSuggestions = root.results;
    }
  }
  const seen = new Set();
  const suggestions = [];
  for (const entry of Array.isArray(rawSuggestions) ? rawSuggestions : []) {
    const text = cleanSuggestion(typeof entry === 'string'
      ? entry
      : entry?.text || entry?.query || entry?.title || entry?.name || entry?.label);
    if (!text) continue;
    const key = normalizeSearchText(text);
    if (!key || key === normalizeSearchText(q) || seen.has(key)) continue;
    const score = q ? relevanceScore(q, text) : 1;
    if (!score) continue;
    seen.add(key);
    suggestions.push({ text, source: entry?.source || 'result', score });
  }
  suggestions.sort((a, b) => b.score - a.score || a.text.length - b.text.length);
  // Normalize video entries into sections so the same strict
  // relevance + ranking in extractVideoSuggestions applies.
  const sections = [{ type: 'videos', items: [] }, { type: 'shorts', items: [] }];
  for (const entry of Array.isArray(rawVideos) ? rawVideos : []) {
    if (!entry || typeof entry !== 'object') continue;
    const kind = String(entry.kind || entry.type || entry.content_type || '').toLowerCase();
    const isShort = kind.includes('short') || kind.includes('quick');
    sections[isShort ? 1 : 0].items.push(entry);
  }
  return {
    suggestions: suggestions.slice(0, limit).map(({ text, source }) => ({ text, source })),
    videos: extractVideoSuggestions(sections, 5, q),
  };
}
