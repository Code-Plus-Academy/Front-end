/**
 * Pure Search v2 + GraphQL normalization/adapter helpers for Web search views.
 * Zero browser-only dependencies so it can be unit tested directly in Node.
 */

export function parseMaybeJson(value, fallback) {
  if (value && typeof value === 'object') return value;
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try { return JSON.parse(value); } catch { return fallback; }
}
export function normalizeTagList(raw, out = []) {
  if (raw == null) return out;
  if (Array.isArray(raw)) { raw.forEach(v => normalizeTagList(v, out)); return out; }
  if (typeof raw === 'object') { normalizeTagList(raw.name || raw.label || raw.title || raw.slug || '', out); return out; }
  const parsed = parseMaybeJson(String(raw).trim(), null);
  if (parsed && typeof parsed === 'object') return normalizeTagList(parsed, out);
  String(raw).replace(/^\[|\]$/g, '').split(/"\s*,\s*"|'\s*,\s*'|\r?\n|[,;|]/).forEach(part => {
    const tag = part.replace(/^["'\[\]\s#]+|["'\[\]\s]+$/g, '').trim();
    if (tag) out.push(tag);
  });
  return [...new Set(out)];
}
export function articleExcerptOf(item) {
  const meta = parseMaybeJson(item?.meta, {}), metadata = parseMaybeJson(item?.metadata, {});
  const blocks = parseMaybeJson(item?.content_blocks || item?.contentBlocks, []);
  let blockText = '';
  if (Array.isArray(blocks)) for (const b of blocks) { const d = b?.data || b || {}; blockText = d.subtitle || d.description || d.content || d.body || d.text || ''; if (blockText) break; }
  return String(item?.excerpt || item?.description || item?.snippet || item?.summary || item?.subtitle || meta.excerpt || meta.description || metadata.excerpt || metadata.description || item?.content || item?.body || blockText || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
export function articleTagsOf(item) {
  const meta = parseMaybeJson(item?.meta, {}), metadata = parseMaybeJson(item?.metadata, {});
  for (const raw of [item?.tags, item?.topics, item?.keywords, meta.tags, meta.topics, metadata.tags, metadata.topics]) {
    const tags = normalizeTagList(raw); if (tags.length) return tags;
  }
  return [];
}
export function normalizeGraphQLTopProfile(card) {
  if (!card || !card.user) return null;
  const u = card.user;
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    avatar_url: u.avatarUrl || u.avatar_url,
    bio: u.bio,
    account_type: u.accountType || u.account_type,
    is_private: u.isPrivate !== undefined ? u.isPrivate : u.is_private,
    is_following: u.isFollowing !== undefined ? u.isFollowing : u.is_following,
    followers_count: u.followersCount !== undefined ? u.followersCount : (u.followers_count || 0),
    following_count: u.followingCount !== undefined ? u.followingCount : (u.following_count || 0),
    is_verified: u.isVerified !== undefined ? u.isVerified : (u.is_verified || false),
    post_count: u.postCount !== undefined ? u.postCount : (u.post_count || 0),
    mutualFollowers: (card.mutualFollowers || []).map((m) => ({
      ...m,
      avatar_url: m.avatarUrl || m.avatar_url,
    })),
    recentPosts: (card.recentPosts || []).map((p) => ({
      ...p,
      thumbnail_url: p.thumbnailUrl || p.thumbnail_url,
      view_count: p.viewCount !== undefined ? p.viewCount : p.view_count,
      clap_count: p.clapCount !== undefined ? p.clapCount : p.clap_count,
      created_at: p.createdAt || p.created_at,
    })),
  };
}

export function normalizeGraphQLSearchSection(section) {
  if (!section) return null;
  const items = (section.items || []).map((item) => {
    if (!item) return null;
    if (section.type === 'people' || item.accountType !== undefined || item.account_type !== undefined) {
      return {
        ...item,
        avatar_url: item.avatar_url || item.avatarUrl,
        followers_count: item.followers_count || item.followersCount || 0,
        following_count: item.following_count || item.followingCount || 0,
        is_verified: item.is_verified !== undefined ? item.is_verified : (item.isVerified || false),
        post_count: item.post_count || item.postCount || 0,
      };
    }
    if (section.type === 'videos' || section.type === 'shorts') {
      return {
        ...item,
        thumbnail_url: item.thumbnail_url || item.thumbnailUrl,
        playback_url: item.playback_url || item.playbackUrl,
        creator_avatar_url: item.creator_avatar_url || item.creatorAvatarUrl,
        creator_username: item.creator_username || item.creatorUsername,
        creator_name: item.creator_name || item.creatorName,
        duration_secs: item.duration_secs || item.durationSecs,
      };
    }
    if (section.type === 'articles') {
      return {
        ...item,
        slug: item.slug || item.metadata?.slug || item.meta?.slug || item.id,
        og_image_url: item.og_image_url || item.ogImageUrl,
        creator_username: item.creator_username || item.creatorUsername,
        creator_display_name: item.creator_display_name || item.creatorDisplayName,
        creator_avatar_url: item.creator_avatar_url || item.creatorAvatarUrl,
        creator_verified: item.creator_verified !== undefined ? item.creator_verified : item.creatorVerified,
        clap_count: item.clap_count !== undefined ? item.clap_count : (item.clapCount || 0),
        view_count: item.view_count !== undefined ? item.view_count : (item.viewCount || 0),
        read_time_mins: item.read_time_mins || item.readTimeMins,
        page_type: item.page_type || item.pageType || item.metadata?.pageType || 'standard-article',
        description: articleExcerptOf(item),
        excerpt: articleExcerptOf(item),
        tags: articleTagsOf(item),
        meta: { ...parseMaybeJson(item.metadata, {}), ...parseMaybeJson(item.meta, {}), description: articleExcerptOf(item), excerpt: articleExcerptOf(item), tags: articleTagsOf(item) },
        content_blocks: item.content_blocks || item.contentBlocks || [],
      };
    }
    if (section.type === 'notes') {
      return {
        ...item,
        title: item.title || '',
        slug: item.slug || item.id,
        description: item.description || '',
        type: item.type || 'notes',
        file_url: item.file_url || item.fileUrl,
        file_type: item.file_type || item.fileType || 'pdf',
        scope: item.scope || 'global',
        college_name: item.college_name || item.collegeName || '',
        course_name: item.course_name || item.courseName || '',
        subject_name: item.subject_name || item.subjectName || '',
        topic_name: item.topic_name || item.topicName || '',
        semester: item.semester || null,
        uploader_name: item.uploader_name || item.uploaderName || '',
        uploader_username: item.uploader_username || item.uploaderUsername || '',
        upvote_count: item.upvote_count !== undefined ? item.upvote_count : (item.upvoteCount || 0),
        download_count: item.download_count !== undefined ? item.download_count : (item.downloadCount || 0),
        created_at: item.created_at || item.createdAt,
      };
    }
    if (section.type === 'posts') {
      return {
        ...item,
        id: item.id,
        title: item.title || '',
        slug: item.slug || item.id,
        description: item.description || item.snippet || '',
        type: item.type || item.postType || 'post',
        thumbnail_url: item.thumbnail_url || item.thumbnailUrl || null,
        tags: item.tags || [],
        view_count: item.view_count !== undefined ? item.view_count : (item.viewCount || 0),
        clap_count: item.clap_count !== undefined ? item.clap_count : (item.clapCount || 0),
        creator_name: item.creator_name || item.creatorName || item.creator?.name || null,
        creator_username: item.creator_username || item.creatorUsername || item.creator?.username || null,
        creator_avatar: item.creator_avatar || item.creatorAvatar || item.creator?.avatarUrl || null,
        created_at: item.created_at || item.createdAt || null,
      };
    }
    if (section.type === 'projects') {
      return {
        ...item,
        id: item.id || item.short_id,
        short_id: item.short_id || item.id,
        title: item.title || '',
        description: item.description || item.snippet || '',
        cover_image_url: item.cover_image_url || item.coverImageUrl || item.thumbnailUrl || null,
        repo_language: item.repo_language || item.repoLanguage || null,
        stars_count: item.stars_count !== undefined ? item.stars_count : (item.starsCount || 0),
        topics: item.topics || [],
        creator_name: item.creator_name || item.creatorName || item.creator?.name || null,
        creator_username: item.creator_username || item.creatorUsername || item.creator?.username || null,
        creator_avatar: item.creator_avatar || item.creatorAvatar || item.creator?.avatarUrl || null,
        created_at: item.created_at || item.createdAt || null,
      };
    }
    return item;
  }).filter(Boolean);

  return {
    type: section.type,
    items,
    hasMore: Boolean(section.hasMore),
    total: section.total || items.length,
    maxScore: section.maxScore || 0,
  };
}

export function normalizeGraphQLSearchResults(results) {
  if (!results) return { topProfileCard: null, sections: [] };
  return {
    topProfileCard: normalizeGraphQLTopProfile(results.topProfileCard),
    sections: (results.sections || []).map(normalizeGraphQLSearchSection).filter(Boolean),
  };
}

export function mapSearchV2ItemToLegacy(item) {
  if (!item || typeof item !== 'object') return null;
  const eng = item.engagement || {};
  const meta = item.metadata || {};
  const creator = item.creator || {};

  switch (item.contentType) {
    case 'people':
      return {
        id: item.id,
        name: item.title || creator.name || creator.username || '',
        username: creator.username || item.title || '',
        avatar_url: item.thumbnailUrl || creator.avatarUrl || null,
        bio: item.snippet || '',
        account_type: meta.accountType || 'personal',
        is_private: Boolean(meta.isPrivate),
        is_verified: Boolean(creator.isVerified),
        followers_count: Number(meta.followersCount || 0),
        post_count: 0,
      };
    case 'videos':
    case 'shorts':
      return {
        id: item.id,
        title: item.title || '',
        description: item.snippet || '',
        thumbnail_url: item.thumbnailUrl || null,
        creator_username: creator.username || null,
        creator_name: creator.name || null,
        creator_avatar_url: creator.avatarUrl || null,
        views: Number(eng.views || 0),
        likes_count: Number(eng.likes || 0),
        tags: meta.tags || [],
        content_type: meta.videoType || (item.contentType === 'shorts' ? 'short' : 'long'),
        created_at: item.createdAt || null,
      };
    case 'articles':
      return {
        id: item.id,
        title: item.title || '',
        slug: meta.slug || item.id,
        description: articleExcerptOf({ ...item, meta }),
        excerpt: articleExcerptOf({ ...item, meta }),
        og_image_url: item.thumbnailUrl || null,
        creator_username: creator.username || null,
        creator_display_name: creator.name || creator.username || null,
        creator_avatar_url: creator.avatarUrl || null,
        page_type: meta.pageType || 'standard-article',
        read_time_mins: Number(meta.readTimeMins || 0),
        view_count: Number(eng.views || 0),
        clap_count: Number(eng.likes || 0),
        tags: articleTagsOf({ ...item, meta }),
        meta: { description: articleExcerptOf({ ...item, meta }), excerpt: articleExcerptOf({ ...item, meta }), tags: articleTagsOf({ ...item, meta }) },
        published_at: item.createdAt || null,
        created_at: item.createdAt || null,
      };
    case 'notes':
      return {
        id: item.id,
        title: item.title || '',
        slug: meta.slug || item.id,
        description: item.snippet || '',
        type: 'notes',
        file_type: meta.fileType || 'pdf',
        scope: meta.scope || 'global',
        college_name: meta.collegeName || '',
        course_name: meta.courseName || '',
        subject_name: meta.subjectName || '',
        topic_name: meta.topicName || '',
        semester: meta.semester ?? null,
        uploader_name: creator.name || '',
        uploader_username: creator.username || '',
        upvote_count: Number(eng.upvotes || 0),
        download_count: Number(eng.downloads || 0),
        created_at: item.createdAt || null,
      };
    case 'posts':
      return {
        id: item.id,
        title: item.title || '',
        slug: meta.slug || item.id,
        description: item.snippet || '',
        type: meta.postType || 'post',
        thumbnail_url: item.thumbnailUrl || null,
        tags: meta.tags || [],
        view_count: Number(eng.views || 0),
        clap_count: Number(eng.likes || 0),
        creator_name: creator.name || null,
        creator_username: creator.username || null,
        creator_avatar: creator.avatarUrl || null,
        created_at: item.createdAt || null,
      };
    case 'projects':
      return {
        id: item.id,
        short_id: item.id,
        title: item.title || '',
        description: item.snippet || '',
        cover_image_url: item.thumbnailUrl || null,
        repo_language: meta.repoLanguage || null,
        stars_count: Number(eng.stars || 0),
        topics: meta.topics || [],
        creator_name: creator.name || null,
        creator_username: creator.username || null,
        creator_avatar: creator.avatarUrl || null,
        created_at: item.createdAt || null,
      };
    default:
      return item;
  }
}

export function mapSearchV2ResponseToLegacyResults(v2Payload) {
  if (!v2Payload || !Array.isArray(v2Payload.items)) {
    return { topProfileCard: null, sections: [] };
  }
  const byType = new Map();
  for (const item of v2Payload.items) {
    const type = item?.contentType;
    if (!type) continue;
    const mapped = mapSearchV2ItemToLegacy(item);
    if (!mapped) continue;
    if (!byType.has(type)) byType.set(type, []);
    byType.get(type).push(mapped);
  }
  if (Array.isArray(v2Payload.creators) && v2Payload.creators.length > 0 && !byType.has('people')) {
    byType.set(
      'people',
      v2Payload.creators.map(mapSearchV2ItemToLegacy).filter(Boolean)
    );
  }
  const sections = [];
  for (const [type, items] of byType.entries()) {
    sections.push({
      type,
      items,
      hasMore: Boolean(v2Payload.pageInfo?.hasMore),
      total: items.length,
      maxScore: items.length > 0 ? 10 : 0,
    });
  }
  return {
    topProfileCard: null,
    sections,
  };
}
