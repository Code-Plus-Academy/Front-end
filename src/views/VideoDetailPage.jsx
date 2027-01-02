'use client';
// frontend/src/pages/VideoDetailPage.jsx
// Full video watch page — cinematic layout, learning UX, comments, recommended.
// FIXES:
//   1. Smart video player: YouTube/Instagram/Vimeo iframe embeds + direct <video>
//   2. Title clamped at 2 lines on mobile, no overflow
//   3. Platform origin badge (YouTube, Instagram, etc.) in description card
//   4. Original Creator Card shows external creator details with proper copyright notice

import { useState, useEffect, useRef, useCallback } from 'react';
import ClapIcon from '../components/icons/ClapIcon';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useSaveToContainer } from '../context/SaveToContainerContext';
import RemovedContentPage from '../components/ui/RemovedContentPage';
import { DARK as D, LIGHT as L } from '../styles/tokens';
import api from '../api/axios';
import { getGraphQLVideo, toggleGraphQLVideoLike } from '../api/graphql';
import MobileBottomNav from '../components/layout/MobileBottomNav';
import RecommendedVideos from '../components/videos/RecommendedVideos';
import CommentSheet from '../components/ui/CommentSheet';
import ShareSheet from '../components/ui/ShareSheet';
import ContentActionMenu from '../components/ui/ContentActionMenu';
// FIX 1: import shared embed helpers — no local copies needed
import { detectPlatform, getEmbedUrl, isDirectVideo } from '../utils/videoEmbed';
import useAnalytics from '../hooks/useAnalytics';

import toast from 'react-hot-toast';

// ── Design tokens ──────────────────────────────────────────────────────────────
function useT() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const base = isDark ? D : L;
  return {
    isDark,
    bg:        isDark ? '#080a0e'      : '#F4F5F7',
    surface:   isDark ? D.card        : L.surface,
    s2:        isDark ? '#141720'      : '#ECEEF2',
    border:    isDark ? D.cardBorder   : 'rgba(0,0,0,0.08)',
    text:      base.txt,
    sub:       base.txt2,
    muted:     base.txt3,
    purple:    base.accent,
    purpleDim: isDark ? 'rgba(138,43,255,0.18)' : 'rgba(110,0,255,0.10)',
    teal:      '#00B4D8',
    tealDim:   'rgba(0,180,216,0.15)',
    gradient:  'linear-gradient(135deg,#00B4D8,#9333EA)',
    shadow:    isDark ? '0 8px 32px rgba(0,0,0,0.6)' : '0 4px 20px rgba(0,0,0,0.12)',
    inputBg:   isDark ? 'rgba(255,255,255,0.04)' : '#F0F1F4',
    inputBorder: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)',
  };
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function timeAgo(date) {
  if (!date) return '';
  const m = Math.floor((Date.now() - new Date(date)) / 60000);
  if (m < 60)    return `${m}m ago`;
  if (m < 1440)  return `${Math.floor(m / 60)}h ago`;
  if (m < 10080) return `${Math.floor(m / 1440)}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setMobile(window.innerWidth < 900);
    const mq = window.matchMedia('(max-width: 899px)');
    const h = (e) => setMobile(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return mobile;
}

const DIFFICULTY_COLORS = { beginner: '#22C55E', intermediate: '#F59E0B', advanced: '#EF4444' };
const CATEGORY_COLORS   = {
  'AI & ML': '#8A2BFF', 'Web Dev': '#0891B2', 'Blockchain': '#F59E0B',
  'Cybersecurity': '#EF4444', 'System Design': '#10B981', 'GATE CS': '#3B82F6',
};
function catColor(cat) { return CATEGORY_COLORS[cat] || '#8A2BFF'; }

// ── Platform helpers ───────────────────────────────────────────────────────────
// detectPlatform, getEmbedUrl, isDirectVideo are now imported from utils/videoEmbed.

const PLATFORM_META = {
  youtube:   { label: 'YouTube',   color: '#FF0000', icon: '▶', bg: '#FF000018' },
  instagram: { label: 'Instagram', color: '#E1306C', icon: '◈', bg: '#E1306C18' },
  twitter:   { label: 'X / Twitter', color: '#1DA1F2', icon: '✕', bg: '#1DA1F218' },
  vimeo:     { label: 'Vimeo',     color: '#1AB7EA', icon: '●', bg: '#1AB7EA18' },
  tiktok:    { label: 'TikTok',    color: '#010101', icon: '♪', bg: '#69C9D018' },
  direct:    { label: 'Direct',    color: '#22C55E', icon: '▶', bg: '#22C55E18' },
};

// ── Sub-components ─────────────────────────────────────────────────────────────

function Avatar({ src, name, size = 40 }) {
  return <img src={src || '/default-profile.svg'} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, background: '#fff' }} />;
}

// ── Native HLS <video> (with controls) for watch-page playback ────────────────
// Used when video_url is an .m3u8 manifest (e.g. converted Instagram → S3/CloudFront).
function HLSVideo({ src, poster, onError, videoTitle, videoId }) {
  const vidRef = useRef(null);
  const hlsRef = useRef(null);
  const { trackVideoEvent, GA_EVENTS } = useAnalytics();
  const firedMilestones = useRef(new Set());

  useEffect(() => {
    firedMilestones.current.clear();
    const videoEl = vidRef.current;
    if (!videoEl || !src) return;
    let hls = null;
    let cancelled = false;

    if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari / iOS — native HLS support
      videoEl.src = src;
    } else {
      import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return;
        if (Hls.isSupported()) {
          hls = new Hls({ maxBufferLength: 30 });
          hls.loadSource(src);
          hls.attachMedia(videoEl);
          hls.on(Hls.Events.ERROR, (_, data) => {
            if (data?.fatal) {
              trackVideoEvent(GA_EVENTS.VIDEO_BUFFERING, {
                id: videoId,
                title: videoTitle,
                extra: { error_type: data.type, fatal: true }
              });
              onError?.();
            }
          });
          hlsRef.current = hls;
        } else {
          onError?.();
        }
      });
    }

    return () => {
      cancelled = true;
      if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }
    };
  }, [src, videoId, videoTitle, trackVideoEvent, GA_EVENTS, onError]);

  const handlePlay = () => {
    trackVideoEvent(GA_EVENTS.VIDEO_START, {
      id: videoId,
      title: videoTitle,
    });
  };

  const handlePause = () => {
    const videoEl = vidRef.current;
    if (videoEl && !videoEl.ended) {
      trackVideoEvent(GA_EVENTS.VIDEO_PAUSE, {
        id: videoId,
        title: videoTitle,
        currentTime: Math.round(videoEl.currentTime),
      });
    }
  };

  const handleTimeUpdate = () => {
    const videoEl = vidRef.current;
    if (!videoEl || !videoEl.duration) return;
    const progress = Math.round((videoEl.currentTime / videoEl.duration) * 100);

    [25, 50, 75].forEach(milestone => {
      if (progress >= milestone && !firedMilestones.current.has(milestone)) {
        firedMilestones.current.add(milestone);
        trackVideoEvent(GA_EVENTS.VIDEO_PROGRESS, {
          id: videoId,
          title: videoTitle,
          percent: milestone,
          currentTime: Math.round(videoEl.currentTime),
          duration: Math.round(videoEl.duration),
        });
      }
    });
  };

  const handleEnded = () => {
    trackVideoEvent(GA_EVENTS.VIDEO_COMPLETE, {
      id: videoId,
      title: videoTitle,
    });
  };

  const handleWaiting = () => {
    trackVideoEvent(GA_EVENTS.VIDEO_BUFFERING, {
      id: videoId,
      title: videoTitle,
    });
  };

  return (
    <video
      ref={vidRef}
      poster={poster || undefined}
      controls
      preload="metadata"
      onPlay={handlePlay}
      onPause={handlePause}
      onTimeUpdate={handleTimeUpdate}
      onEnded={handleEnded}
      onWaiting={handleWaiting}
      onError={() => onError?.()}
      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
    />
  );
}

// ── Smart Video Player ─────────────────────────────────────────────────────────
// Contract: video_url is the single source of truth for playback.
//   - YouTube link in video_url        → YouTube iframe embed
//   - .m3u8 in video_url (HLS, incl.
//     converted Instagram → S3/CDN)    → HLSVideo (native controls)
//   - .mp4/.webm/etc in video_url      → plain <video>
//   - no playable video_url            → "watch on original platform" fallback
function VideoPlayer({ video, t, isMobile, isCommentsOpen, onCloseComments, user }) {
  const [playerError, setPlayerError] = useState(false);
  const color = catColor(video.category);
  const videoUrl = video.video_url;
  const platform = video.source_platform || detectPlatform(videoUrl || video.source_url);
  const platformMeta = PLATFORM_META[platform] || null;

  const isYouTube = videoUrl && /youtu\.be|youtube\.com/i.test(videoUrl);
  const isHlsUrl  = videoUrl && /\.m3u8(\?|$)/i.test(videoUrl);
  const isDirect  = videoUrl && isDirectVideo(videoUrl) && !isHlsUrl;

  const embedUrl = isYouTube ? getEmbedUrl({ ...video, source_platform: 'youtube', source_url: videoUrl }) : null;

  const containerStyle = {
    position: 'relative',
    width: '100%',
    maxWidth: '100vw',
    aspectRatio: '16/9',
    background: '#000',
    borderRadius: isMobile ? 0 : 16,
    overflow: 'hidden',
    boxShadow: isMobile ? 'none' : `0 8px 40px rgba(0,0,0,0.7), 0 0 0 1px ${t.border}`,
  };

  const renderPlayerContent = () => {
    // 1) YouTube — embed
    if (embedUrl && !playerError) {
      return (
        <>
          <iframe
            src={embedUrl}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onError={() => setPlayerError(true)}
            style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
          />
          {platformMeta && (
            <div style={{
              position: 'absolute', top: 12, right: 12,
              background: `rgba(0,0,0,0.75)`, backdropFilter: 'blur(6px)',
              color: platformMeta.color, fontSize: 10, fontWeight: 800,
              padding: '4px 10px', borderRadius: 6,
              fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.06em',
              display: 'flex', alignItems: 'center', gap: 5,
              border: `1px solid ${platformMeta.color}44`,
            }}>
              <span>{platformMeta.icon}</span>
              <span>{platformMeta.label}</span>
            </div>
          )}
        </>
      );
    }

    // 2) HLS manifest — native player w/ hls.js (converted Instagram/S3 videos land here)
    if (isHlsUrl && !playerError) {
      return (
        <>
          <HLSVideo
            src={videoUrl}
            poster={video.thumbnail_url}
            videoId={video.id}
            videoTitle={video.title}
            onError={() => setPlayerError(true)}
          />
          {video.category && (
            <div style={{ position: 'absolute', top: 12, left: 12, background: `${color}dd`, color: '#fff', fontSize: 10, fontWeight: 800, padding: '4px 10px', borderRadius: 6, fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.04em', backdropFilter: 'blur(4px)' }}>
              {video.category}
            </div>
          )}
          {video.duration_formatted && (
            <div style={{ position: 'absolute', bottom: 12, right: 12, background: 'rgba(0,0,0,0.82)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 8px', borderRadius: 6, fontFamily: "'JetBrains Mono',monospace" }}>
              {video.duration_formatted}
            </div>
          )}
        </>
      );
    }

    // 3) Direct video file
    if (isDirect && !playerError) {
      return (
        <>
          <video
            src={videoUrl}
            poster={video.thumbnail_url || undefined}
            controls
            preload="metadata"
            onError={() => setPlayerError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
          {video.category && (
            <div style={{ position: 'absolute', top: 12, left: 12, background: `${color}dd`, color: '#fff', fontSize: 10, fontWeight: 800, padding: '4px 10px', borderRadius: 6, fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.04em', backdropFilter: 'blur(4px)' }}>
              {video.category}
            </div>
          )}
          {video.duration_formatted && (
            <div style={{ position: 'absolute', bottom: 12, right: 12, background: 'rgba(0,0,0,0.82)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 8px', borderRadius: 6, fontFamily: "'JetBrains Mono',monospace" }}>
              {video.duration_formatted}
            </div>
          )}
        </>
      );
    }

    // 4) No playable video_url yet (still processing) or player error — fallback link
    const sourceUrl = videoUrl || video.source_url;
    const isNonEmbeddable = true;

    return (
      <>
        {/* Thumbnail or gradient bg */}
        {video.thumbnail_url
          ? <img
              src={video.thumbnail_url}
              alt={video.title}
              loading="eager"
              decoding="async"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          : <div style={{ width: '100%', height: '100%', background: `linear-gradient(135deg,${color}30,${color}10)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64 }}>🎬</div>
        }
        {/* Gradient overlay */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top,rgba(0,0,0,0.85) 0%,rgba(0,0,0,0.3) 60%,transparent 100%)' }} />

        {/* Center message */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
          {isNonEmbeddable && sourceUrl ? (
            <>
              {platformMeta && (
                <div style={{ fontSize: 32, color: platformMeta.color }}>{platformMeta.icon}</div>
              )}
              <div style={{ color: '#fff', fontSize: 15, fontWeight: 600, fontFamily: "'Geist',sans-serif", maxWidth: 280, lineHeight: 1.5 }}>
                This video is hosted on {platformMeta?.label || 'an external platform'}.
              </div>
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: platformMeta?.color || t.purple,
                  color: '#fff', textDecoration: 'none',
                  padding: '10px 22px', borderRadius: 99,
                  fontFamily: "'Geist',sans-serif", fontSize: 14, fontWeight: 700,
                  boxShadow: `0 4px 20px ${platformMeta?.color || t.purple}44`,
                }}
              >
                Watch on {platformMeta?.label || 'Platform'}
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
                </svg>
              </a>
            </>
          ) : (
            <>
              <div style={{ fontSize: 40 }}>🎬</div>
              <div style={{ color: '#fff', opacity: 0.75, fontSize: 14, fontFamily: "'Geist',sans-serif" }}>
                Preview not available
              </div>
            </>
          )}
        </div>

        {/* Category badge */}
        {video.category && (
          <div style={{ position: 'absolute', top: 12, left: 12, background: `${color}dd`, color: '#fff', fontSize: 10, fontWeight: 800, padding: '4px 10px', borderRadius: 6, fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.04em', backdropFilter: 'blur(4px)' }}>
            {video.category}
          </div>
        )}
      </>
    );
  };

  return (
    <div style={containerStyle}>
      {renderPlayerContent()}
      <CommentSheet
        isOpen={isCommentsOpen}
        onClose={onCloseComments}
        entityId={video.id}
        entityType="video"
        user={user}
      />
    </div>
  );
}

// ── Platform Origin Badge ──────────────────────────────────────────────────────
function PlatformBadge({ platform, sourceUrl }) {
  if (!platform || platform === 'direct') return null;
  const meta = PLATFORM_META[platform];
  if (!meta) return null;

  return (
    <a
      href={sourceUrl || '#'}
      target={sourceUrl ? '_blank' : undefined}
      rel="noopener noreferrer"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '4px 12px', borderRadius: 99,
        background: meta.bg,
        color: meta.color,
        border: `1px solid ${meta.color}44`,
        fontFamily: "'JetBrains Mono',monospace",
        fontSize: 10, fontWeight: 800, letterSpacing: '0.06em',
        textDecoration: 'none',
        cursor: sourceUrl ? 'pointer' : 'default',
      }}
    >
      <span style={{ fontSize: 12 }}>{meta.icon}</span>
      <span>{meta.label.toUpperCase()}</span>
      {sourceUrl && (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
        </svg>
      )}
    </a>
  );
}

// ── Action Bar ─────────────────────────────────────────────────────────────────
function ActionBar({ video, t, user, onLike, onSave, onShare }) {
  const btns = [
    {
      key: 'like',
      ariaLabel: `Clap, ${video.likes_count ?? video.likes_formatted ?? 0} claps`,
      icon: (
        <ClapIcon size={45} width={45} height={45} color="currentColor" filled={video.viewer_liked} />
      ),
      label: video.likes_formatted ?? String(video.likes_count ?? 0),
      active: video.viewer_liked,
      onClick: onLike,
      color: t.purple,
    },
    {
      key: 'share',
      ariaLabel: 'Share video',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
      ),
      label: 'Share',
      active: false,
      onClick: onShare,
      color: '#22C55E',
    },
    {
      key: 'save',
      ariaLabel: video.viewer_saved ? 'Saved' : 'Save video',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill={video.viewer_saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2">
          <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
        </svg>
      ),
      label: video.viewer_saved ? 'Saved' : 'Save',
      active: video.viewer_saved,
      onClick: onSave,
      color: '#F59E0B',
    },
  ];

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      width: '100%',
      flexWrap: 'wrap',
      WebkitOverflowScrolling: 'touch',
      scrollbarWidth: 'none',
      msOverflowStyle: 'none',
      padding: '4px 0',
      boxSizing: 'border-box',
    }}>
      {btns.map(b => (
        <button
          key={b.key}
          type="button"
          className="vd-action-btn"
          aria-label={b.ariaLabel}
          aria-pressed={b.key === 'like' || b.key === 'save' ? Boolean(b.active) : undefined}
          onClick={b.onClick}
          style={{
            flex: '0 0 auto',
            minWidth: 'fit-content',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            padding: '8px 16px',
            minHeight: 44,
            borderRadius: 99,
            background: b.active ? `${b.color}22` : t.s2,
            border: `1px solid ${b.active ? b.color + '55' : t.border}`,
            color: b.active ? b.color : t.sub,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            fontFamily: "'Geist',sans-serif",
            transition: 'all 0.18s',
            boxShadow: b.active ? `0 0 12px ${b.color}30` : 'none',
            whiteSpace: 'nowrap',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = b.color + '88';
            e.currentTarget.style.color = b.color;
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = b.active ? b.color + '55' : t.border;
            e.currentTarget.style.color = b.active ? b.color : t.sub;
          }}
        >
          {b.icon}
          <span style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{b.label}</span>
        </button>
      ))}
    </div>
  );
}

// ── CPA Creator Card (the person who curated/shared it on CPA) ────────────────
function CPACreatorCard({ video, t, user }) {
  const navigate = useNavigate();
  const [following, setFollowing] = useState(Boolean(video.creator_is_following || video.is_following));
  const [followersCount, setFollowersCount] = useState(video.creator_followers || 0);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    setFollowing(Boolean(video.creator_is_following || video.is_following));
    setFollowersCount(video.creator_followers || 0);
  }, [video.creator_is_following, video.is_following, video.creator_followers]);

  const handleFollowToggle = async (e) => {
    e?.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    if (isUpdating) return;

    const prevFollowing = following;
    const prevCount = followersCount;
    const nextFollowing = !prevFollowing;
    const nextCount = nextFollowing ? prevCount + 1 : Math.max(0, prevCount - 1);

    // Optimistic UI Update
    setFollowing(nextFollowing);
    setFollowersCount(nextCount);
    setIsUpdating(true);

    try {
      const creatorKey = video.creator_username || video.user_id;
      if (nextFollowing) {
        await api.post(`/users/${creatorKey}/follow`);
      } else {
        await api.delete(`/users/${creatorKey}/follow`);
      }
    } catch (err) {
      console.error('[Follow toggle error]:', err);
      // Revert on error
      setFollowing(prevFollowing);
      setFollowersCount(prevCount);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '14px 16px',
      background: t.surface,
      border: `1px solid ${t.border}`,
      borderTop: `2px solid ${t.purple}`,
      borderRadius: 14,
      marginTop: 4,
    }}>
      <div onClick={() => navigate(`/u/${video.creator_username}`)} style={{ cursor: 'pointer' }}>
        <Avatar src={video.creator_avatar} name={video.creator_name} size={46} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <span
            onClick={() => navigate(`/u/${video.creator_username}`)}
            style={{ fontFamily: "'Clash Display',sans-serif", fontWeight: 700, fontSize: 15, color: t.text, cursor: 'pointer' }}
          >
            {video.creator_name || video.creator_username}
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="12" fill={t.teal} />
            <path d="M6.5 12.5l3.5 3.5 7.5-7.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        {followersCount > 0 && (
          <div style={{ fontSize: 11, color: t.muted, fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.04em' }}>
            {followersCount >= 1000
              ? `${(followersCount / 1000).toFixed(1)}K`
              : followersCount} followers
          </div>
        )}
        {video.creator_bio && (
          <div style={{ fontSize: 12, color: t.sub, marginTop: 4, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontFamily: "'Geist',sans-serif" }}>
            {video.creator_bio}
          </div>
        )}
      </div>
      {user && user.username !== video.creator_username && (
        <button
          onClick={handleFollowToggle}
          disabled={isUpdating}
          style={{
            flexShrink: 0,
            padding: '8px 18px',
            borderRadius: 99,
            border: following ? `1px solid ${t.border}` : 'none',
            cursor: 'pointer',
            fontFamily: "'Geist',sans-serif",
            fontSize: 13,
            fontWeight: 700,
            background: following ? t.s2 : t.gradient,
            color: following ? t.sub : '#fff',
            transition: 'all 0.18s',
            boxShadow: following ? 'none' : '0 0 16px rgba(0,180,216,0.25)',
          }}
        >
          {following ? 'Following' : 'Follow'}
        </button>
      )}
    </div>
  );
}

// ── Original Creator Card (copyright-safe external creator info) ───────────────
function OriginalCreatorCard({ video, t }) {
  const platform = video.source_platform || detectPlatform(video.source_url || video.video_url);
  const hasOriginalCreator = video.original_creator_name || video.original_creator_handle;
  const meta = PLATFORM_META[platform] || null;

  if (!hasOriginalCreator && (!platform || platform === 'direct')) return null;

  const creatorName    = video.original_creator_name   || video.original_creator_handle || 'Original Creator';
  const creatorHandle  = video.original_creator_handle;
  const creatorUrl     = video.original_creator_url    || video.source_url;
  const platformLabel  = meta?.label || 'External Platform';
  const platformColor  = meta?.color || t.purple;
  const platformIcon   = meta?.icon  || '▶';

  return (
    <div style={{
      background: t.surface,
      border: `1px solid ${t.border}`,
      borderLeft: `3px solid ${platformColor}`,
      borderRadius: 14,
      padding: '16px 18px',
      marginTop: 12,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 14, color: platformColor }}>{platformIcon}</span>
        <span style={{ fontFamily: "'Clash Display',sans-serif", fontWeight: 700, fontSize: 13, color: t.text }}>
          Original Creator
        </span>
        {meta && (
          <span style={{
            fontSize: 9, fontWeight: 800, padding: '2px 8px', borderRadius: 99,
            background: meta.bg, color: platformColor,
            border: `1px solid ${platformColor}44`,
            fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.06em',
          }}>
            {platformLabel.toUpperCase()}
          </span>
        )}
      </div>

      {/* Creator row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
          background: meta?.bg || t.s2,
          border: `2px solid ${platformColor}55`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20, color: platformColor,
        }}>
          {platformIcon}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "'Clash Display',sans-serif", fontWeight: 700, fontSize: 15, color: t.text, marginBottom: 2 }}>
            {creatorName}
          </div>
          {creatorHandle && (
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: platformColor, marginBottom: 2 }}>
              @{creatorHandle.replace(/^@/, '')}
            </div>
          )}
          <div style={{ fontFamily: "'Geist',sans-serif", fontSize: 11, color: t.muted, lineHeight: 1.5 }}>
            This content is originally published on {platformLabel} and belongs to the creator above.
          </div>
        </div>

        {creatorUrl && (
          <a
            href={creatorUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              flexShrink: 0,
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 99,
              background: meta?.bg || t.s2,
              color: platformColor,
              border: `1px solid ${platformColor}55`,
              fontFamily: "'Geist',sans-serif", fontSize: 12, fontWeight: 700,
              textDecoration: 'none', transition: 'all 0.18s',
            }}
          >
            View
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
            </svg>
          </a>
        )}
      </div>

      {/* Copyright notice */}
      <div style={{
        marginTop: 12, padding: '8px 12px',
        background: t.s2, borderRadius: 8,
        fontFamily: "'Geist',sans-serif", fontSize: 11, color: t.muted,
        lineHeight: 1.5, display: 'flex', gap: 8, alignItems: 'flex-start',
      }}>
        <span style={{ flexShrink: 0 }}>©️</span>
        <span>
          All intellectual property rights for this content belong to the original creator and {platformLabel}.
          CodePlus Academy shares this for educational purposes only. If you are the copyright owner and wish to have this removed, please contact us.
        </span>
      </div>
    </div>
  );
}

// ── Description Card ───────────────────────────────────────────────────────────
function DescriptionCard({ video, t }) {
  const [expanded, setExpanded] = useState(false);
  const color = catColor(video.category);
  const difficultyColor = DIFFICULTY_COLORS[video.difficulty] || t.purple;
  const platform = video.source_platform || detectPlatform(video.source_url || video.video_url);
  const sourceUrl = video.source_url || null;

  return (
    <section aria-labelledby="vd-description-heading" style={{
      background: t.surface, border: `1px solid ${t.border}`,
      borderRadius: 14, padding: '14px 16px', marginTop: 0,
    }}>
      <h2 id="vd-description-heading" style={{ fontFamily: "'Clash Display',sans-serif", fontSize: 15, fontWeight: 700, color: t.text, margin: '0 0 6px' }}>Description</h2>
      {/* Meta row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        {video.views_formatted && (
          <span style={{ fontSize: 12, color: t.muted, fontFamily: "'JetBrains Mono',monospace" }}>
            👁 {video.views_formatted} views
          </span>
        )}
        {video.created_at && (
          <span style={{ fontSize: 12, color: t.muted, fontFamily: "'JetBrains Mono',monospace" }}>
            · {timeAgo(video.created_at)}
          </span>
        )}
        {video.difficulty && (
          <span style={{
            fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
            background: `${difficultyColor}22`,
            color: difficultyColor,
            border: `1px solid ${difficultyColor}44`,
            fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.04em',
          }}>
            {video.difficulty.toUpperCase()}
          </span>
        )}
        {video.language && video.language !== 'English' && (
          <span style={{ fontSize: 11, color: t.muted, fontFamily: "'JetBrains Mono',monospace" }}>🌐 {video.language}</span>
        )}
        {/* Platform origin badge */}
        <PlatformBadge platform={platform} sourceUrl={sourceUrl} />
      </div>

      {/* Description text */}
      {video.description && (
        <>
          <div className="vd-description-text" style={{
            fontSize: 14, color: t.sub, lineHeight: 1.55,
            display: expanded ? 'block' : '-webkit-box',
            WebkitLineClamp: expanded ? undefined : 2,
            lineClamp: expanded ? undefined : 2,
            WebkitBoxOrient: 'vertical',
            maxHeight: expanded ? 'none' : 'calc(2 * 1.55em)',
            overflow: 'hidden',
            fontFamily: "'Geist',sans-serif",
            whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          }}>
            {video.description.trim()}
          </div>
        </>
      )}

      {!video.description && (
        <p style={{ fontSize: 13, color: t.muted, fontFamily: "'Geist',sans-serif", margin: 0 }}>No description provided.</p>
      )}

      {/* Expand covers description text and the collapsed tag list, so it
          must render even when there is no description but >6 tags. */}
      {((video.description?.length || 0) > 90 || (video.tags?.length || 0) > 6) && (
        <button type="button" className="vd-show-more" aria-expanded={expanded} onClick={() => setExpanded(p => !p)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.purple, fontSize: 13, fontWeight: 600, marginTop: 2, fontFamily: "'Geist',sans-serif", padding: '0 4px', minHeight: 44, borderRadius: 8 }}>
          {expanded ? 'Show less ▲' : 'Show more ▼'}
        </button>
      )}

      {/* Tags */}
      {video.tags?.length > 0 && (expanded || !video.description) && (
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          fontSize: '0.75rem',
          maxWidth: '100%',
          marginTop: 10,
        }}>
          {(expanded ? video.tags : video.tags.slice(0, 6)).map(tag => (
            <span key={tag} style={{
              fontSize: '0.75rem',
              padding: '3px 8px',
              borderRadius: 99,
              background: `${color}14`,
              color,
              border: `1px solid ${color}30`,
              fontFamily: "'JetBrains Mono',monospace",
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              lineHeight: 1.3,
            }}>
              #{tag.replace(/^#/, '')}
            </span>
          ))}
          {!expanded && video.tags.length > 6 && (
            <span aria-hidden="true" style={{ fontSize: '0.75rem', padding: '3px 8px', color: t.muted, fontFamily: "'JetBrains Mono',monospace", fontWeight: 600 }}>
              +{video.tags.length - 6} more
            </span>
          )}
        </div>
      )}
    </section>
  );
}

// ── Learning Outcomes Card ─────────────────────────────────────────────────────
function LearningOutcomesCard({ outcomes, difficulty, t }) {
  if (!outcomes?.length) return null;
  const color = DIFFICULTY_COLORS[difficulty] || t.purple;

  return (
    <div style={{
      background: t.surface, border: `1px solid ${t.border}`,
      borderLeft: `3px solid ${color}`,
      borderRadius: 14, padding: '16px 18px', marginTop: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 16 }}>🎯</span>
        <span style={{ fontFamily: "'Clash Display',sans-serif", fontWeight: 700, fontSize: 14, color: t.text }}>
          What You'll Learn
        </span>
        <span style={{
          fontSize: 9, fontWeight: 800, padding: '2px 7px', borderRadius: 99,
          background: `${color}22`, color,
          border: `1px solid ${color}44`,
          fontFamily: "'JetBrains Mono',monospace", letterSpacing: '0.05em',
        }}>
          {difficulty?.toUpperCase()}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 10 }}>
        {outcomes.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 10,
            background: t.s2, borderRadius: 10, padding: '10px 12px',
            border: `1px solid ${t.border}`,
          }}>
            <span style={{ fontSize: 18, flexShrink: 0, lineHeight: 1 }}>{item.icon || '✦'}</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: t.text, marginBottom: 2, fontFamily: "'Geist',sans-serif" }}>{item.label}</div>
              {item.desc && <div style={{ fontSize: 11, color: t.sub, lineHeight: 1.5, fontFamily: "'Geist',sans-serif" }}>{item.desc}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Resource Attachments ───────────────────────────────────────────────────────
const RESOURCE_ICONS = { github: '🐙', pdf: '📄', docs: '📚', code: '💻', notes: '📝', ppt: '📊', link: '🔗' };

function ResourceAttachments({ links, t }) {
  if (!links?.length) return null;

  return (
    <div style={{
      background: t.surface, border: `1px solid ${t.border}`,
      borderRadius: 14, padding: '16px 18px', marginTop: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 16 }}>📦</span>
        <span style={{ fontFamily: "'Clash Display',sans-serif", fontWeight: 700, fontSize: 14, color: t.text }}>
          Resources & Attachments
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {links.map((r, i) => (
          <a
            key={i}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 14px', borderRadius: 10,
              background: t.s2, border: `1px solid ${t.border}`,
              textDecoration: 'none', transition: 'all 0.18s',
              color: 'inherit',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = t.purple + '66'; e.currentTarget.style.background = t.purpleDim; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.background = t.s2; }}
          >
            <span style={{ fontSize: 18 }}>{RESOURCE_ICONS[r.type] || '🔗'}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: t.text, fontFamily: "'Geist',sans-serif" }}>{r.label}</div>
              {r.url && <div style={{ fontSize: 10, color: t.muted, fontFamily: "'JetBrains Mono',monospace", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.url}</div>}
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={t.muted} strokeWidth="2.2">
              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
            </svg>
          </a>
        ))}
      </div>
    </div>
  );
}

// ── Skeleton ───────────────────────────────────────────────────────────────────
function PageSkeleton({ t, isMobile }) {
  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: isMobile ? '64px 16px 80px' : '80px 32px 40px', boxSizing: 'border-box' }}>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0,1fr)' : 'minmax(0,2fr) minmax(320px,1fr)', gap: 24, alignItems: 'start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="skeleton" style={{ width: '100%', aspectRatio: '16/9', borderRadius: isMobile ? 0 : 16 }} />
          <div style={{ padding: isMobile ? '16px' : '20px 0' }}>
            <div className="skeleton" style={{ height: 24, width: '80%', marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 16, width: '40%', marginBottom: 20 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              {[1, 2, 3, 4].map(i => <div key={i} className="skeleton" style={{ height: 36, width: 90, borderRadius: 99 }} />)}
            </div>
          </div>
        </div>
        {!isMobile && <div style={{ minWidth: 0 }}><div className="skeleton" style={{ height: 160, borderRadius: 16, marginBottom: 16 }} /><div className="skeleton" style={{ height: 420, borderRadius: 16 }} /></div>}
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function VideoDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const t = useT();
  const { user } = useAuth();
  const { openSaveToContainer, isItemSaved } = useSaveToContainer();
  const isMobile = useIsMobile();
  const commentRef = useRef(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [video, setVideo]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Load video
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const loadVideo = async () => {
      try {
        const v = await getGraphQLVideo(id);
        if (cancelled) return;
        if (v) {
          setVideo(v);
        } else {
          setError('not_found');
        }
      } catch (err) {
        if (cancelled) return;
        console.warn('[VideoDetailPage GraphQL] Falling back to REST:', err?.message);
        try {
          const r = await api.get(`/videos/${id}`);
          if (!cancelled) setVideo(r.data.video);
        } catch (restErr) {
          if (!cancelled) setError(restErr.response?.status === 404 ? 'not_found' : 'error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadVideo();
    return () => { cancelled = true; };
  }, [id]);

  // Optimistic like toggle
  const handleLike = useCallback(async () => {
    if (!user) { toast.error('Please sign in to like'); return; }
    const prev = video.viewer_liked;
    setVideo(v => ({
      ...v,
      viewer_liked: !v.viewer_liked,
      likes_count: v.likes_count + (v.viewer_liked ? -1 : 1),
      likes_formatted: String(v.likes_count + (v.viewer_liked ? -1 : 1)),
    }));
    try {
      await toggleGraphQLVideoLike(id);
    } catch {
      try {
        await api.post(`/videos/${id}/like`);
      } catch {
        setVideo(v => ({ ...v, viewer_liked: prev, likes_count: v.likes_count + (prev ? 1 : -1) }));
      }
    }
  }, [video, user, id]);

  // Open Save to playlist pop-up modal
  const handleSave = useCallback(() => {
    if (!user) { toast.error('Please sign in to save'); return; }
    setVideo(v => ({ ...v, viewer_saved: true }));
    openSaveToContainer({
      id: video?.id || id,
      title: video?.title || 'Video',
      type: 'video',
      item_kind: 'video',
      thumbnail_url: video?.thumbnail_url || null,
      creator_name: video?.channel_title || video?.creator_name || 'Creator',
    });
  }, [video, user, id, openSaveToContainer]);

  const handleShare = useCallback(() => {
    if (!user) { toast.error('Please sign in to share'); return; }
    setIsShareOpen(true);
  }, [user]);

  const openComments = () => {
    setIsCommentsOpen(true);
  };

  // ── Guard: redirect short videos to /shorts/:id ────────────────────────────
  // Short videos must not render in the long video player layout.
  useEffect(() => {
    if (!loading && video && (video.content_type === 'short' || video.is_short || video.type === 'short')) {
      navigate(`/shorts/${video.id}`, { replace: true });
    }
  }, [loading, video, navigate]);

  // ── Render ──────────────────────────────────────────────────────────────────
  if (!mounted) {
    return (
      <>
        <Helmet>
          <title>Loading Video... | FocusGram</title>
        </Helmet>
        <PageSkeleton t={t} isMobile={false} />
      </>
    );
  }

  // ── Error / Removed states ──────────────────────────────────────────────────
  if (!loading && (error === 'not_found' || !video || ['removed', 'temporarily_removed', 'taken_down', 'suspended'].includes((video?.moderation_status || '').toLowerCase()) || video?.status === 'archived')) {
    return (
      <>
        <Helmet>
          <title>Video Removed | FocusGram</title>
        </Helmet>
        <RemovedContentPage
          title="Video Removed"
          message="This video was taken down or removed for violating community guidelines or copyright policies."
          backUrl="/feed"
        />
      </>
    );
  }

  if (!loading && error) {
    return (
      <>
        <Helmet>
          <title>Error | FocusGram</title>
        </Helmet>
        <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
          <span style={{ fontSize: 48 }}>⚠️</span>
          <h2 style={{ fontFamily: "'Clash Display',sans-serif", color: t.text, margin: 0 }}>Something went wrong</h2>
          <p style={{ color: t.muted, fontFamily: "'Geist',sans-serif", margin: 0 }}>Failed to load video. Please try again.</p>
          <button onClick={() => navigate(-1)}
            style={{ background: t.gradient, color: '#fff', border: 'none', borderRadius: 99, padding: '10px 24px', cursor: 'pointer', fontWeight: 700, fontFamily: "'Geist',sans-serif" }}>
            ← Go Back
          </button>
        </div>
      </>
    );
  }

  // ── Loading ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <>
        <Helmet>
          <title>Loading Video... | FocusGram</title>
        </Helmet>
        <PageSkeleton t={t} isMobile={isMobile} />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{video ? `${video.title} | FocusGram` : 'Video | FocusGram'}</title>
        {video?.description && <meta name="description" content={video.description.slice(0, 155)} />}
      </Helmet>

      <div style={{
        background: t.bg,
        minHeight: '100vh',
        paddingTop: isMobile ? 64 : 68,
        paddingBottom: isMobile ? 80 : 40,
        overflowX: 'hidden',
      }}>
        <style>{`
          .vd-layout{display:grid;grid-template-columns:minmax(0,2fr) minmax(320px,1fr);gap:24px;align-items:start;max-width:1280px;margin:0 auto;padding:0 32px;box-sizing:border-box}
          .vd-side{position:sticky;top:76px;align-self:start;margin-top:0;min-width:0;display:flex;flex-direction:column;gap:16px;max-height:calc(100dvh - 92px);overflow-y:auto;scrollbar-width:thin;padding-bottom:4px}
          @media(max-width:1024px){.vd-layout{grid-template-columns:minmax(0,1fr);padding:0 24px}.vd-side{position:static;max-height:none;overflow-y:visible}}
          @media(max-width:768px){.vd-layout{padding:0 16px}.vd-comments-capped>div{max-height:min(520px,70dvh)!important}}
          .vd-action-btn:active{transform:scale(.96)}
          .vd-action-btn:focus-visible,.vd-show-more:focus-visible{outline:2px solid currentColor;outline-offset:2px}
          @media(prefers-reduced-motion:reduce){.vd-action-btn{transition:none!important}.vd-action-btn:active{transform:none}}
        `}</style>
        <div>
          {/* Moderation Status Banner */}
          {(() => {
            const s = (video?.moderation_status || video?.status || '').toLowerCase();
            if (s === 'under_review') {
              return (
                <div style={{ background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#f59e0b', padding: '12px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600, margin: '0 16px 16px' }}>
                  ⚠️ Under Review: This video has been flagged for compliance review. Comments and sharing may be restricted.
                </div>
              );
            }
            if (s === 'removed') {
              return (
                <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', padding: '12px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600, margin: '0 16px 16px' }}>
                  ⛔ Content Removed: This video was removed for violating Code Plus Academy community guidelines.
                </div>
              );
            }
            return null;
          })()}
          <div className="vd-layout">

            {/* ── LEFT / MAIN ──────────────────────────────────────────────── */}
            <main style={{ minWidth: 0, maxWidth: '100%' }}>

              {/* ── Smart Video Player ───────────────────────────────────── */}
              <VideoPlayer
                video={video}
                t={t}
                isMobile={isMobile}
                isCommentsOpen={isCommentsOpen}
                onCloseComments={() => setIsCommentsOpen(false)}
                user={user}
              />

              {/* ── Content below player ─────────────────────────────────── */}
              <div style={{ padding: isMobile ? '16px 0 0' : '20px 0 0' }}>

                {/* Title & Action Menu */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, margin: '0 0 14px' }}>
                  <h1 style={{
                    fontFamily: "'Clash Display',sans-serif", fontWeight: 800,
                    fontSize: isMobile ? 18 : 24,
                    color: t.text, margin: 0,
                    lineHeight: 1.35, letterSpacing: '-0.02em',
                    display: '-webkit-box',
                    WebkitLineClamp: isMobile ? 3 : 4,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    wordBreak: 'break-word',
                    flex: 1,
                  }}>
                    {video.title}
                  </h1>
                  <div style={{ flexShrink: 0, paddingTop: 2 }}>
                    <ContentActionMenu
                      contentId={video.id}
                      contentType={video.content_type === 'short' || video.is_short ? 'short' : 'video'}
                      contentAuthorId={video.user_id || video.creator_id}
                      creatorUsername={video.creator_username}
                      title={video.title}
                      contentUrl={typeof window !== 'undefined' ? window.location.href : undefined}
                      onSave={handleSave}
                      isSaved={video.viewer_saved}
                      onShare={() => setIsShareOpen(true)}
                      sourceSurface="video_detail"
                    />
                  </div>
                </div>

                {/* Action bar */}
                {(() => {
                  const isVideoSaved = Boolean(
                    video.viewer_saved ||
                    video.is_saved ||
                    (isItemSaved && video.id && isItemSaved(video.id))
                  );
                  return (
                    <ActionBar
                      video={{ ...video, viewer_saved: isVideoSaved }}
                      t={t}
                      user={user}
                      onLike={handleLike}
                      onSave={handleSave}
                      onShare={handleShare}
                    />
                  );
                })()}

                {/* CPA Curator / Platform Creator */}
                <div style={{ marginTop: 14 }}>
                  <CPACreatorCard video={video} t={t} user={user} />
                </div>

                {/* Original Creator Card — shows if video is from YouTube/Instagram/etc */}
                <OriginalCreatorCard video={video} t={t} />

                {/* Learning Outcomes */}
                <LearningOutcomesCard
                  outcomes={video.learning_outcomes}
                  difficulty={video.difficulty}
                  t={t}
                />

                {/* Resources */}
                <ResourceAttachments links={video.resource_links} t={t} />

                {/* Recommended grid + Quick Bites rail */}
                <div style={{ marginTop: 20, overflowX: 'hidden' }}>
                  <RecommendedVideos
                    currentVideoId={video.id}
                    category={video.category}
                    isMobile={isMobile}
                    variant="grid"
                  />
                </div>
              </div>
            </main>

            {/* ── SIDE: Description + Comments (replaces Up Next rail) ── */}
            <aside className="vd-side" aria-label="Description and comments">
              <DescriptionCard video={video} t={t} />
              <div ref={commentRef}>
                <CommentSheet
                  inline
                  capped
                  isOpen
                  entityId={video.id}
                  entityType="video"
                  user={user}
                />
              </div>
            </aside>
          </div>
        </div>
      </div>

      {video && (
        <ShareSheet
          isOpen={isShareOpen && Boolean(user)}
          onClose={() => setIsShareOpen(false)}
          contentType="video"
          contentId={video.id}
          contentUrl={typeof window !== 'undefined' ? window.location.href : ''}
          title={video.title}
        />
      )}

      {isMobile && <MobileBottomNav />}
    </>
  );
}
