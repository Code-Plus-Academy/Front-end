'use client';
/**
 * StubPages â€” V4.0 V2
 *
 * ArticleDetail, ResourceDetail, CourseDetail:
 *   â†’ Now fetch from /api/articles/:slug (new cpa-content DB)
 *   → Now fetch from /api/articles/:slug (new cpa-content DB)
 *   → Renders via ArticlePage (block-based renderer)
 *
 * ActivityResolver, DevProfile, Followers, Following:
 *   → Unchanged from V1
 */

import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link, useLocation, Navigate } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import api from '../api/axios';
import PostDetail from './PostDetail';
import ArticlePage from './public/ArticlePage';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Lottie404Player from '../components/ui/Lottie404Player';
import LottieArticleLoader from '../components/ui/LottieArticleLoader';
import RemovedContentPage from '../components/ui/RemovedContentPage';

// ── Shared helpers ────────────────────────────────────────────────────────────────

function LoadingScreen() {
  return (
    <>
      <Helmet>
        <title>Loading... | FocusGram</title>
      </Helmet>
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LottieArticleLoader label="Loading article..." />
      </div>
    </>
  );
}

function RequiresAuthScreen({ nextUrl }) {
  return (
    <>
      <Helmet>
        <title>Authorization Required | FocusGram</title>
      </Helmet>
      <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
        <Lock size={40} color="var(--dim)" />
        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22 }}>This content requires an account</h2>
        <p style={{ color: 'var(--sub)', fontSize: 14 }}>Sign in to continue reading</p>
        <Link to={nextUrl || '/login'}>
          <button className="btn-primary" style={{ padding: '10px 28px' }}>Sign in to continue</button>
        </Link>
      </div>
    </>
  );
}

function NotFoundScreen() {
  return (
    <>
      <Helmet>
        <title>Page Not Found | FocusGram</title>
      </Helmet>
      <div style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, textAlign: 'center', padding: '30px 20px', boxSizing: 'border-box' }}>
        <Lottie404Player style={{ marginBottom: 8 }} />
        <h1 style={{ fontFamily: 'var(--font-display, sans-serif)', fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 800, color: 'var(--text)', margin: 0 }}>Page Not Found</h1>
        <p style={{ color: 'var(--sub)', fontSize: 'clamp(0.85rem, 1.2vw, 1rem)', maxWidth: 440, margin: 0, lineHeight: 1.6 }}>The page you are looking for might have been removed or is temporarily unavailable.</p>
        <Link to="/feed"><button className="btn-primary" style={{ padding: '10px 24px', borderRadius: 10, fontWeight: 700, marginTop: 8 }}>Go to Feed</button></Link>
      </div>
    </>
  );
}

// â”€â”€ ActivityResolver â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Unchanged â€” still resolves social posts via /api/posts/slug/:slug

export function ActivityResolver() {
  const location = useLocation();
  const ref = new URLSearchParams(location.search).get('ref');
  const [postId, setPostId] = useState(null);
  const [requiresAuth, setRequiresAuth] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const slug = location.pathname.replace(/^\/activity:/, '').split('/')[0];

  useEffect(() => {
    if (!slug) { setNotFound(true); return; }
    const refParam = ref ? `?ref=${ref}` : '';
    api.get(`/posts/slug/${slug}${refParam}`)
      .then(res => {
        const data = res.data;
        if (data.requires_auth) { setRequiresAuth(data.next); return; }
        if (data.post?.id) setPostId(data.post.id);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true));
  }, [slug, ref]);

  if (requiresAuth) return <RequiresAuthScreen nextUrl={requiresAuth} />;
  if (notFound) return <NotFoundScreen />;
  if (!postId) return <LoadingScreen />;
  return <PostDetail overrideId={postId} />;
}

// â”€â”€ New Article Resolver â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Fetches from /api/articles/:slug â†’ renders via ArticlePage (block renderer)

function ArticleSlugPage({ useUsername = false }) {
  const { slug, username } = useParams();
  const location = useLocation();
  const [article, setArticle] = useState(null);
  const [requiresAuth, setRequiresAuth] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const ref = new URLSearchParams(location.search).get('ref');

  useEffect(() => {
    const refParam = ref ? `?ref=${ref}` : '';

    // New articles API (cpa-content DB)
    const url = useUsername && username
      ? `/articles/by-user/${username}/${slug}${refParam}`
      : `/articles/${slug}${refParam}`;

    api.get(url)
      .then(res => {
        const data = res.data;

        if (data.requires_auth) {
          setRequiresAuth(data.next);
          return;
        }

        const art = data.article || data;
        if (art && art.title) {
          if (['removed', 'temporarily_removed', 'taken_down', 'suspended'].includes((art.moderation_status || '').toLowerCase()) || art.status === 'archived') {
            setIsRemoved(true);
          } else {
            setArticle(art);
          }
        } else {
          setNotFound(true);
        }
      })
      .catch(err => {
        if (err.response?.status === 404) setNotFound(true);
        else setNotFound(true);
      });
  }, [slug, username]);

  if (requiresAuth) return <RequiresAuthScreen nextUrl={requiresAuth} />;
  if (isRemoved)    return <RemovedContentPage title="Article Removed" message="This article was taken down or removed for violating community guidelines." backUrl="/explore" />;
  if (notFound)     return <NotFoundScreen />;
  if (!article)     return <LoadingScreen />;

  // Render block-based article page
  return <ArticlePage article={article} />;
}

// â”€â”€ Old social post pages (unchanged) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// ResourceDetail and CourseDetail still use old posts API
// until those content types are migrated to new article architecture

function SlugContentPage({ useUsername = false }) {
  const { slug, username } = useParams();
  const location = useLocation();
  const [postId, setPostId] = useState(null);
  const [requiresAuth, setRequiresAuth] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const ref = new URLSearchParams(location.search).get('ref');

  useEffect(() => {
    const refParam = ref ? `?ref=${ref}` : '';
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(slug || '');
    const url = useUsername && username
      ? `/posts/u/${username}/${slug}${refParam}`
      : (isUuid ? `/posts/${slug}${refParam}` : `/posts/slug/${slug}${refParam}`);

    api.get(url)
      .then(res => {
        const data = res.data;
        if (data.requires_auth) { setRequiresAuth(data.next); return; }
        const p = data.post || (data.id ? data : null);
        if (p) {
          if (['removed', 'temporarily_removed', 'taken_down', 'suspended'].includes((p.moderation_status || '').toLowerCase()) || p.status === 'archived') {
            setIsRemoved(true);
          } else {
            setPostId(p.id);
          }
        } else {
          setNotFound(true);
        }
      })
      .catch(err => {
        if (err.response?.status === 404) setNotFound(true);
        else setNotFound(true);
      });
  }, [slug, username, ref, useUsername]);

  if (requiresAuth) return <RequiresAuthScreen nextUrl={requiresAuth} />;
  if (isRemoved)    return <RemovedContentPage title="Content Removed" message="This content was taken down or removed for violating community guidelines." backUrl="/feed" />;
  if (notFound)     return <NotFoundScreen />;
  if (!postId)      return <LoadingScreen />;
  return <PostDetail overrideId={postId} />;
}

// â”€â”€ Exports â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

// Articles â†’ new block-based renderer
export const ArticleDetail       = () => <ArticleSlugPage />;
export const ArticleUserDetail   = () => <ArticleSlugPage useUsername />;

// Resources + Courses → still use old posts API for now
export const ResourceDetail      = () => <SlugContentPage />;
export const CourseDetail        = () => <SlugContentPage />;
export const ResourceUserDetail  = () => <SlugContentPage useUsername />;
export const CourseUserDetail    = () => <SlugContentPage useUsername />;

// ── Remaining stubs ────────────────────────────────────────────────────────
export function DevProfile() {
  const { username } = useParams();
  return <Navigate to={username ? `/u/${username}` : '/feed'} replace />;
}

function ConnectionsPage({ initialTab }) {
  const { username } = useParams();
  const { user: currentUser } = useAuth();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();
  const [tab, setTab] = useState(initialTab); // 'followers' or 'following'
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileUser, setProfileUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch target user profile so we can display their name in the header
  useEffect(() => {
    if (!username) return;
    api.get(`/users/${username}`)
      .then(res => setProfileUser(res.data.user))
      .catch(console.error);
  }, [username]);

  // Fetch connections based on active tab
  useEffect(() => {
    if (!username) return;
    setLoading(true);
    api.get(`/users/${username}/${tab}`)
      .then(res => {
        setUsers(res.data.users || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [username, tab]);

  const handleFollowToggle = async (targetUser, idx) => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    const isFollowing = targetUser.is_following;
    const updatedUsers = [...users];
    updatedUsers[idx] = { ...targetUser, is_following: !isFollowing };
    setUsers(updatedUsers);

    try {
      if (isFollowing) {
        await api.delete(`/users/${targetUser.username}/follow`);
      } else {
        await api.post(`/users/${targetUser.username}/follow`);
      }
    } catch (err) {
      // Revert on error
      updatedUsers[idx] = targetUser;
      setUsers(updatedUsers);
    }
  };

  const isOwner = currentUser && (currentUser.username === username || currentUser.id === profileUser?.id);

  const handleRemoveFollower = async (targetUser) => {
    if (!window.confirm(`Remove @${targetUser.username} as a follower?`)) return;
    const prevUsers = [...users];
    setUsers(users.filter(u => u.id !== targetUser.id));
    try {
      await api.delete(`/account/followers/${targetUser.id}`);
    } catch (err) {
      try {
        await api.delete(`/users/${username}/followers/${targetUser.id}`);
      } catch (err2) {
        setUsers(prevUsers);
        alert('Failed to remove follower');
      }
    }
  };

  const isDark = resolvedTheme === 'dark';
  const themeStyles = {
    bg: isDark ? '#080b10' : '#f4f6fa',
    card: isDark ? 'rgba(17, 24, 39, 0.75)' : 'rgba(255, 255, 255, 0.85)',
    border: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)',
    text: isDark ? '#f3f4f6' : '#1f2937',
    sub: isDark ? '#9ca3af' : '#6b7280',
    purple: '#8A2BFF',
    purpleDim: isDark ? 'rgba(138,43,255,0.15)' : 'rgba(138,43,255,0.08)',
    hoverBg: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
  };

  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="connections-page" style={{
      minHeight: 'calc(100vh - 64px)',
      background: themeStyles.bg,
      color: themeStyles.text,
      fontFamily: "'Inter', sans-serif",
      display: 'flex',
      justifyContent: 'center',
      transition: 'background 0.3s ease',
    }}>
      <style>{`
        .connections-page {
          box-sizing: border-box;
          width: 100%;
          /* Clear the fixed bottom nav (+ its raised centre button) and the
             device safe area so the last rows are never hidden behind it. */
          padding: 40px 16px calc(128px + env(safe-area-inset-bottom, 0px));
        }
        .connections-container {
          width: 100%;
          max-width: 560px;
          background: ${themeStyles.card};
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid ${themeStyles.border};
          border-radius: 24px;
          box-shadow: ${isDark ? '0 24px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)' : '0 20px 48px rgba(0,0,0,0.06)'};
          overflow: hidden;
          display: flex;
          flex-direction: column;
          animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .conn-header {
          display: flex;
          align-items: center;
          gap: 18px;
          padding: 22px 24px;
          border-bottom: 1px solid ${themeStyles.border};
        }
        .conn-back-btn {
          background: ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'};
          border: 1px solid ${themeStyles.border};
          color: ${themeStyles.text};
          cursor: pointer;
          width: 38px;
          height: 38px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .conn-back-btn:hover {
          background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'};
          transform: translateX(-2px);
        }
        .conn-title {
          font-family: 'Clash Display', sans-serif;
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -0.01em;
        }
        .conn-subtitle {
          font-size: 12.5px;
          color: ${themeStyles.sub};
          margin-top: 3px;
        }
        .conn-tabs {
          display: flex;
          background: ${isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.02)'};
          border-radius: 18px;
          margin: 16px 24px 8px;
          padding: 4px;
          border: 1px solid ${themeStyles.border};
          gap: 4px;
        }
        .conn-tab-btn {
          flex: 1;
          background: none;
          border: none;
          cursor: pointer;
          padding: 12px 14px;
          font-size: 13px;
          font-weight: 700;
          color: ${themeStyles.sub};
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          border-radius: 10px;
          font-family: 'Geist', sans-serif;
        }
        .conn-tab-btn:hover {
          color: ${themeStyles.text};
          background: ${isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'};
        }
        .conn-tab-btn.active {
          color: #ffffff;
          background: linear-gradient(90deg, #EC4899 0%, #8A2BFF 100%);
          box-shadow: 0 4px 14px rgba(236,72,153,0.35);
        }
        .conn-search {
          padding: 10px 24px 18px;
          border-bottom: 1px solid ${themeStyles.border};
        }
        .conn-search-input {
          box-sizing: border-box;
          width: 100%;
          background: ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'};
          border: 1px solid ${themeStyles.border};
          border-radius: 14px;
          padding: 10px 16px;
          color: ${themeStyles.text};
          outline: none;
          font-size: 13.5px;
          transition: all 0.25s ease;
        }
        .conn-search-input:focus {
          border-color: ${themeStyles.purple};
          background: ${isDark ? 'rgba(0,0,0,0.2)' : '#ffffff'};
          box-shadow: 0 0 0 3px ${themeStyles.purple}22;
        }
        .conn-list {
          overflow-y: auto;
          max-height: 52vh;
        }
        .conn-item {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: center;
          column-gap: 12px;
          box-sizing: border-box;
          width: 100%;
          padding: 12px 16px;
          border-bottom: 1px solid ${themeStyles.border};
          transition: all 0.25s ease;
        }
        .conn-item:hover {
          background: ${themeStyles.hoverBg};
        }
        .conn-item:last-child {
          border-bottom: none;
        }
        .conn-user-info {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          min-width: 0;
        }
        .conn-avatar {
          flex: 0 0 44px;
          width: 44px;
          height: 44px;
          aspect-ratio: 1 / 1;
          box-sizing: border-box;
          border-radius: 50%;
          object-fit: cover;
          display: block;
          border: 2px solid ${themeStyles.purple}33;
          transition: all 0.25s ease;
        }
        .conn-item:hover .conn-avatar {
          border-color: ${themeStyles.purple};
          transform: scale(1.04);
        }
        .conn-avatar-fallback {
          flex: 0 0 44px;
          width: 44px;
          height: 44px;
          aspect-ratio: 1 / 1;
          box-sizing: border-box;
          border-radius: 50%;
          background: ${themeStyles.purpleDim};
          border: 2px solid ${themeStyles.purple}33;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Clash Display', sans-serif;
          font-weight: 700;
          color: ${themeStyles.purple};
          transition: all 0.25s ease;
        }
        .conn-item:hover .conn-avatar-fallback {
          border-color: ${themeStyles.purple};
          transform: scale(1.04);
        }
        .conn-user-names {
          flex: 1 1 auto;
          min-width: 0;
        }
        .conn-user-name {
          font-weight: 600;
          font-size: 14.5px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          transition: color 0.2s;
        }
        .conn-item:hover .conn-user-name {
          color: ${themeStyles.purple};
        }
        .conn-follows-chip {
          flex-shrink: 0;
          font-size: 10.5px;
          font-weight: 600;
          color: ${themeStyles.sub};
          background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'};
          border-radius: 7px;
          padding: 2px 7px;
          white-space: nowrap;
        }
        .conn-user-name-row { display: flex; align-items: center; gap: 7px; min-width: 0; }
        .conn-user-handle {
          font-size: 12px;
          color: ${themeStyles.sub};
          font-family: 'JetBrains Mono', monospace;
          margin-top: 1px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .conn-user-bio {
          font-size: 11.5px;
          color: ${themeStyles.sub};
          margin-top: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .conn-actions {
          display: flex;
          flex-wrap: nowrap;
          gap: 6px;
          align-items: center;
          flex-shrink: 0;
        }
        .conn-btn-remove,
        .conn-btn-follow {
          box-sizing: border-box;
          height: 32px;
          min-height: 32px;
          padding: 0 10px;
          line-height: 1;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .conn-btn-remove {
          background: transparent;
          border: 1px solid rgba(239, 68, 68, 0.4);
          color: #ef4444;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          font-family: 'Geist', sans-serif;
          transition: all 0.2s;
        }
        .conn-btn-follow {
          border-radius: 10px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          border: 1px solid ${themeStyles.purple};
          font-family: 'Geist', sans-serif;
        }
        .conn-btn-follow.following {
          background: transparent;
          color: ${themeStyles.sub};
          border-color: ${themeStyles.border};
        }
        .conn-btn-follow.following:hover {
          background: ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'};
          color: #ef4444;
          border-color: #ef4444;
        }
        .conn-btn-follow.follow {
          background: ${themeStyles.purple};
          color: #fff;
          box-shadow: 0 4px 12px rgba(138,43,255,0.2);
        }
        .conn-btn-follow.follow:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(138,43,255,0.35);
          filter: brightness(1.08);
        }
        .conn-btn-follow:active {
          transform: translateY(0) scale(0.96);
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @media(max-width: 768px) {
          .connections-page {
            padding: 16px 0 calc(128px + env(safe-area-inset-bottom, 0px));
          }
          .connections-container {
            border: none;
            border-radius: 0;
            box-shadow: none;
            max-width: 100%;
          }
          .conn-header { padding: 16px 12px; gap: 12px; }
          .conn-tabs { margin: 12px 12px 6px; }
          .conn-search { padding: 8px 12px 14px; }
          .conn-list {
            max-height: none;
            padding-bottom: 8px;
          }
          .conn-item { padding: 12px; column-gap: 10px; }
          .conn-user-info { gap: 10px; }
          .conn-avatar,
          .conn-avatar-fallback { flex-basis: 42px; width: 42px; height: 42px; }
          .conn-btn-remove,
          .conn-btn-follow {
            height: 30px;
            min-height: 30px;
            padding: 0 8px;
            font-size: 11.5px;
          }
        }
      `}</style>
      <div className="connections-container">
        <div className="conn-header">
          <button className="conn-back-btn" onClick={() => navigate(`/u/${username}`)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </button>
          <div>
            <div className="conn-title">{profileUser?.name || `@${username}`}</div>
            <div className="conn-subtitle">
              {profileUser?.followers_count || 0} followers · {profileUser?.following_count || 0} following
            </div>
          </div>
        </div>

        <div className="conn-tabs">
          <button className={`conn-tab-btn ${tab === 'followers' ? 'active' : ''}`} onClick={() => setTab('followers')}>
            Followers
          </button>
          <button className={`conn-tab-btn ${tab === 'following' ? 'active' : ''}`} onClick={() => setTab('following')}>
            Following
          </button>
        </div>

        <div className="conn-search">
          <input
            className="conn-search-input"
            type="text"
            placeholder={`Search ${tab}...`}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="conn-list">
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <Loader2 size={24} color={themeStyles.purple} style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }} />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: themeStyles.sub }}>
              {searchQuery ? 'No results match search query' : `No ${tab} yet`}
            </div>
          ) : (
            filteredUsers.map((u, idx) => {
              const isSelf = currentUser && currentUser.id === u.id;
              return (
                <div key={u.id} className="conn-item">
                  <div className="conn-user-info" onClick={() => navigate(`/u/${u.username}`)}>
                    {u.avatar_url ? (
                      <img className="conn-avatar" src={u.avatar_url} alt={u.name} />
                    ) : (
                      <div className="conn-avatar-fallback">
                        {(u.name || u.username || '?')[0].toUpperCase()}
                      </div>
                    )}
                    <div className="conn-user-names">
                      <div className="conn-user-name-row">
                        <div className="conn-user-name" title={u.name || u.username}>{u.name || u.username}</div>
                        {tab === 'followers' && <span className="conn-follows-chip">{isOwner ? 'Follows you' : `Follows @${username}`}</span>}
                      </div>
                      <div className="conn-user-handle" title={`@${u.username}`}>@{u.username}</div>
                      {u.bio && <div className="conn-user-bio">{u.bio}</div>}
                    </div>
                  </div>
                  {!isSelf && (
                    <div className="conn-actions">
                      {tab === 'followers' && isOwner ? (
                        <button
                          className="conn-btn-remove"
                          onClick={() => handleRemoveFollower(u)}
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          className={`conn-btn-follow ${u.is_following ? 'following' : 'follow'}`}
                          onClick={() => handleFollowToggle(u, idx)}
                        >
                          {u.is_following ? 'Following' : 'Follow'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export const Followers = () => <ConnectionsPage initialTab="followers" />;
export const Following = () => <ConnectionsPage initialTab="following" />;
