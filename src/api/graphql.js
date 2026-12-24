'use client';
/**
 * Frontend GraphQL Client & Feed Operations — Code Plus Academy
 *
 * Lightweight typed GraphQL client built on top of the existing Axios instance (`src/api/axios.js`).
 * - Reuses existing cookie-based session authentication (`withCredentials: true`)
 * - Reuses Authorization Bearer token header interceptor
 * - Reuses 401 automatic token refresh queue (`/auth/refresh`)
 * - Reuses base URL configuration
 * - Zero external client bundle overhead (no Apollo Client library required)
 */

import api from './axios';
import { resolveCdnUrl } from '../utils/mediaUtils';
import {
  normalizeGraphQLSearchSection,
  normalizeGraphQLSearchResults,
  mapSearchV2ItemToLegacy,
  mapSearchV2ResponseToLegacyResults,
} from './searchV2Adapter';

export {
  normalizeGraphQLSearchSection,
  normalizeGraphQLSearchResults,
  mapSearchV2ItemToLegacy,
  mapSearchV2ResponseToLegacyResults,
};

let isGraphQLCircuitOpen = false;
let lastCircuitTripTime = 0;
const CIRCUIT_COOLDOWN_MS = 60 * 1000; // 60s cooldown

export function tripGraphQLCircuit() {
  isGraphQLCircuitOpen = true;
  lastCircuitTripTime = Date.now();
  if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
    console.warn('[GraphQL Circuit Breaker] Tripped due to network connection failure. Rolling back to REST for 60s.');
  }
}

/**
 * Check if GraphQL is globally enabled via environment variable or circuit state
 * Defaults to true. Set NEXT_PUBLIC_ENABLE_GRAPHQL=false to rollback to REST instantly.
 */
export function isGraphQLEnabled() {
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.NEXT_PUBLIC_ENABLE_GRAPHQL === 'false' || process.env.NEXT_PUBLIC_ENABLE_GRAPHQL === '0') {
      return false;
    }
  }
  if (isGraphQLCircuitOpen) {
    if (Date.now() - lastCircuitTripTime > CIRCUIT_COOLDOWN_MS) {
      isGraphQLCircuitOpen = false;
      return true;
    }
    return false;
  }
  return true;
}

/**
 * Core GraphQL fetch function
 * @param {string} query GraphQL document string
 * @param {object} variables Query variables
 * @returns {Promise<any>} data payload
 */
export async function fetchGraphQL(query, variables = {}) {
  if (!isGraphQLEnabled()) {
    const disabledErr = new Error('GraphQL is disabled or circuit is open');
    disabledErr.code = 'GRAPHQL_DISABLED';
    throw disabledErr;
  }

  try {
    const res = await api.post('/graphql', { query, variables });
    if (res.data?.errors && res.data.errors.length > 0) {
      const primaryError = res.data.errors[0];
      const err = new Error(primaryError.message || 'GraphQL Operation Failed');
      err.extensions = primaryError.extensions || {};
      err.errors = res.data.errors;
      err.code = primaryError.extensions?.code;
      throw err;
    }
    return res.data?.data;
  } catch (err) {
    const isNetworkError = !err?.response || 
      err?.code === 'ECONNABORTED' || 
      err?.code === 'ERR_NETWORK' || 
      err?.message?.toLowerCase().includes('network error') || 
      err?.response?.status >= 502;
    if (isNetworkError) {
      tripGraphQLCircuit();
    }
    throw err;
  }
}

/**
 * Structured GraphQL Fallback Logger
 * Emits sanitized diagnostic telemetry when GraphQL falls back to REST.
 * Never logs credentials, tokens, or PII.
 *
 * @param {object} meta
 * @param {string} meta.feature - e.g., 'Feed', 'Explore', 'Shorts', 'DM'
 * @param {string} meta.operation - e.g., 'getFeed', 'search', 'getShorts', 'getInbox'
 * @param {Error|any} meta.error - Original caught error
 * @param {string} meta.fallbackEndpoint - REST endpoint used as fallback (e.g. '/api/posts')
 */
export function logGraphQLFallback({ feature, operation, error, fallbackEndpoint }) {
  let errorCategory = 'UNKNOWN_ERROR';
  const status = error?.response?.status || error?.status;
  const message = error?.message || 'Unknown GraphQL error';

  if (error?.code === 'GRAPHQL_DISABLED' || message.includes('disabled via NEXT_PUBLIC_ENABLE_GRAPHQL')) {
    errorCategory = 'GRAPHQL_DISABLED_FLAG';
  } else if (!error?.response && (error?.code === 'ECONNABORTED' || message.includes('Network Error') || message.includes('fetch'))) {
    errorCategory = 'NETWORK_ERROR';
  } else if (status === 401 || status === 403 || error?.code === 'UNAUTHENTICATED' || error?.code === 'FORBIDDEN') {
    errorCategory = 'AUTH_ERROR';
  } else if (error?.code === 'GRAPHQL_PARSE_FAILED' || error?.code === 'GRAPHQL_VALIDATION_FAILED' || error?.errors?.length > 0) {
    errorCategory = 'GRAPHQL_ERROR';
  } else if (status >= 500) {
    errorCategory = 'SERVER_ERROR';
  } else if (message.includes('Cannot read properties') || message.includes('undefined')) {
    errorCategory = 'SCHEMA_ERROR';
  }


  const payload = {
    timestamp: new Date().toISOString(),
    feature: feature || 'General',
    operation: operation || 'unknown',
    errorCategory,
    status: status || null,
    errorMessage: message.substring(0, 150),
    fallbackEndpoint: fallbackEndpoint || 'REST',
  };

  if (process.env.NODE_ENV !== 'production') {
    console.warn(`[GraphQL Fallback][${payload.feature}][${payload.operation}] → Falling back to ${payload.fallbackEndpoint}`, payload);
  }
  return payload;
}

/* ─────────────────────────────────────────────────────────────────────────────

   NORMALIZERS / ADAPTERS (Zero UI rewrite — Maps GraphQL to component shapes)
───────────────────────────────────────────────────────────────────────────── */

export function normalizeGraphQLUser(user) {
  if (!user) return null;
  const name = user.name || user.displayName || user.username || '';
  const avatar = resolveCdnUrl(user.avatarUrl || user.profilePicture || user.avatar_url || user.profile_picture || null);
  const banner = resolveCdnUrl(user.bannerUrl || user.banner_url || user.cover_banner_url || null);
  const rawAccountType = String(user.accountType || user.account_type || 'student').toLowerCase();

  return {
    id: user.id,
    name,
    displayName: user.displayName || name,
    username: user.username || '',
    email: user.email || '',
    role: user.role || 'student',
    avatar_url: avatar,
    avatarUrl: avatar,
    profile_picture: avatar,
    profilePicture: avatar,
    banner_url: banner,
    bannerUrl: banner,
    cover_banner_url: banner,
    bio: user.bio || '',
    headline: user.headline || '',
    location: user.location || '',
    github_username: user.githubUsername || user.github_username || '',
    githubUsername: user.githubUsername || user.github_username || '',
    website_url: user.websiteUrl || user.website_url || '',
    websiteUrl: user.websiteUrl || user.website_url || '',
    social_links: user.socialLinks || user.social_links || {},
    socialLinks: user.socialLinks || user.social_links || {},
    tech_interests: user.techInterests || user.tech_interests || [],
    techInterests: user.techInterests || user.tech_interests || [],
    account_type: rawAccountType,
    accountType: rawAccountType,
    is_private: Boolean(user.isPrivate ?? user.is_private),
    isPrivate: Boolean(user.isPrivate ?? user.is_private),
    is_verified: Boolean(user.isVerified ?? user.is_verified),
    isVerified: Boolean(user.isVerified ?? user.is_verified),
    is_active: Boolean(user.isActive ?? user.is_active ?? true),
    isActive: Boolean(user.isActive ?? user.is_active ?? true),
    is_following: Boolean(user.isFollowing ?? user.is_following),
    isFollowing: Boolean(user.isFollowing ?? user.is_following),
    is_followed_by: Boolean(user.isFollowedBy ?? user.is_followed_by),
    isFollowedBy: Boolean(user.isFollowedBy ?? user.is_followed_by),
    followers_count: Number(user.followersCount ?? user.followers_count ?? 0),
    followersCount: Number(user.followersCount ?? user.followers_count ?? 0),
    following_count: Number(user.followingCount ?? user.following_count ?? 0),
    followingCount: Number(user.followingCount ?? user.following_count ?? 0),
    post_count: Number(user.postCount ?? user.post_count ?? 0),
    postCount: Number(user.postCount ?? user.post_count ?? 0),
    settings: user.settings || {},
    dx_settings: user.dxSettings || user.dx_settings || {},
    dxSettings: user.dxSettings || user.dx_settings || {},
    onboarding_completed: Boolean(user.onboardingCompleted ?? user.onboarding_completed ?? true),
    onboardingCompleted: Boolean(user.onboardingCompleted ?? user.onboarding_completed ?? true),
    onboarding_step: Number(user.onboardingStep ?? user.onboarding_step ?? 1),
    onboardingStep: Number(user.onboardingStep ?? user.onboarding_step ?? 1),
    education: Array.isArray(user.education)
      ? user.education.map(edu => ({
          ...edu,
          school: edu.school || edu.institution || '',
          institution: edu.school || edu.institution || '',
          degree: edu.degree || '',
          field_of_study: edu.fieldOfStudy || edu.field_of_study || '',
          fieldOfStudy: edu.fieldOfStudy || edu.field_of_study || '',
          start_month: edu.startMonth || edu.start_month || '',
          startMonth: edu.startMonth || edu.start_month || '',
          start_year: edu.startYear || edu.start_year || '',
          startYear: edu.startYear || edu.start_year || '',
          end_month: edu.endMonth || edu.end_month || '',
          endMonth: edu.endMonth || edu.end_month || '',
          end_year: edu.endYear || edu.end_year || '',
          endYear: edu.endYear || edu.end_year || '',
          currently_attending: Boolean(edu.currentlyAttending ?? edu.currently_attending),
          currentlyAttending: Boolean(edu.currentlyAttending ?? edu.currently_attending),
          grade: edu.grade || null,
          description: edu.description || null,
        }))
      : [],
    certifications: Array.isArray(user.certifications)
      ? user.certifications.map(cert => ({
          ...cert,
          name: cert.name || '',
          issuer: cert.issuer || cert.issuingOrg || cert.issuing_org || '',
          issuing_org: cert.issuer || cert.issuingOrg || cert.issuing_org || '',
          issuingOrg: cert.issuer || cert.issuingOrg || cert.issuing_org || '',
          issue_month: cert.issueMonth || cert.issue_month || '',
          issueMonth: cert.issueMonth || cert.issue_month || '',
          issue_year: cert.issueYear || cert.issue_year || '',
          issueYear: cert.issueYear || cert.issue_year || '',
          credential_id: cert.credentialId || cert.credential_id || null,
          credentialId: cert.credentialId || cert.credential_id || null,
          credential_url: cert.credentialUrl || cert.credential_url || null,
          credentialUrl: cert.credentialUrl || cert.credential_url || null,
        }))
      : [],
    created_at: user.createdAt || user.created_at || null,
    createdAt: user.createdAt || user.created_at || null,
    last_active_at: user.lastActiveAt || user.last_active_at || null,
    lastActiveAt: user.lastActiveAt || user.last_active_at || null,
  };
}

export function normalizeGraphQLVideo(node) {
  if (!node) return null;
  const creator = node.creator ? normalizeGraphQLUser(node.creator) : null;
  const isLiked = Boolean(node.viewerContext?.isLiked);
  const isSaved = Boolean(node.viewerContext?.isSaved);
  const creatorIsFollowing = Boolean(node.creator?.isFollowing || node.viewerContext?.creatorIsFollowing);
  const videoUrl = resolveCdnUrl(node.videoUrl || node.video_url || node.sourceUrl || node.source_url || '');
  const thumbnailUrl = resolveCdnUrl(node.thumbnailUrl || node.thumbnail_url || null);

  return {
    id: node.id,
    title: node.title || '',
    description: node.description || '',
    video_url: videoUrl,
    videoUrl: videoUrl,
    thumbnail_url: thumbnailUrl,
    thumbnailUrl: thumbnailUrl,
    duration: Number(node.duration || 0),
    duration_formatted: node.durationFormatted || node.duration_formatted || '0:00',
    durationFormatted: node.durationFormatted || node.duration_formatted || '0:00',
    views: Number(node.views || 0),
    views_formatted: node.viewsFormatted || node.views_formatted || '0',
    viewsFormatted: node.viewsFormatted || node.views_formatted || '0',
    likes_count: Number(node.likesCount ?? node.likes_count ?? 0),
    likesCount: Number(node.likesCount ?? node.likes_count ?? 0),
    likes_formatted: node.likesFormatted || node.likes_formatted || '0',
    likesFormatted: node.likesFormatted || node.likes_formatted || '0',
    comments_count: Number(node.commentsCount ?? node.comments_count ?? 0),
    commentsCount: Number(node.commentsCount ?? node.comments_count ?? 0),
    content_type: node.contentType || node.content_type || 'long',
    contentType: node.contentType || node.content_type || 'long',
    category: node.category || null,
    tags: node.tags || [],
    difficulty: node.difficulty || null,
    learning_outcomes: node.learningOutcomes || node.learning_outcomes || [],
    learningOutcomes: node.learningOutcomes || node.learning_outcomes || [],
    resource_links: node.resourceLinks || node.resource_links || [],
    resourceLinks: node.resourceLinks || node.resource_links || [],
    source_platform: node.sourcePlatform || node.source_platform || null,
    sourcePlatform: node.sourcePlatform || node.source_platform || null,
    source_url: node.sourceUrl || node.source_url || null,
    sourceUrl: node.sourceUrl || node.source_url || null,
    original_creator_name: node.originalCreatorName || node.original_creator_name || null,
    originalCreatorName: node.originalCreatorName || node.original_creator_name || null,
    original_creator_handle: node.originalCreatorHandle || node.original_creator_handle || null,
    originalCreatorHandle: node.originalCreatorHandle || node.original_creator_handle || null,
    original_creator_url: node.originalCreatorUrl || node.original_creator_url || null,
    originalCreatorUrl: node.originalCreatorUrl || node.original_creator_url || null,
    created_at: node.createdAt || node.created_at,
    createdAt: node.createdAt || node.created_at,
    user_id: creator?.id || node.creator_id,
    creator_id: creator?.id || node.creator_id,
    creator_name: creator?.name || node.creator_name,
    creator_username: creator?.username || node.creator_username,
    creator_avatar: creator?.avatar_url || node.creator_avatar,
    creator_avatar_url: creator?.avatar_url || node.creator_avatar,
    creator_verified: Boolean(creator?.is_verified),
    creator_is_following: creatorIsFollowing,
    viewer_liked: isLiked,
    viewer_saved: isSaved,
    status: node.status || 'published',
    moderation_status: node.moderation_status || 'approved',
    creator,
    viewerContext: {
      isLiked,
      isSaved,
      creatorIsFollowing,
    },
  };
}

export function normalizeGraphQLVideoComment(c) {
  if (!c) return null;
  const author = c.author ? normalizeGraphQLUser(c.author) : null;
  return {
    id: c.id,
    video_id: c.videoId || c.video_id,
    videoId: c.videoId || c.video_id,
    parent_id: c.parentId || c.parent_id || null,
    parentId: c.parentId || c.parent_id || null,
    text: c.text || c.body || '',
    body: c.text || c.body || '',
    likes_count: Number(c.likesCount ?? c.likes_count ?? 0),
    likesCount: Number(c.likesCount ?? c.likes_count ?? 0),
    reply_count: Number(c.replyCount ?? c.reply_count ?? 0),
    replyCount: Number(c.replyCount ?? c.reply_count ?? 0),
    viewer_liked: Boolean(c.isLiked ?? c.viewer_liked),
    is_liked: Boolean(c.isLiked ?? c.viewer_liked),
    isLiked: Boolean(c.isLiked ?? c.viewer_liked),
    created_at: c.createdAt || c.created_at,
    createdAt: c.createdAt || c.created_at,
    user_id: author?.id || c.user_id,
    author_name: author?.name || 'Anonymous',
    author_username: author?.username || 'anonymous',
    author_avatar: author?.avatar_url || null,
    user: author,
    replies: (c.replies || []).filter(Boolean).map(normalizeGraphQLVideoComment).filter(Boolean),
  };
}

export function normalizeGraphQLMessage(m) {
  if (!m) return null;
  let attachment = m.contentAttachment || m.content_attachment;
  if (typeof attachment === 'string') {
    try { attachment = JSON.parse(attachment); } catch (_) {}
  }
  const sender = m.sender ? normalizeGraphQLUser(m.sender) : null;
  return {
    id: m.id,
    conversation_id: m.conversationId || m.conversation_id,
    conversationId: m.conversationId || m.conversation_id,
    sender_id: m.senderId || m.sender_id || sender?.id,
    senderId: m.senderId || m.sender_id || sender?.id,
    body: m.body || '',
    type: m.type || 'text',
    content_attachment: attachment,
    contentAttachment: attachment,
    is_read: Boolean(m.isRead ?? m.is_read),
    isRead: Boolean(m.isRead ?? m.is_read),
    created_at: m.createdAt || m.created_at,
    createdAt: m.createdAt || m.created_at,
    sender: sender ? {
      id: sender.id,
      username: sender.username,
      name: sender.name || sender.displayName,
      avatar_url: sender.avatar_url || sender.avatarUrl,
    } : null,
  };
}

export function normalizeGraphQLConversation(c) {
  if (!c) return null;
  const other = c.otherUser ? normalizeGraphQLUser(c.otherUser) : (c.other_user ? normalizeGraphQLUser(c.other_user) : null);
  const otherId = other?.id || c.other_user_id;
  const otherUsername = other?.username || c.other_username || '';
  const otherName = other?.name || other?.displayName || c.other_name || otherUsername;
  const otherAvatar = other?.avatar_url || other?.avatarUrl || c.other_avatar || null;
  const isVerified = Boolean(other?.is_verified ?? other?.isVerified ?? c.is_verified);
  const isActive = Boolean(other?.is_active ?? other?.isActive ?? c.is_active);

  const lastMsg = c.lastMessage ? normalizeGraphQLMessage(c.lastMessage) : null;

  return {
    id: c.id,
    conversation_id: c.id,
    other_user_id: otherId,
    other_username: otherUsername,
    other_name: otherName,
    other_avatar: otherAvatar,
    is_verified: isVerified,
    is_active: isActive,
    other_user: other ? {
      id: other.id,
      username: other.username,
      name: otherName,
      displayName: otherName,
      avatar_url: otherAvatar,
      avatarUrl: otherAvatar,
      is_verified: isVerified,
      isVerified: isVerified,
      is_active: isActive,
      isActive: isActive,
      bio: other.bio || '',
    } : null,
    last_message: lastMsg?.body || c.last_message || '',
    last_message_type: lastMsg?.type || c.last_message_type || 'text',
    last_message_at: lastMsg?.created_at || c.last_message_at || c.updatedAt || c.updated_at || c.createdAt || c.created_at,
    last_sender_id: lastMsg?.sender_id || c.last_sender_id,
    unread_count: Number(c.unreadCount ?? c.unread_count ?? 0),
    is_blocked: Boolean(c.isBlocked ?? c.is_blocked),
    created_at: c.createdAt || c.created_at,
    updated_at: c.updatedAt || c.updated_at,
  };
}

export function normalizeGraphQLMessageRequest(mr) {
  if (!mr) return null;
  const fromUser = mr.fromUser ? normalizeGraphQLUser(mr.fromUser) : null;
  return {
    id: mr.id,
    from_user_id: fromUser?.id || mr.from_user_id,
    fromUserId: fromUser?.id || mr.from_user_id,
    body: mr.body || '',
    status: mr.status || 'pending',
    created_at: mr.createdAt || mr.created_at,
    createdAt: mr.createdAt || mr.created_at,
    from_user: fromUser ? {
      id: fromUser.id,
      username: fromUser.username,
      name: fromUser.name || fromUser.displayName,
      displayName: fromUser.displayName || fromUser.name,
      avatar_url: fromUser.avatar_url || fromUser.avatarUrl,
      avatarUrl: fromUser.avatarUrl || fromUser.avatar_url,
      bio: fromUser.bio || '',
      is_verified: fromUser.is_verified || false,
    } : null,
  };
}

export function normalizeGraphQLPost(node) {
  if (!node) return null;
  const creator = node.creator ? normalizeGraphQLUser(node.creator) : null;
  return {
    id: node.id,
    title: node.title || '',
    slug: node.slug || '',
    type: node.type || 'post',
    description: node.description || '',
    caption: node.description || '',
    content: node.description || '',
    thumbnail_url: resolveCdnUrl(node.thumbnailUrl || node.thumbnail_url || null),
    video_url: resolveCdnUrl(node.videoUrl || node.video_url || null),
    videoUrl: resolveCdnUrl(node.videoUrl || node.video_url || null),
    aspect_ratio: node.aspectRatio || node.aspect_ratio || null,
    dominant_color: node.dominantColor || node.dominant_color || '#0e0e0e',
    clap_count: Number(node.clapCount ?? node.clap_count ?? 0),
    view_count: Number(node.viewCount ?? node.view_count ?? 0),
    comment_count: Number(node.commentCount ?? node.comment_count ?? 0),
    created_at: node.createdAt || node.created_at,
    updated_at: node.updatedAt || node.updated_at,
    difficulty: node.difficulty || null,
    language: node.language || null,
    price: node.price || null,
    price_amount: node.priceAmount != null ? Number(node.priceAmount) : null,
    tags: node.tags || [],
    source_link: node.sourceLink || node.source_link || null,
    github_repo_url: node.githubRepoUrl || node.github_repo_url || null,
    source_platform: node.sourcePlatform || node.source_platform || null,
    original_creator_handle: node.originalCreatorHandle || node.original_creator_handle || null,
    original_creator_name: node.originalCreatorName || node.original_creator_name || null,
    creator_id: creator?.id || node.creator_id,
    creator_name: creator?.name || node.creator_name,
    creator_username: creator?.username || node.creator_username,
    creator_avatar: creator?.avatar_url || node.creator_avatar,
    creator_avatar_url: creator?.avatar_url || node.creator_avatar,
    creator_bio: creator?.bio || '',
    creator_account_type: creator?.account_type || creator?.accountType || '',
    creator_is_verified: Boolean(creator?.is_verified ?? creator?.isVerified),
    is_following: Boolean(creator?.is_following || node.is_following),
    is_clapped: Boolean(node.viewerContext?.isClapped ?? node.is_clapped),
    is_saved: Boolean(node.viewerContext?.isSaved ?? node.is_saved),
    code_snippet: node.codeSnippet || node.code_snippet || null,
    code_language: node.codeLanguage || node.code_language || null,
    code_title: node.codeTitle || node.code_title || null,
    duration: node.duration || null,
    duration_formatted: node.durationFormatted || node.duration_formatted || null,
    status: node.status || null,
    creator,
    media: (node.media || []).filter(Boolean).map(m => {
      const rawUrl = typeof m === 'string' ? m : (m.mediaUrl || m.media_url || m.storageUrl || m.storage_url || m.url || m.fileUrl || m.path || '');
      const cdnUrl = resolveCdnUrl(rawUrl);
      return {
        id: m.id || (typeof m === 'object' ? m._id : undefined),
        media_url: cdnUrl,
        storage_url: cdnUrl,
        url: cdnUrl,
        media_type: m.mediaType || m.media_type || (m.fileType?.startsWith('video/') || m.file_type?.startsWith('video/') ? 'video' : 'image'),
        aspect_ratio: m.aspectRatio || m.aspect_ratio || null,
        sort_order: Number(m.sortOrder ?? m.sort_order ?? 0),
        width: m.width || null,
        height: m.height || null,
      };
    }).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)),
    media_urls: (node.mediaUrls || node.media_urls || []).map(resolveCdnUrl),
    media_items: (node.mediaItems || node.media_items || []).map(item => (
      typeof item === 'string'
        ? resolveCdnUrl(item)
        : (item && typeof item === 'object'
          ? { ...item, url: resolveCdnUrl(item.url || item.storage_url), storage_url: resolveCdnUrl(item.storage_url || item.url) }
          : item)
    )),
    images: (node.images || []).map(resolveCdnUrl),
    attachments: (node.attachments || []).map(resolveCdnUrl),
    files: (node.files || []).filter(Boolean).map(f => {
      const rawFileUrl = typeof f === 'string' ? f : (f.storageUrl || f.storage_url || f.mediaUrl || f.media_url || f.url || f.fileUrl || f.path || '');
      const fileUrl = resolveCdnUrl(rawFileUrl);
      return {
        id: f.id || (typeof f === 'object' ? f._id : undefined),
        file_name: f.fileName || f.file_name || '',
        file_size: Number(f.fileSize ?? f.file_size ?? 0),
        file_type: f.fileType || f.file_type || '',
        storage_url: fileUrl,
        url: fileUrl,
        media_url: fileUrl,
      };
    }),
  };
}

export function normalizeGraphQLStoryGroup(group) {
  if (!group) return null;
  return {
    id: group.id,
    name: group.name || '',
    username: group.username || '',
    avatar_url: resolveCdnUrl(group.avatarUrl || null),
    user_avatar: resolveCdnUrl(group.avatarUrl || null),
    is_own: Boolean(group.isOwn),
    stories: (group.stories || []).filter(Boolean).map(s => {
      const storyUrl = resolveCdnUrl(s.mediaUrl || s.media_url || '');
      return {
        id: s.id,
        media_url: storyUrl,
        content_url: storyUrl,
        url: storyUrl,
        type: s.type || 'image',
        caption: s.caption || '',
        created_at: s.createdAt || s.created_at,
        expires_at: s.expiresAt || s.expires_at,
        shared_content_type: s.sharedContentType || s.shared_content_type || null,
        shared_content_id: s.sharedContentId || s.shared_content_id || null,
        shared_content: (s.sharedContent || s.shared_content) ? {
          ...(s.sharedContent || s.shared_content),
          thumbnail_url: resolveCdnUrl((s.sharedContent || s.shared_content).thumbnail_url || (s.sharedContent || s.shared_content).thumbnailUrl || null),
        } : null,
      };
    }),
  };
}

export function normalizeGraphQLComment(c) {
  if (!c) return null;
  return {
    id: c.id,
    post_id: c.postId,
    parent_id: c.parentId,
    body: c.body,
    text: c.body,
    likes_count: c.likesCount,
    reply_count: c.replyCount,
    created_at: c.createdAt,
    user: c.user ? normalizeGraphQLUser(c.user) : null,
  };
}

/* ─────────────────────────────────────────────────────────────────────────────
   GRAPHQL QUERY & MUTATION DOCUMENTS
───────────────────────────────────────────────────────────────────────────── */

export const FEED_QUERY = `#graphql
  query GetFeed($first: Int, $after: String, $filter: PostFilterInput) {
    feed(first: $first, after: $after, filter: $filter) {
      edges {
        cursor
        node {
          id
          title
          slug
          type
          difficulty
          language
          description
          price
          priceAmount
          tags
          thumbnailUrl
          videoUrl
          dominantColor
          aspectRatio
          githubRepoUrl
          sourceLink
          sourcePlatform
          originalCreatorHandle
          originalCreatorName
          clapCount
          viewCount
          commentCount
          createdAt
          updatedAt
          creator {
            id
            name
            username
            avatarUrl
            bio
            accountType
            isVerified
            isFollowing
          }
          viewerContext {
            isClapped
            isSaved
          }
          media {
            id
            mediaUrl
            mediaType
            aspectRatio
            sortOrder
            width
            height
          }
          files {
            id
            fileName
            fileSize
            fileType
            storageUrl
          }
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
    }
  }
`;

export const GET_POST_BY_ID_QUERY = `#graphql
  query GetPostById($id: ID!) {
    post(id: $id) {
      id
      title
      slug
      type
      difficulty
      language
      description
      price
      priceAmount
      tags
      thumbnailUrl
      videoUrl
      dominantColor
      aspectRatio
      githubRepoUrl
      sourceLink
      sourcePlatform
      originalCreatorHandle
      originalCreatorName
      clapCount
      viewCount
      commentCount
      createdAt
      updatedAt
      creator {
        id
        name
        username
        avatarUrl
        bio
        accountType
        isVerified
        isFollowing
      }
      viewerContext {
        isClapped
        isSaved
      }
      media {
        id
        mediaUrl
        mediaType
        aspectRatio
        sortOrder
      }
      files {
        id
        fileName
        fileSize
        fileType
        storageUrl
      }
    }
  }
`;

export const GET_POST_BY_SLUG_QUERY = `#graphql
  query GetPostBySlug($slug: String!) {
    postBySlug(slug: $slug) {
      id
      title
      slug
      type
      difficulty
      language
      description
      price
      priceAmount
      tags
      thumbnailUrl
      videoUrl
      dominantColor
      aspectRatio
      githubRepoUrl
      sourceLink
      sourcePlatform
      originalCreatorHandle
      originalCreatorName
      clapCount
      viewCount
      commentCount
      createdAt
      updatedAt
      creator {
        id
        name
        username
        avatarUrl
        bio
        accountType
        isVerified
        isFollowing
      }
      viewerContext {
        isClapped
        isSaved
      }
      media {
        id
        mediaUrl
        mediaType
        aspectRatio
        sortOrder
      }
      files {
        id
        fileName
        fileSize
        fileType
        storageUrl
      }
    }
  }
`;

export const DIRECT_POST_QUERY = GET_POST_BY_ID_QUERY;


export const STORIES_QUERY = `#graphql
  query GetStories {
    stories {
      id
      name
      username
      avatarUrl
      isOwn
      stories {
        id
        mediaUrl
        type
        caption
        sharedContentType
        sharedContentId
        createdAt
        expiresAt
      }
    }
  }
`;

export const SEARCH_QUERY = `#graphql
  query SearchExplore($query: String!, $limit: Int, $offset: Int) {
    search(query: $query, limit: $limit, offset: $offset) {
      topProfileCard {
        user {
          id
          name
          username
          avatarUrl
          bio
          accountType
          isPrivate
          isFollowing
          followersCount
          followingCount
          isVerified
          postCount
        }
        mutualFollowers {
          id
          name
          username
          avatarUrl
        }
        recentPosts {
          id
          title
          slug
          type
          thumbnailUrl
          viewCount
          clapCount
          createdAt
        }
      }
      sections {
        type
        items
        hasMore
        total
        maxScore
      }
    }
  }
`;

export const SEARCH_SECTION_QUERY = `#graphql
  query SearchSection($query: String = "", $type: SearchSectionType!, $limit: Int, $offset: Int) {
    searchSection(query: $query, type: $type, limit: $limit, offset: $offset) {
      type
      items
      hasMore
      total
      maxScore
    }
  }
`;

export const SEARCH_SUGGESTIONS_QUERY = `#graphql
  query SearchSuggestions($query: String!) {
    searchSuggestions(query: $query) {
      value
      label
      logo
    }
  }
`;

export const SEARCH_CREATORS_QUERY = `#graphql
  query SearchCreators($query: String, $accountType: AccountType, $limit: Int) {
    searchCreators(query: $query, accountType: $accountType, limit: $limit) {
      id
      name
      username
      avatarUrl
      bio
      accountType
      isPrivate
      isFollowing
      followersCount
      followingCount
      isVerified
      postCount
    }
  }
`;

export const SUGGESTED_CREATORS_QUERY = SEARCH_CREATORS_QUERY;

export const SHORTS_QUERY = `#graphql
  query GetShorts($category: String, $first: Int, $after: String) {
    shorts(category: $category, first: $first, after: $after) {
      edges {
        cursor
        node {
          id
          title
          description
          videoUrl
          thumbnailUrl
          duration
          durationFormatted
          views
          viewsFormatted
          likesCount
          likesFormatted
          commentsCount
          contentType
          category
          tags
          difficulty
          learningOutcomes
          resourceLinks
          sourcePlatform
          sourceUrl
          originalCreatorName
          originalCreatorHandle
          originalCreatorUrl
          createdAt
          creator {
            id
            name
            username
            avatarUrl
            isFollowing
            isVerified
          }
          viewerContext {
            isLiked
            isSaved
            creatorIsFollowing
          }
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
    }
  }
`;

export const VIDEOS_QUERY = `#graphql
  query GetVideos($filter: VideoFilterInput, $first: Int, $after: String) {
    videos(filter: $filter, first: $first, after: $after) {
      edges {
        cursor
        node {
          id
          title
          description
          videoUrl
          thumbnailUrl
          duration
          durationFormatted
          views
          viewsFormatted
          likesCount
          likesFormatted
          commentsCount
          contentType
          category
          tags
          difficulty
          learningOutcomes
          resourceLinks
          sourcePlatform
          sourceUrl
          originalCreatorName
          originalCreatorHandle
          originalCreatorUrl
          createdAt
          creator {
            id
            name
            username
            avatarUrl
            isFollowing
            isVerified
          }
          viewerContext {
            isLiked
            isSaved
            creatorIsFollowing
          }
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
    }
  }
`;

export const VIDEO_QUERY = `#graphql
  query GetVideo($id: ID!) {
    video(id: $id) {
      id
      title
      description
      videoUrl
      thumbnailUrl
      duration
      durationFormatted
      views
      viewsFormatted
      likesCount
      likesFormatted
      commentsCount
      contentType
      category
      tags
      difficulty
      learningOutcomes
      resourceLinks
      sourcePlatform
      sourceUrl
      originalCreatorName
      originalCreatorHandle
      originalCreatorUrl
      createdAt
      creator {
        id
        name
        username
        avatarUrl
        isFollowing
        isVerified
      }
      viewerContext {
        isLiked
        isSaved
        creatorIsFollowing
      }
    }
  }
`;

export const RECOMMENDED_VIDEOS_QUERY = `#graphql
  query GetRecommendedVideos($videoId: ID, $category: String, $limit: Int) {
    recommendedVideos(videoId: $videoId, category: $category, limit: $limit) {
      id
      title
      description
      videoUrl
      thumbnailUrl
      duration
      durationFormatted
      views
      viewsFormatted
      likesCount
      likesFormatted
      commentsCount
      contentType
      category
      tags
      difficulty
      sourcePlatform
      sourceUrl
      originalCreatorName
      originalCreatorHandle
      originalCreatorUrl
      createdAt
      creator {
        id
        name
        username
        avatarUrl
        isFollowing
        isVerified
      }
      viewerContext {
        isLiked
        isSaved
        creatorIsFollowing
      }
    }
  }
`;

export const VIDEO_COMMENTS_QUERY = `#graphql
  query GetVideoComments($videoId: ID!, $limit: Int, $offset: Int) {
    videoComments(videoId: $videoId, limit: $limit, offset: $offset) {
      id
      videoId
      parentId
      text
      likesCount
      replyCount
      isLiked
      createdAt
      author {
        id
        name
        username
        avatarUrl
      }
      replies {
        id
        videoId
        parentId
        text
        likesCount
        replyCount
        isLiked
        createdAt
        author {
          id
          name
          username
          avatarUrl
        }
      }
    }
  }
`;

export const TOGGLE_VIDEO_LIKE_MUTATION = `#graphql
  mutation ToggleVideoLike($id: ID!) {
    toggleVideoLike(id: $id)
  }
`;

export const TOGGLE_VIDEO_SAVE_MUTATION = `#graphql
  mutation ToggleVideoSave($id: ID!) {
    toggleVideoSave(id: $id)
  }
`;

export const ADD_VIDEO_COMMENT_MUTATION = `#graphql
  mutation AddVideoComment($videoId: ID!, $input: VideoCommentInput!) {
    addVideoComment(videoId: $videoId, input: $input) {
      id
      videoId
      parentId
      text
      likesCount
      replyCount
      isLiked
      createdAt
      author {
        id
        name
        username
        avatarUrl
      }
    }
  }
`;

export const TOGGLE_VIDEO_COMMENT_LIKE_MUTATION = `#graphql
  mutation ToggleVideoCommentLike($commentId: ID!) {
    toggleVideoCommentLike(commentId: $commentId)
  }
`;

export const CLAP_POST_MUTATION = `#graphql
  mutation ClapPost($id: ID!) {
    clapPost(id: $id) {
      success
      message
    }
  }
`;

export const UNCLAP_POST_MUTATION = `#graphql
  mutation UnclapPost($id: ID!) {
    unclapPost(id: $id) {
      success
      message
    }
  }
`;

export const POST_COMMENTS_QUERY = `#graphql
  query GetPostComments($postId: ID!, $first: Int, $after: String) {
    postComments(postId: $postId, first: $first, after: $after) {
      edges {
        cursor
        node {
          id
          postId
          parentId
          body
          likesCount
          replyCount
          createdAt
          user {
            id
            name
            username
            avatarUrl
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export const ADD_POST_COMMENT_MUTATION = `#graphql
  mutation AddPostComment($postId: ID!, $input: CommentInput!) {
    addPostComment(postId: $postId, input: $input) {
      id
      postId
      parentId
      body
      likesCount
      replyCount
      createdAt
      user {
        id
        name
        username
        avatarUrl
      }
    }
  }
`;

export const DELETE_POST_COMMENT_MUTATION = `#graphql
  mutation DeletePostComment($postId: ID!, $commentId: ID!) {
    deletePostComment(postId: $postId, commentId: $commentId) {
      success
      message
    }
  }
`;

export const CREATE_STORY_MUTATION = `#graphql
  mutation CreateStory($input: CreateStoryInput!) {
    createStory(input: $input) {
      id
      mediaUrl
      type
      caption
      createdAt
      expiresAt
    }
  }
`;

export const DELETE_STORY_MUTATION = `#graphql
  mutation DeleteStory($id: ID!) {
    deleteStory(id: $id) {
      success
      message
    }
  }
`;

export const DIRECT_INBOX_QUERY = `#graphql
  query DirectInbox($since: String) {
    directInbox(since: $since) {
      id
      createdAt
      updatedAt
      unreadCount
      isBlocked
      otherUser {
        id
        username
        displayName
        name
        avatarUrl
        profilePicture
        isVerified
        isActive
      }
      lastMessage {
        id
        conversationId
        senderId
        body
        type
        contentAttachment
        isRead
        createdAt
      }
    }
  }
`;

export const DIRECT_REQUESTS_QUERY = `#graphql
  query DirectRequests {
    directRequests {
      id
      body
      status
      createdAt
      fromUser {
        id
        username
        displayName
        name
        avatarUrl
        profilePicture
        isVerified
        bio
      }
    }
  }
`;

export const DIRECT_CONVERSATION_QUERY = `#graphql
  query DirectConversation($id: ID!, $after: String, $before: String, $limit: Int) {
    conversation(id: $id, after: $after, before: $before, limit: $limit) {
      isBlocked
      conversation {
        id
        createdAt
        updatedAt
        unreadCount
        isBlocked
      }
      otherUser {
        id
        username
        displayName
        name
        avatarUrl
        profilePicture
        isVerified
        isActive
        bio
      }
      messages {
        id
        conversationId
        senderId
        body
        type
        contentAttachment
        isRead
        createdAt
        sender {
          id
          username
          displayName
          name
          avatarUrl
          profilePicture
        }
      }
    }
  }
`;

export const SEND_DIRECT_MESSAGE_MUTATION = `#graphql
  mutation SendDirectMessage($conversationId: ID!, $input: SendMessageInput!) {
    sendMessage(conversationId: $conversationId, input: $input) {
      id
      conversationId
      senderId
      body
      type
      contentAttachment
      isRead
      createdAt
      sender {
        id
        username
        displayName
        name
        avatarUrl
        profilePicture
      }
    }
  }
`;

export const START_DIRECT_MESSAGE_MUTATION = `#graphql
  mutation StartDirectMessage($input: StartDirectMessageInput!) {
    startDirectMessage(input: $input)
  }
`;

export const RESPOND_MESSAGE_REQUEST_MUTATION = `#graphql
  mutation RespondMessageRequest($requestId: ID!, $status: RequestStatus!) {
    respondMessageRequest(requestId: $requestId, status: $status) {
      success
      message
    }
  }
`;

export const DELETE_DIRECT_CONVERSATION_MUTATION = `#graphql
  mutation DeleteDirectConversation($conversationId: ID!) {
    deleteConversation(conversationId: $conversationId) {
      success
      message
    }
  }
`;


/* ─────────────────────────────────────────────────────────────────────────────
   TYPED FEED API FUNCTIONS (Exported for view components)
───────────────────────────────────────────────────────────────────────────── */

/**
 * Fetch feed posts with keyset cursor pagination & filter
 */
export async function getGraphQLFeed({ first = 5, after = null, filter = {} } = {}) {
  const cleanFilter = {};
  const safeFilter = filter || {};
  if (safeFilter.type && safeFilter.type !== 'all') cleanFilter.type = safeFilter.type;
  if (safeFilter.difficulty && safeFilter.difficulty !== 'all') cleanFilter.difficulty = safeFilter.difficulty;
  if (safeFilter.language && safeFilter.language !== 'all') cleanFilter.language = safeFilter.language;

  try {
    const data = await fetchGraphQL(FEED_QUERY, {
      first: Number(first) || 5,
      after: after || null,
      filter: Object.keys(cleanFilter).length > 0 ? cleanFilter : null,
    });

    const connection = data?.feed;
    const rawEdges = connection?.edges || [];
    const posts = rawEdges.map(edge => normalizeGraphQLPost(edge.node)).filter(Boolean);
    const pageInfo = connection?.pageInfo || { hasNextPage: false, endCursor: null };

    return {
      posts,
      next_cursor: pageInfo.hasNextPage ? pageInfo.endCursor : null,
      has_more: pageInfo.hasNextPage,
      end_cursor: pageInfo.endCursor,
      page_info: pageInfo,
    };
  } catch (err) {
    logGraphQLFallback({
      feature: 'Feed',
      operation: 'getGraphQLFeed',
      error: err,
      fallbackEndpoint: '/posts',
    });
    try {
      const params = { limit: Number(first) || 5 };
      if (after) params.cursor = after;
      if (cleanFilter.type) params.type = cleanFilter.type;
      if (cleanFilter.difficulty) params.difficulty = cleanFilter.difficulty;
      if (cleanFilter.language) params.language = cleanFilter.language;

      const res = await api.get('/posts', { params });
      const rawPosts = res.data?.posts || [];
      return {
        posts: rawPosts,
        next_cursor: res.data?.next_cursor || null,
        has_more: Boolean(res.data?.next_cursor),
        end_cursor: res.data?.next_cursor || null,
        page_info: { hasNextPage: Boolean(res.data?.next_cursor), endCursor: res.data?.next_cursor || null },
      };
    } catch {
      return {
        posts: [],
        next_cursor: null,
        has_more: false,
        end_cursor: null,
        page_info: { hasNextPage: false, endCursor: null },
      };
    }
  }
}

/**
 * Deep-fetch a single post by slug or ID
 */
export async function getGraphQLPostBySlugOrId(slugOrId) {
  if (!slugOrId) return null;
  let clean = String(slugOrId).trim();
  try { clean = decodeURIComponent(clean); } catch (_) {}
  clean = clean.replace(/^["']+|["']+$/g, '').trim();
  if (!clean) return null;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean);

  try {
    if (isUuid) {
      const data = await fetchGraphQL(GET_POST_BY_ID_QUERY, { id: clean });
      return normalizeGraphQLPost(data?.post);
    } else {
      const data = await fetchGraphQL(GET_POST_BY_SLUG_QUERY, { slug: clean });
      return normalizeGraphQLPost(data?.postBySlug);
    }
  } catch (err) {
    logGraphQLFallback({
      feature: 'Post',
      operation: 'getGraphQLPostBySlugOrId',
      error: err,
      fallbackEndpoint: `/posts/${clean}`,
    });
    try {
      const res = await api.get(`/posts/${clean}`);
      return res.data?.post || res.data || null;
    } catch {
      return null;
    }
  }
}

/**
 * Fetch active stories grouped by creator
 */
export async function getGraphQLStories() {
  try {
    const data = await fetchGraphQL(STORIES_QUERY);
    const rawGroups = data?.stories || [];
    return rawGroups.map(normalizeGraphQLStoryGroup).filter(Boolean);
  } catch (err) {
    logGraphQLFallback({
      feature: 'Stories',
      operation: 'getGraphQLStories',
      error: err,
      fallbackEndpoint: '/stories',
    });
    try {
      const res = await api.get('/stories');
      return res.data?.stories || res.data || [];
    } catch {
      return [];
    }
  }
}

export function normalizeGraphQLTopProfile(topProfileCard) {
  if (!topProfileCard || !topProfileCard.user) return null;
  const normalizedUser = normalizeGraphQLUser(topProfileCard.user);
  return {
    ...normalizedUser,
    user: normalizedUser,
    mutual_followers: (topProfileCard.mutualFollowers || []).map(normalizeGraphQLUser).filter(Boolean),
    recent_posts: (topProfileCard.recentPosts || []).map(p => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      type: p.type,
      thumbnail_url: p.thumbnailUrl,
      view_count: p.viewCount,
      clap_count: p.clapCount,
      created_at: p.createdAt,
    })),
  };
}

/* ─────────────────────────────────────────────────────────────────────────────
   TYPED FEED & EXPLORE API FUNCTIONS (Exported for view components)
───────────────────────────────────────────────────────────────────────────── */

/**
 * Search multimodal explore index (videos, shorts, articles, posts, notes, projects, people, topProfileCard)
 */
export async function getGraphQLSearch({ query, limit = 12, offset = 0 }) {
  if (!query || !query.trim()) {
    return { topProfileCard: null, sections: [] };
  }
  try {
    const data = await fetchGraphQL(SEARCH_QUERY, { query, limit, offset });
    return normalizeGraphQLSearchResults(data?.search);
  } catch (err) {
    logGraphQLFallback({
      feature: 'Search',
      operation: 'getGraphQLSearch',
      error: err,
      fallbackEndpoint: '/v2/search',
    });
    try {
      const v2Res = await api.post('/v2/search', {
        query: query.trim(),
        limit: Math.min(Number(limit) || 12, 50),
      });
      return mapSearchV2ResponseToLegacyResults(v2Res.data);
    } catch {
      try {
        const res = await api.get('/search', { params: { q: query, limit, offset } });
        return normalizeGraphQLSearchResults(res.data);
      } catch {
        return { topProfileCard: null, sections: [] };
      }
    }
  }
}

const VALID_SEARCH_SECTION_TYPES = new Set(['videos', 'shorts', 'articles', 'people', 'notes', 'posts', 'projects']);

/**
 * Fetch a specific search section with offset pagination
 */
export async function getGraphQLSearchSection({ query = '', type, limit = 12, offset = 0 }) {
  const normalizedType = String(type || '').toLowerCase();
  if (!VALID_SEARCH_SECTION_TYPES.has(normalizedType)) {
    return { type: normalizedType, items: [], hasMore: false, total: 0 };
  }
  const cleanQuery = typeof query === 'string' ? query : '';
  try {
    const data = await fetchGraphQL(SEARCH_SECTION_QUERY, { query: cleanQuery, type: normalizedType, limit, offset });
    return normalizeGraphQLSearchSection(data?.searchSection);
  } catch (err) {
    logGraphQLFallback({
      feature: 'Search',
      operation: 'getGraphQLSearchSection',
      error: err,
      fallbackEndpoint: cleanQuery.trim() ? '/v2/search' : `/search/section?type=${normalizedType}`,
    });
    if (cleanQuery.trim()) {
      try {
        const v2Res = await api.post('/v2/search', {
          query: cleanQuery.trim(),
          contentTypes: [normalizedType],
          limit: Math.min((Number(offset) || 0) + (Number(limit) || 12), 50),
        });
        const items = (v2Res.data?.items || []).map(mapSearchV2ItemToLegacy).filter(Boolean);
        const safeOffset = Math.max(Number(offset) || 0, 0);
        const safeLimit = Math.max(Number(limit) || 12, 1);
        const sliced = items.slice(safeOffset, safeOffset + safeLimit);
        return normalizeGraphQLSearchSection({
          type: normalizedType,
          items: sliced,
          hasMore: items.length > safeOffset + safeLimit || Boolean(v2Res.data?.pageInfo?.hasMore),
          total: items.length,
          maxScore: sliced.length > 0 ? 10 : 0,
        });
      } catch {
        // Continue to legacy section endpoint
      }
    }
    try {
      const res = await api.get('/search/section', {
        params: { type: normalizedType, q: cleanQuery, limit, offset },
      });
      return normalizeGraphQLSearchSection({ type: normalizedType, ...(res.data || {}) });
    } catch {
      return { type: normalizedType, items: [], hasMore: false, total: 0, maxScore: 0 };
    }
  }
}

/**
 * Fetch search auto-suggestions
 */
export async function getGraphQLSearchSuggestions(query) {
  if (!query || !query.trim()) return [];
  const cleanQ = query.trim();
  try {
    const data = await fetchGraphQL(SEARCH_SUGGESTIONS_QUERY, { query: cleanQ });
    const list = data?.searchSuggestions || [];
    if (list.length > 0) return list;
  } catch {
    // Fall through cleanly to Search v2 suggestions
  }
  try {
    const v2Res = await api.post('/v2/search/suggestions', { query: cleanQ, limit: 10 });
    const d = v2Res.data || {};
    const out = [];
    for (const c of d.creatorSuggestions || []) {
      const val = String(c.handle || '').replace(/^@/, '') || c.label;
      if (val) out.push({ value: val, label: c.handle ? `${c.label} (${c.handle})` : c.label, logo: c.avatarUrl || null });
    }
    for (const c of d.contentSuggestions || []) {
      if (c.label) out.push({ value: c.label, label: c.label, logo: c.thumbnailUrl || null });
    }
    for (const qItem of d.querySuggestions || []) {
      if (qItem.label) out.push({ value: qItem.value, label: qItem.label, logo: null });
    }
    if (out.length > 0) return out.slice(0, 10);
  } catch {
    // Fall through cleanly to legacy suggest endpoint
  }
  try {
    const res = await api.get(`/search/suggest?q=${encodeURIComponent(cleanQ)}`);
    return res.data || [];
  } catch {
    return [];
  }
}

/**
 * Fetch creator directory
 */
export async function getGraphQLSearchCreators({ query = null, accountType = null, limit = 24 } = {}) {
  const variables = { limit };
  if (query) variables.query = query;
  if (accountType && accountType !== 'all') variables.accountType = accountType;

  try {
    const data = await fetchGraphQL(SEARCH_CREATORS_QUERY, variables);
    const rawUsers = data?.searchCreators || [];
    return rawUsers.map(normalizeGraphQLUser).filter(Boolean);
  } catch (err) {
    logGraphQLFallback({
      feature: 'Creators',
      operation: 'getGraphQLSearchCreators',
      error: err,
      fallbackEndpoint: '/users/search',
    });
    if (query && String(query).trim()) {
      try {
        const v2Res = await api.post('/v2/search', {
          query: String(query).trim(),
          contentTypes: ['people'],
          limit: Math.min(Number(limit) || 24, 50),
        });
        const v2Users = (v2Res.data?.items || []).map(mapSearchV2ItemToLegacy).filter(Boolean);
        if (v2Users.length > 0) {
          return v2Users.map(normalizeGraphQLUser).filter(Boolean);
        }
      } catch {
        // Fall through cleanly to /users/search
      }
    }
    try {
      const params = { limit };
      if (query) params.q = query;
      const res = await api.get('/users/search', { params });
      return (res.data?.users || []).map(normalizeGraphQLUser).filter(Boolean);
    } catch {
      return [];
    }
  }
}

/**
 * Fetch suggested developers for feed rail & sidebar
 */
export async function getGraphQLSuggestedCreators(limit = 10) {
  return getGraphQLSearchCreators({ limit });
}

/**
 * Clap post mutation
 */
export async function clapGraphQLPost(postId) {
  const data = await fetchGraphQL(CLAP_POST_MUTATION, { id: postId });
  return data?.clapPost;
}

/**
 * Unclap post mutation
 */
export async function unclapGraphQLPost(postId) {
  const data = await fetchGraphQL(UNCLAP_POST_MUTATION, { id: postId });
  return data?.unclapPost;
}

/**
 * Fetch post comments
 */
export async function getGraphQLPostComments(postId, { first = 50, after = null } = {}) {
  const data = await fetchGraphQL(POST_COMMENTS_QUERY, { postId, first, after });
  const rawEdges = data?.postComments?.edges || [];
  const comments = rawEdges.map(edge => normalizeGraphQLComment(edge.node)).filter(Boolean);
  const pageInfo = data?.postComments?.pageInfo || { hasNextPage: false, endCursor: null };
  return {
    comments,
    pageInfo,
  };
}

/**
 * Add comment to post
 */
export async function addGraphQLPostComment(postId, { body, parentId = null }) {
  const data = await fetchGraphQL(ADD_POST_COMMENT_MUTATION, {
    postId,
    input: { body, parentId },
  });
  return normalizeGraphQLComment(data?.addPostComment);
}

/**
 * Delete post comment
 */
export async function deleteGraphQLPostComment(postId, commentId) {
  const data = await fetchGraphQL(DELETE_POST_COMMENT_MUTATION, { postId, commentId });
  return data?.deletePostComment;
}

/* ─────────────────────────────────────────────────────────────────────────────
   TYPED SHORTS & VIDEOS API FUNCTIONS (Exported for view components)
───────────────────────────────────────────────────────────────────────────── */

/**
 * Fetch shorts with cursor pagination & category filter
 */
export async function getGraphQLShorts({ category = null, first = 12, after = null } = {}) {
  const variables = { first };
  if (category && category !== 'All') variables.category = category;
  if (after) variables.after = after;

  try {
    const data = await fetchGraphQL(SHORTS_QUERY, variables);
    const connection = data?.shorts;
    const rawEdges = connection?.edges || [];
    const videos = rawEdges.map(e => normalizeGraphQLVideo(e.node)).filter(Boolean);
    const pageInfo = connection?.pageInfo || { hasNextPage: false, endCursor: null };

    return {
      videos,
      shorts: videos,
      cursor: pageInfo.hasNextPage ? pageInfo.endCursor : null,
      has_more: pageInfo.hasNextPage,
      hasMore: pageInfo.hasNextPage,
      pageInfo,
    };
  } catch (err) {
    logGraphQLFallback({
      feature: 'Shorts',
      operation: 'getGraphQLShorts',
      error: err,
      fallbackEndpoint: '/videos/shorts',
    });
    try {
      const params = { limit: first };
      if (category && category !== 'All') params.category = category;
      const res = await api.get('/videos/shorts', { params });
      const raw = res.data?.videos || [];
      return {
        videos: raw,
        shorts: raw,
        cursor: null,
        has_more: false,
        hasMore: false,
        pageInfo: { hasNextPage: false, endCursor: null },
      };
    } catch {
      return {
        videos: [],
        shorts: [],
        cursor: null,
        has_more: false,
        hasMore: false,
        pageInfo: { hasNextPage: false, endCursor: null },
      };
    }
  }
}

/**
 * Fetch videos with filter, search, and cursor/offset pagination
 */
export async function getGraphQLVideos({ filter = {}, first = 12, after = null } = {}) {
  const cleanFilter = {};
  const safeFilter = filter || {};
  if (safeFilter.category && safeFilter.category !== 'All') cleanFilter.category = safeFilter.category;
  if (safeFilter.difficulty && safeFilter.difficulty !== 'All') cleanFilter.difficulty = safeFilter.difficulty;
  if (safeFilter.search) cleanFilter.search = safeFilter.search;
  if (safeFilter.contentType) cleanFilter.contentType = safeFilter.contentType;
  if (safeFilter.content_type) cleanFilter.contentType = safeFilter.content_type;
  if (safeFilter.tag) cleanFilter.tag = safeFilter.tag;

  const variables = { first };
  if (Object.keys(cleanFilter).length > 0) variables.filter = cleanFilter;
  if (after) variables.after = after;

  try {
    const data = await fetchGraphQL(VIDEOS_QUERY, variables);
    const connection = data?.videos;
    const rawEdges = connection?.edges || [];
    const videos = rawEdges.map(e => normalizeGraphQLVideo(e.node)).filter(Boolean);
    const pageInfo = connection?.pageInfo || { hasNextPage: false, endCursor: null };

    return {
      videos,
      cursor: pageInfo.hasNextPage ? pageInfo.endCursor : null,
      has_more: pageInfo.hasNextPage,
      hasMore: pageInfo.hasNextPage,
      pageInfo,
    };
  } catch (err) {
    logGraphQLFallback({
      feature: 'Videos',
      operation: 'getGraphQLVideos',
      error: err,
      fallbackEndpoint: '/videos',
    });
    try {
      const params = { limit: first };
      if (safeFilter.category && safeFilter.category !== 'All') params.category = safeFilter.category;
      if (safeFilter.difficulty && safeFilter.difficulty !== 'All') params.difficulty = safeFilter.difficulty;
      if (safeFilter.search) params.search = safeFilter.search;
      if (safeFilter.contentType) params.content_type = safeFilter.contentType;
      if (safeFilter.content_type) params.content_type = safeFilter.content_type;

      const res = await api.get('/videos', { params });
      const raw = res.data?.videos || [];
      return {
        videos: raw,
        cursor: null,
        has_more: false,
        hasMore: false,
        pageInfo: { hasNextPage: false, endCursor: null },
      };
    } catch {
      return {
        videos: [],
        cursor: null,
        has_more: false,
        hasMore: false,
        pageInfo: { hasNextPage: false, endCursor: null },
      };
    }
  }
}

/**
 * Fetch a single video by ID
 */
export async function getGraphQLVideo(id) {
  if (!id) return null;
  try {
    const data = await fetchGraphQL(VIDEO_QUERY, { id });
    return normalizeGraphQLVideo(data?.video);
  } catch (err) {
    logGraphQLFallback({
      feature: 'Video',
      operation: 'getGraphQLVideo',
      error: err,
      fallbackEndpoint: `/videos/${id}`,
    });
    try {
      const res = await api.get(`/videos/${id}`);
      return res.data?.video || res.data || null;
    } catch {
      return null;
    }
  }
}

/**
 * Fetch recommended videos for a video or category
 */
export async function getGraphQLRecommendedVideos({ videoId = null, category = null, limit = 8 } = {}) {
  const variables = { limit };
  if (videoId) variables.videoId = videoId;
  if (category && category !== 'All') variables.category = category;

  const data = await fetchGraphQL(RECOMMENDED_VIDEOS_QUERY, variables);
  const rawList = data?.recommendedVideos || [];
  return rawList.map(normalizeGraphQLVideo).filter(Boolean);
}

/**
 * Fetch video comments
 */
export async function getGraphQLVideoComments(videoId, { limit = 50, offset = 0 } = {}) {
  if (!videoId) return { comments: [] };
  const data = await fetchGraphQL(VIDEO_COMMENTS_QUERY, { videoId, limit, offset });
  const rawComments = data?.videoComments || [];
  const comments = rawComments.map(normalizeGraphQLVideoComment).filter(Boolean);
  return {
    comments,
  };
}

/**
 * Toggle video like mutation
 */
export async function toggleGraphQLVideoLike(id) {
  const data = await fetchGraphQL(TOGGLE_VIDEO_LIKE_MUTATION, { id });
  return data?.toggleVideoLike;
}

/**
 * Toggle video save mutation
 */
export async function toggleGraphQLVideoSave(id) {
  const data = await fetchGraphQL(TOGGLE_VIDEO_SAVE_MUTATION, { id });
  return data?.toggleVideoSave;
}

/**
 * Add video comment
 */
export async function addGraphQLVideoComment(videoId, { text, parentId = null }) {
  const data = await fetchGraphQL(ADD_VIDEO_COMMENT_MUTATION, {
    videoId,
    input: { text, parentId },
  });
  return normalizeGraphQLVideoComment(data?.addVideoComment);
}

/**
 * Toggle video comment like
 */
export async function toggleGraphQLVideoCommentLike(commentId) {
  const data = await fetchGraphQL(TOGGLE_VIDEO_COMMENT_LIKE_MUTATION, { commentId });
  return data?.toggleVideoCommentLike;
}

/* ─────────────────────────────────────────────────────────────────────────────
   TYPED DIRECT MESSAGING API FUNCTIONS (Exported for DM view components)
───────────────────────────────────────────────────────────────────────────── */

/**
 * Fetch direct messaging inbox conversations
 */
export async function getGraphQLDirectInbox({ since = null } = {}) {
  // NOTE: despite the historical name this is the REST direct API
  // (GET /api/direct/inbox in Back-end/backend/routes/direct.js).
  // Errors are NOT swallowed into an empty inbox: callers already have
  // catch/fallback handling, and a failed load must not look like
  // "no conversations".
  const res = await api.get('/direct/inbox', {
    params: since ? { since } : undefined,
  });
  return res.data || { conversations: [] };
}

/**
 * Fetch pending direct message requests
 */
export async function getGraphQLDirectRequests() {
  const res = await api.get('/direct/requests');
  return res.data || { requests: [] };
}

/**
 * Fetch conversation details & messages
 */
export async function getGraphQLDirectConversation(id, { after = null, before = null, limit = 50 } = {}) {
  if (!id) return null;
  // Forward the pagination cursors the backend actually supports
  // (GET /api/direct/:conversationId?after&before&limit); they were
  // previously accepted here and silently dropped.
  const params = {};
  if (after) params.after = after;
  if (before) params.before = before;
  if (limit) params.limit = limit;
  const res = await api.get(`/direct/${id}`, { params });
  return res.data;
}

/**
 * Send a message inside a direct conversation
 */
export async function sendGraphQLDirectMessage(conversationId, { body, type = 'text', contentAttachment = null, linkPreview = null, replyTo = null }) {
  const payload = {
    body: body || '',
    type,
    content_attachment: contentAttachment || undefined,
    link_preview: linkPreview || undefined,
    reply_to: replyTo || undefined,
  };
  const res = await api.post(`/direct/${conversationId}`, payload);
  return res.data?.message;
}

/**
 * Start a new direct message conversation
 */
export async function startGraphQLDirectMessage({ toUsername, message, type = 'text', contentAttachment = null, linkPreview = null, replyTo = null }) {
  const payload = {
    to_username: toUsername,
    body: message || '',
    type,
    content_attachment: contentAttachment || undefined,
    link_preview: linkPreview || undefined,
    reply_to: replyTo || undefined,
  };
  // Backend route is POST /api/direct/new (routes/direct.js). The old
  // '/direct/start' path matched POST /direct/:conversationId with
  // conversationId='start' and always 404'd, so starting a new chat
  // from web (Network, ShareSheet, story reply) never worked.
  const res = await api.post('/direct/new', payload);
  return res.data;
}

/**
 * Respond to a message request (accept/decline)
 */
export async function respondGraphQLMessageRequest(requestId, status) {
  const res = await api.put(`/direct/requests/${requestId}`, { status });
  return res.data;
}

/**
 * Delete a direct conversation from inbox
 */
export async function deleteGraphQLDirectConversation(conversationId) {
  const res = await api.delete(`/direct/${conversationId}`);
  return res.data;
}

/* ─────────────────────────────────────────────────────────────────────────────
   AUTHENTICATION & BADGES GRAPHQL OPERATIONS
───────────────────────────────────────────────────────────────────────────── */

export const ME_QUERY = `#graphql
  query GetMe {
    me {
      id
      name
      displayName
      username
      email
      role
      avatarUrl
      profilePicture
      bannerUrl
      bio
      headline
      location
      githubUsername
      websiteUrl
      socialLinks
      techInterests
      accountType
      isPrivate
      isVerified
      followersCount
      followingCount
      postCount
      isFollowing
      isFollowedBy
      isActive
      lastActiveAt
      createdAt
      settings
      dxSettings
      onboardingCompleted
      onboardingStep
      education {
        id
        school
        degree
        fieldOfStudy
        startMonth
        startYear
        endMonth
        endYear
        currentlyAttending
        grade
        description
      }
      certifications {
        id
        name
        issuer
        issueMonth
        issueYear
        credentialId
        credentialUrl
      }
    }
  }
`;

export const UNREAD_BADGE_COUNTS_QUERY = `#graphql
  query GetUnreadBadgeCounts {
    unreadBadgeCounts {
      unreadNotifications
      unreadMessages
      pendingFollowRequests
      pendingMessageRequests
      totalUnread
    }
  }
`;

/**
 * Fetch authenticated current user profile via GraphQL
 */
export async function getGraphQLMe() {
  try {
    const data = await fetchGraphQL(ME_QUERY);
    return normalizeGraphQLUser(data?.me);
  } catch (err) {
    if (err?.code === 'UNAUTHENTICATED' || err?.extensions?.code === 'UNAUTHENTICATED' || err?.response?.status === 401) {
      throw err;
    }
    logGraphQLFallback({
      feature: 'Auth',
      operation: 'getGraphQLMe',
      error: err,
      fallbackEndpoint: '/auth/me',
    });
    try {
      const restRes = await api.get('/auth/me');
      return restRes.data?.user || restRes.data || null;
    } catch (restErr) {
      if (restErr?.response?.status === 401 || restErr?.response?.status === 503) {
        throw restErr;
      }
      return null;
    }
  }
}

/**
 * Fetch unread notification and message badge counts via GraphQL
 */
export async function getGraphQLUnreadBadgeCounts() {
  try {
    const data = await fetchGraphQL(UNREAD_BADGE_COUNTS_QUERY);
    const counts = data?.unreadBadgeCounts;
    if (!counts) return null;
    return {
      unread_notifications: counts.unreadNotifications ?? 0,
      unreadNotifications: counts.unreadNotifications ?? 0,
      unread_messages: counts.unreadMessages ?? 0,
      unreadMessages: counts.unreadMessages ?? 0,
      pending_follow_requests: counts.pendingFollowRequests ?? 0,
      pendingFollowRequests: counts.pendingFollowRequests ?? 0,
      pending_message_requests: counts.pendingMessageRequests ?? 0,
      pendingMessageRequests: counts.pendingMessageRequests ?? 0,
      total_unread: counts.totalUnread ?? 0,
      totalUnread: counts.totalUnread ?? 0,
    };
  } catch (err) {
    if (err?.code === 'UNAUTHENTICATED' || err?.extensions?.code === 'UNAUTHENTICATED' || err?.response?.status === 401) {
      return {
        unread_notifications: 0,
        unreadNotifications: 0,
        unread_messages: 0,
        unreadMessages: 0,
        pending_follow_requests: 0,
        pendingFollowRequests: 0,
        pending_message_requests: 0,
        pendingMessageRequests: 0,
        total_unread: 0,
        totalUnread: 0,
      };
    }
    logGraphQLFallback({
      feature: 'Badges',
      operation: 'getGraphQLUnreadBadgeCounts',
      error: err,
      fallbackEndpoint: '/activity/badge-counts',
    });
    try {
      const res = await api.get('/activity/badge-counts');
      const counts = res.data?.data || res.data || {};
      return {
        unread_notifications: counts.unread_notifications ?? counts.unreadNotifications ?? 0,
        unreadNotifications: counts.unread_notifications ?? counts.unreadNotifications ?? 0,
        unread_messages: counts.unread_messages ?? counts.unreadMessages ?? 0,
        unreadMessages: counts.unread_messages ?? counts.unreadMessages ?? 0,
        pending_follow_requests: counts.pending_follow_requests ?? counts.pendingFollowRequests ?? 0,
        pendingFollowRequests: counts.pending_follow_requests ?? counts.pendingFollowRequests ?? 0,
        pending_message_requests: counts.pending_message_requests ?? counts.pendingMessageRequests ?? 0,
        pendingMessageRequests: counts.pending_message_requests ?? counts.pendingMessageRequests ?? 0,
        total_unread: counts.total_unread ?? counts.totalUnread ?? 0,
        totalUnread: counts.total_unread ?? counts.totalUnread ?? 0,
      };
    } catch (restErr) {
      return {
        unread_notifications: 0,
        unreadNotifications: 0,
        unread_messages: 0,
        unreadMessages: 0,
        pending_follow_requests: 0,
        pendingFollowRequests: 0,
        pending_message_requests: 0,
        pendingMessageRequests: 0,
        total_unread: 0,
        totalUnread: 0,
      };
    }
  }
}



