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
