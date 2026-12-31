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

export function mergeSuggestions({ query = '', recent = [], trending = [], sections = [] } = {}, limit = 8) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const out = [];
  const seen = new Set();
  const push = (value, source) => {
    const text = cleanSuggestion(value);
    if (!text) return;
    const key = text.toLowerCase();
    if (key === q || seen.has(key)) return;
    if (!key.includes(q)) return;
    seen.add(key);
    out.push({ text, source });
  };
  (Array.isArray(recent) ? recent : []).forEach((r) => push(r, 'recent'));
  for (const sec of Array.isArray(sections) ? sections : []) {
    for (const item of Array.isArray(sec?.items) ? sec.items : []) {
      push(item?.title || item?.name, 'result');
      const tags = [...(Array.isArray(item?.tags) ? item.tags : []), ...(Array.isArray(item?.topics) ? item.topics : [])];
      tags.forEach((tag) => push(typeof tag === 'string' ? tag : tag?.name || tag?.title, 'tag'));
    }
  }
  (Array.isArray(trending) ? trending : []).forEach((t) => push(t?.title || t, 'trending'));
  // Prefix matches first (YouTube completion feel), stable within group.
  return out
    .map((s, i) => ({ ...s, i, prefix: s.text.toLowerCase().startsWith(q) ? 0 : 1 }))
    .sort((a, b) => a.prefix - b.prefix || a.i - b.i)
    .slice(0, limit)
    .map(({ text, source }) => ({ text, source }));
}

export function extractVideoSuggestions(sections = [], limit = 5) {
  const out = [];
  const seen = new Set();
  for (const sec of Array.isArray(sections) ? sections : []) {
    const kind = sec?.type === 'shorts' ? 'shorts' : (sec?.type === 'videos' || sec?.type === 'more_videos') ? 'videos' : null;
    if (!kind) continue;
    for (const item of Array.isArray(sec.items) ? sec.items : []) {
      const title = cleanSuggestion(item?.title || item?.name || item?.caption);
      const seg = item?.slug || item?.metadata?.slug || item?.id || item?._id;
      if (!title || !seg || /^(undefined|null)$/i.test(String(seg))) continue;
      const key = `${kind}:${seg}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        kind,
        item,
        title,
        thumbnail: item.thumbnail_url || item.thumbnail || item.cover_image || item.poster_url || null,
        duration: item.duration_formatted || formatDuration(item.duration_seconds ?? item.duration),
        creator: item.creator_name || item.author_name || item.creator_username || item.username || item.user?.name || item.user?.username || null,
      });
      if (out.length >= limit) return out;
    }
  }
  return out;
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
