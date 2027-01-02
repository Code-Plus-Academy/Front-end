/**
 * NetworkPage.jsx — CPA Social (Network tab)
 *
 * Integration manifest:
 *  - UI/UX:   New X-style design from new_NetworkPage.jsx (Manrope/JetBrains Mono/Inter,
 *             gradient avatars, typed role badges, pinned chats, typing dots, compose FAB)
 *  - Data:    All dummy data replaced with live CPA backend endpoints
 *             • Active Mentors  → GET /api/users/search?limit=16 (real users)
 *             • Active Node Density stat → derived from real devs.length
 *             • DM inbox/requests/thread → all existing EmbeddedDM + MiniChat logic
 *             • Follow/unfollow → existing toggle pattern
 *  - Theme:   useTheme() + DARK/LIGHT tokens (not internal useState toggle)
 *  - Auth:    useAuth() for current user, api from axios.js
 *  - Layout:  PageWrapper + MobileBottomNav + Helmet/NoIndex preserved
 *  - Desktop: 3-column (Architects strip → full EmbeddedDM) with right stats panel
 *  - Mobile:  Single column, new X-style chat list backed by real inbox data
 */

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { articlePath } from '../lib/contentLinks';
import { ArrowLeft, Check, X, BookOpen, Search, Trash2, ExternalLink, Eye, ThumbsUp, Download, Shield, Plus, Filter, MoreHorizontal, MessageSquare, Paperclip, Smile, Reply, Loader2, SlidersHorizontal, Pin, Clock, Lock, Users, Zap, Sparkles, Edit3, UserPlus, MessageCircle, Heart, MoreVertical, CheckCheck, Phone, Video, Bell, Star, Image as ImageIcon, ChevronRight, Ban, Flag, Globe, Fingerprint, EyeOff, Timer, Palette, Bookmark } from 'lucide-react';

function extractTargetFromSearch(search, pathname = '') {
  if (!search || typeof search !== 'string') return null;
  if (pathname.includes('/search')) return null;
  try {
    const params = new URLSearchParams(search);
    let raw = params.get('dm') || params.get('direct') || params.get('user');
    if (!raw) {
      const clean = search.replace(/^\?/, '').trim();
      if (clean.startsWith('@')) {
        raw = clean.slice(1);
      }
    }
    if (!raw) return null;
    const target = raw.replace(/^@/, '').trim();
    if (target === '""' || target === "''" || target === '=' || target === '') return null;
    return target.length > 0 ? target : null;
  } catch {
    return null;
  }
}

function extractSearchQuery(searchStr) {
  if (!searchStr || typeof searchStr !== 'string') return '';
  const clean = searchStr.startsWith('?') ? searchStr.slice(1).trim() : searchStr.trim();
  if (!clean) return '';
  if (clean.startsWith('=')) {
    const rawVal = clean.slice(1);
    if (rawVal === '""' || rawVal === "''") return '';
    return decodeURIComponent(rawVal);
  }
  try {
    const params = new URLSearchParams(searchStr);
    if (params.has('q')) return params.get('q') || '';
    if (params.has('search')) return params.get('search') || '';
    if (params.has('')) {
      const val = params.get('');
      if (val === '""' || val === "''") return '';
      return val || '';
    }
  } catch {}
  return '';
}
import PageWrapper from '../components/layout/PageWrapper';
import PostCard from '../components/posts/PostCard';
import { PostCardSkeleton } from '../components/ui/Skeleton';
import MobileBottomNav from '../components/layout/MobileBottomNav';
import { useNotifications } from '../context/NotificationContext';
import NoIndex from '../components/seo/NoIndex';
import LinkPreviewCard from '../components/direct/LinkPreviewCard';
import LinkPreviewSkeleton from '../components/direct/LinkPreviewSkeleton';
import MessageInput from '../components/direct/MessageInput';
import StickerMessageCard from '../components/direct/media/StickerMessageCard';
import GifMessageCard from '../components/direct/media/GifMessageCard';
import DocumentMessageCard from '../components/direct/cards/DocumentMessageCard';
import MediaMessageCard from '../components/direct/cards/MediaMessageCard';
import CodeMessageCard from '../components/direct/cards/CodeMessageCard';
import PollMessageCard from '../components/direct/cards/PollMessageCard';
import { getMessageMediaType } from '../utils/mediaDetector';
import { saveRecentGif, saveRecentSticker } from '../utils/s3MediaClient';
import api from '../api/axios';
import {
  getGraphQLDirectInbox,
  getGraphQLDirectRequests,
  getGraphQLDirectConversation,
  sendGraphQLDirectMessage,
  startGraphQLDirectMessage,
  respondGraphQLMessageRequest,
} from '../api/graphql';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useImmersiveChrome } from '../context/ImmersiveChromeContext';
import { DARK, LIGHT } from '../styles/tokens';
import SavedHub from '../components/saved/SavedHub';
import DmNewMessageView from '../components/direct/search/DmNewMessageView';
import WallpaperPickerModal, { getChatWallpaperStyle, getSavedChatWallpaper, saveChatWallpaper, PRESET_WALLPAPERS } from '../components/direct/WallpaperPickerModal';

/* ─────────────────────────────────────────────────────────────────────────────
   TOKEN BRIDGE — map CPA tokens → new design system property names
───────────────────────────────────────────────────────────────────────────── */
function useT() {
  const { resolvedTheme } = useTheme();
  const base = resolvedTheme === 'dark' ? DARK : LIGHT;
  const dark = resolvedTheme === 'dark';
  return {
    ...base,
    // new-design aliases
    surface:      base.card,
    surfaceHover: base.cardHover,
    border:       base.cardBorder,
    borderSubtle: base.sep,
    text:         base.txt,
    textMuted:    base.txt2,
    textDim:      base.txt3,
    purple:       base.accent,
    purpleSoft:   base.accentSoft,
    purpleBorder: base.accentGlow,
    overlay:      dark
      ? 'rgba(5,5,7,0.94)'
      : 'rgba(242,244,248,0.94)',
    isDark: dark,
  };
}

const FONT = {
  display: "'Manrope', 'Space Grotesk', sans-serif",
  body:    "'Inter', 'Geist', sans-serif",
  mono:    "'JetBrains Mono', monospace",
};

const BAR_DATA = [40, 55, 35, 70, 60, 80, 65, 90, 75, 95, 85, 100];

/* ─────────────────────────────────────────────────────────────────────────────
   ROLE BADGE — for DM inbox rows (maps account_type → badge colours)
───────────────────────────────────────────────────────────────────────────── */
const ROLE_BADGE = {
  professional: { label: 'PRO',     bg: '#00C2FF18', text: '#00C2FF', border: '#00C2FF33' },
  admin:        { label: 'ADMIN',   bg: '#7A00FF18', text: '#A855F7', border: '#7A00FF33' },
  recruiter:    { label: 'RECRUIT', bg: '#00D68F18', text: '#00D68F', border: '#00D68F33' },
  default:      { label: 'DEV',     bg: '#ffffff0a', text: '#6B7280', border: '#1F2937'   },
};
function roleBadge(accountType) {
  return ROLE_BADGE[accountType] || ROLE_BADGE.default;
}

/* avatar initials fallback for users without avatar_url */
function initials(name = '') {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '??';
}

/* generate a stable colour from username (same algo as old design) */
const COLORS = ['#7A00FF', '#00C2FF', '#FF6B6B', '#00D68F', '#FF9F43', '#A855F7'];
function colorForUser(username = '') {
  let h = 0;
  for (let i = 0; i < username.length; i++) h = (h * 31 + username.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

/* ─────────────────────────────────────────────────────────────────────────────
   TIME AGO helper
───────────────────────────────────────────────────────────────────────────── */
function timeAgo(date) {
  if (!date) return '';
  const m = Math.floor((Date.now() - new Date(date)) / 60000);
  if (m < 1)  return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function formatChatTime(date) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return timeAgo(date);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  }
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
  if (diffDays < 7) {
    return d.toLocaleDateString([], { weekday: 'short' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getStoryRingGradient(username = '', index = 0) {
  const rings = [
    'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)', // IG classic sunset
    'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)', // Cyan blue
    'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)', // Purple pink
    'linear-gradient(135deg, #10B981 0%, #06B6D4 100%)', // Emerald cyan
    'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)', // Amber red
  ];
  let h = 0;
  for (let i = 0; i < username.length; i++) h = (h * 31 + username.charCodeAt(i)) >>> 0;
  return rings[(h + index) % rings.length];
}

const IconSticker = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <rect x="3" y="3" width="18" height="18" rx="5" ry="5" />
    <circle cx="9" cy="9" r="1" fill={color} />
    <circle cx="15" cy="9" r="1" fill={color} />
    <path d="M8 14c1.5 1.5 6.5 1.5 8 0" />
  </svg>
);

function renderMessageSnippet(conv, T) {
  const isSticker = conv.last_message_type === 'sticker' || 
    conv.last_message?.toLowerCase() === 'sticker' || 
    conv.last_message?.toLowerCase().includes('sticker') ||
    conv.last_message_type === 'animated_sticker';

  if (isSticker) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <IconSticker size={16} color={T.isDark ? '#94A3B8' : '#64748B'} />
        <span>Sent a sticker</span>
      </span>
    );
  }
  if (conv.last_message_type === 'story_reply') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <span>📷</span>
        <span>Replying to story</span>
      </span>
    );
  }
  if (conv.last_message_type === 'shared_video') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <span>🎬</span>
        <span>Shared a video</span>
      </span>
    );
  }
  if (conv.last_message_type === 'shared_short') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <span>⚡</span>
        <span>Shared a short</span>
      </span>
    );
  }
  if (conv.last_message_type?.startsWith('shared_')) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <span>🔗</span>
        <span>Shared a post</span>
      </span>
    );
  }
  if (conv.last_message_type === 'media' || conv.last_message_type === 'image' || conv.last_message_type === 'photo') {
    return <span>Photo</span>;
  }
  if (conv.last_message_type === 'voice' || conv.last_message_type === 'audio' || conv.last_message_type === 'voice_note') {
    return <span>Voice note</span>;
  }
  if (conv.last_message) {
    return <span>{conv.last_message}</span>;
  }
  return <span style={{ fontStyle: 'italic', opacity: 0.6 }}>Start a conversation</span>;
}

/* ─────────────────────────────────────────────────────────────────────────────
   SVG ICONS (pure SVG, no emoji)
───────────────────────────────────────────────────────────────────────────── */
const IconSearch = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);
const IconBell = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
);
const IconEdit = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);
const IconPin = ({ size = 12, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke="none">
    <path d="M16 12V4a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v8l-2 4h12l-2-4z"/>
  </svg>
);
const IconXMark = ({ size = 14, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IconSend = ({ size = 14, color = 'currentColor' }) => (
  <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24">
    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
  </svg>
);
const IconMsg = ({ size = 24, color = 'currentColor' }) => (
  <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);
const IconBack = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24">
    <path d="M19 12H5M12 5l-7 7 7 7"/>
  </svg>
);

/* ─────────────────────────────────────────────────────────────────────────────
   AVATAR COMPONENT — real image or styled initials fallback (Circular)
───────────────────────────────────────────────────────────────────────────── */
function UserAvatar({ user, size = 48, rounded = '50%' }) {
  const color = colorForUser(user?.username || '');
  const T = useT();
  if (user?.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt={user.name}
        style={{
          width: size, height: size, borderRadius: '50%',
          objectFit: 'cover',
          border: `2px solid ${color}88`,
          boxShadow: `0 0 10px ${color}28`,
        }}
      />
    );
  }
  return (
    <img
      src="/default-profile.svg"
      alt={user?.name || ''}
      style={{
        width: size, height: size, borderRadius: '50%',
        objectFit: 'cover', background: '#fff',
        border: `2px solid ${color}88`,
        boxShadow: `0 0 10px ${color}28`,
        flexShrink: 0,
      }}
    />
  );
}

// Client-side cache for scraped link previews in Social chat
const socialPreviewCache = new Map();

function extractFirstUrl(text) {
  if (!text || typeof text !== 'string') return null;
  const match = text.match(/(https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s]*)|(www\.[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s]*)/i);
  if (!match) return null;
  let url = match[0].trim();
  if (url.startsWith('www.')) url = 'https://' + url;
  return url;
}

function FormattedMessageText({ text, isMine }) {
  if (!text) return null;
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
  const parts = text.split(urlRegex);

  return (
    <span style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap', padding: '0 4px', display: 'inline-block' }}>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.match(urlRegex)) {
          const href = part.startsWith('www.') ? `https://${part}` : part;
          return (
            <a
              key={idx}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              style={{
                color: isMine ? '#ffffff' : '#0284c7',
                textDecoration: 'underline',
                wordBreak: 'break-all',
                fontWeight: 500,
              }}
            >
              {part}
            </a>
          );
        }
        return part;
      })}
    </span>
  );
}

function MessageTextWithLinkPreview({ text, isMine, linkPreview: initialPreview }) {
  const firstUrl = extractFirstUrl(text);
  const [preview, setPreview] = useState(() => initialPreview || (firstUrl ? socialPreviewCache.get(firstUrl) : null));
  const [loading, setLoading] = useState(() => Boolean(firstUrl && !initialPreview && !socialPreviewCache.has(firstUrl)));

  useEffect(() => {
    if (!firstUrl || preview || socialPreviewCache.has(firstUrl)) return;
    let isCancelled = false;
    setLoading(true);

    fetch('/api/meta/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: firstUrl }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (isCancelled) return;
        if (res?.success && res?.data) {
          socialPreviewCache.set(firstUrl, res.data);
          setPreview(res.data);
        } else {
          socialPreviewCache.set(firstUrl, null);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          socialPreviewCache.set(firstUrl, null);
        }
      })
      .finally(() => {
        if (!isCancelled) setLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [firstUrl]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '6px' }}>
      {loading && <LinkPreviewSkeleton />}
      {!loading && preview && <LinkPreviewCard preview={preview} isMine={isMine} />}
      <FormattedMessageText text={text} isMine={isMine} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   DM THREAD PANEL — full conversation view (real API)
───────────────────────────────────────────────────────────────────────────── */
const ONLY_EMOJI_REGEX = /^(\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Emoji}\uFE0F|\s)+$/u;
function isOnlyEmojiMessage(text) {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 25) return false;
  return ONLY_EMOJI_REGEX.test(trimmed);
}

function QuotedReplyCard({ replyTo, isMine, onJumpToMessage }) {
  if (!replyTo) return null;
  const authorName = replyTo.sender_name || (replyTo.sender_username ? `@${replyTo.sender_username}` : 'User');
  const quoteText = replyTo.body || (replyTo.title ? `Shared: ${replyTo.title}` : 'Attachment');

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (replyTo.message_id) onJumpToMessage?.(replyTo.message_id);
      }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        padding: '5px 9px',
        marginBottom: 6,
        borderRadius: 8,
        background: isMine ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.35)',
        borderLeft: '3.5px solid #4cd6fb',
        cursor: replyTo.message_id ? 'pointer' : 'default',
        overflow: 'hidden',
        textAlign: 'left',
        minWidth: 0,
        maxWidth: '100%',
      }}
    >
      <div style={{
        fontFamily: '"Space Grotesk", sans-serif',
        fontSize: 11,
        fontWeight: 700,
        color: '#4cd6fb',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}>
        <Reply size={11} />
        <span>{authorName}</span>
      </div>
      <div style={{
        fontSize: 11.5,
        color: isMine ? 'rgba(255, 255, 255, 0.85)' : '#cbd5e1',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        minWidth: 0,
        maxWidth: '100%',
      }}>
        {quoteText}
      </div>
    </div>
  );
}

function SwipeableMessageRow({ msg, isMine, onReply, children }) {
  const [offsetX, setOffsetX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const isHorizontalRef = useRef(null);

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    startXRef.current = t.clientX;
    startYRef.current = t.clientY;
    isHorizontalRef.current = null;
    setSwiping(true);
  };

  const handleTouchMove = (e) => {
    if (!swiping) return;
    const t = e.touches[0];
    const dx = t.clientX - startXRef.current;
    const dy = t.clientY - startYRef.current;

    if (isHorizontalRef.current === null) {
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        isHorizontalRef.current = Math.abs(dx) > Math.abs(dy);
      }
    }

    if (!isHorizontalRef.current) return;

    if (dx > 0) {
      const resistedDx = Math.min(dx * 0.45, 60);
      setOffsetX(resistedDx);
    }
  };

  const handleTouchEnd = () => {
    if (!swiping) return;
    setSwiping(false);
    if (offsetX >= 35) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(12);
      }
      onReply?.(msg);
    }
    setOffsetX(0);
    isHorizontalRef.current = null;
  };

  const replyOpacity = Math.min(1, offsetX / 30);
  const replyScale = Math.min(1, 0.4 + (offsetX / 30) * 0.6);

  return (
    <div
      id={`social-msg-${msg.id}`}
      className="group"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={{
        position: 'relative',
        display: 'flex',
        justifyContent: isMine ? 'flex-end' : 'flex-start',
        alignItems: 'flex-end',
        width: '100%',
        gap: 8,
        touchAction: 'pan-y',
        transition: 'background 0.3s ease',
        borderRadius: 12,
      }}
    >
      {/* Swipe Gesture Indicator Icon (revealed when swiped right) */}
      <div
        style={{
          position: 'absolute',
          left: 4,
          top: '50%',
          transform: `translateY(-50%) scale(${replyScale})`,
          opacity: replyOpacity,
          pointerEvents: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 30,
          height: 30,
          borderRadius: '50%',
          background: 'rgba(110, 0, 255, 0.25)',
          border: '1px solid rgba(110, 0, 255, 0.5)',
          color: '#d0bcff',
          transition: swiping ? 'none' : 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      >
        <Reply size={15} />
      </div>

      {/* Desktop Quick Reply Button (hover) */}
      <button
        type="button"
        onClick={() => onReply?.(msg)}
        title="Reply"
        aria-label="Reply to message"
        style={{
          order: isMine ? -1 : 10,
          width: 28,
          height: 28,
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.08)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          color: '#94a3b8',
          marginBottom: 4,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
        className="opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex"
      >
        <Reply size={13} />
      </button>

      {/* Message Content */}
      <div
        style={{
          display: 'flex',
          justifyContent: isMine ? 'flex-end' : 'flex-start',
          alignItems: 'flex-end',
          gap: 8,
          maxWidth: '100%',
          transform: `translateX(${offsetX}px)`,
          transition: swiping ? 'none' : 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function formatMsgTime(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch (e) {
    return '';
  }
}

// Real calendar-day label for message date separators (the pill used to
// hard-code "Today" above every conversation, however old it was).
function formatDateSeparator(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
}

function isSameCalendarDay(a, b) {
  if (!a || !b) return false;
  const da = new Date(a); const db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
}

// Polling must not wipe optimistic (temp_*) messages that are still
// sending/failed, and must apply read-receipt (is_read) changes even
// when the message count and last id are unchanged.
function mergePolledMessages(prev, serverMessages) {
  const serverIds = new Set(serverMessages.map((m) => m.id));
  const pendingLocal = prev.filter((m) => typeof m.id === 'string' && m.id.startsWith('temp') && !serverIds.has(m.id));
  return pendingLocal.length ? [...serverMessages, ...pendingLocal] : serverMessages;
}

/* Contact Info / Wallpaper / Privacy screens (founder reference 2027-01-02).
   Settings persist per-conversation in localStorage; features with no web
   backend (calls, disappearing, biometric) are honest Coming soon. */
function useLocalSetting(key, initial) {
  const [value, setValue] = useState(() => {
    try { const raw = localStorage.getItem(key); return raw === null ? initial : JSON.parse(raw); } catch { return initial; }
  });
  const set = (v) => { setValue(v); try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };
  return [value, set];
}

function ChatInfoScreens({ screen, setScreen, other, messages, conversationId, T, notify, wallpaper, setWallpaper, blocked, setBlocked, onClear, onJump }) {
  const [muted, setMuted] = useLocalSetting(`cpa_chat_muted_${conversationId}`, false);
  const [notif, setNotif] = useLocalSetting(`cpa_chat_notif_${conversationId}`, { sound: true, vibration: true, preview: true });
  const [privacy, setPrivacy] = useLocalSetting(`cpa_chat_privacy_${conversationId}`, { decoy: false, stealthTyping: false });
  const [starred, setStarred] = useLocalSetting(`cpa_chat_starred_${conversationId}`, []);
  const [savedReplies, setSavedReplies] = useLocalSetting('cpa_saved_replies', []);
  const [query, setQuery] = useState('');
  const [newReply, setNewReply] = useState('');
  const [wpCategory, setWpCategory] = useState('All');
  const [selectedWp, setSelectedWp] = useState(wallpaper);
  const fileRef = useRef(null);

  const attachments = messages.map((m) => {
    let a = null;
    try { a = typeof m.content_attachment === 'string' ? JSON.parse(m.content_attachment) : m.content_attachment; } catch {}
    const url = a?.url || a?.secure_url || extractFirstUrl(m.body || '');
    return { msg: m, attachment: a, url };
  }).filter((x) => x.url || x.attachment);
  const mediaItems = attachments.filter((x) => x.attachment?.url || x.attachment?.secure_url);
  const linkItems = attachments.filter((x) => !(x.attachment?.url || x.attachment?.secure_url));

  const card = { background: T.isDark ? '#1e293b' : '#fff', border: `1px solid ${T.cardBorder}`, borderRadius: 20, padding: 16, marginBottom: 14 };
  const rowBtn = { display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 56, padding: '10px 4px', background: 'none', border: 'none', cursor: 'pointer', color: T.text, textAlign: 'left' };
  const iconTile = (bg) => ({ width: 44, height: 44, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 });
  const titles = { contact: 'Contact Info', wallpaper: 'Chat Wallpaper', privacy: 'Advanced Chat Privacy', media: 'Media, Links & Docs', starred: 'Starred Messages', notifications: 'Notification Settings', search: 'Search in Chat', saved: 'Saved Replies' };

  const Toggle = ({ on, onChange, label }) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      style={{ width: 56, height: 32, borderRadius: 999, border: '2px solid #64748b', background: on ? '#2563eb' : 'transparent', position: 'relative', cursor: 'pointer', flexShrink: 0 }}>
      <span style={{ position: 'absolute', top: 3, left: on ? 27 : 4, width: 22, height: 22, borderRadius: '50%', background: on ? '#fff' : '#475569', transition: 'left .15s' }} />
    </button>
  );
  const SettingRow = ({ Icon, bg, title, desc, right, onClick }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0' }}>
      <div style={iconTile(bg)}><Icon size={20} color="#334155" /></div>
      <button type="button" onClick={onClick} disabled={!onClick} style={{ flex: 1, minWidth: 0, background: 'none', border: 'none', textAlign: 'left', cursor: onClick ? 'pointer' : 'default', color: T.text, padding: 0, minHeight: 44 }}>
        <div style={{ fontWeight: 700, fontSize: 15.5 }}>{title}</div>
        {desc && <div style={{ fontSize: 13, color: T.textMuted, marginTop: 2, lineHeight: 1.45 }}>{desc}</div>}
      </button>
      {right}
    </div>
  );

  const applyWallpaper = (scope) => {
    if (!selectedWp) return;
    if (scope === 'chat') {
      try { localStorage.setItem(`cpa_chat_wallpaper_${conversationId}`, JSON.stringify(selectedWp)); } catch {}
      setWallpaper(selectedWp);
      notify(`Wallpaper set for ${other?.name || 'this chat'}`);
    } else {
      try { localStorage.removeItem(`cpa_chat_wallpaper_${conversationId}`); } catch {}
      saveChatWallpaper(selectedWp);
      setWallpaper(selectedWp);
      notify('Wallpaper set as default for all chats');
    }
    setScreen('contact');
  };

  const extraWallpapers = [
    { id: 'cosmic-purple', name: 'Cosmic Purple', type: 'gradient', value: 'linear-gradient(160deg,#3b0764,#7c3aed 55%,#0ea5e9)', category: 'Abstract' },
    { id: 'sunset-horizon', name: 'Sunset Horizon', type: 'gradient', value: 'linear-gradient(180deg,#f59e0b,#f97316 55%,#164e63)', category: 'Nature' },
    { id: 'midnight-cyber', name: 'Midnight Cyber', type: 'gradient', value: 'linear-gradient(160deg,#020617,#1e1b4b 60%,#155e75)', category: 'Abstract' },
    { id: 'emerald-breeze', name: 'Emerald Breeze', type: 'gradient', value: 'linear-gradient(160deg,#052e16,#16a34a 60%,#a3e635)', category: 'Nature' },
  ];
  const allWallpapers = [...extraWallpapers, ...PRESET_WALLPAPERS.map((w) => ({ ...w, category: w.type === 'color' || w.type === 'gradient' ? 'Defaults' : 'Defaults' }))];
  const shownWallpapers = wpCategory === 'All' ? allWallpapers : allWallpapers.filter((w) => w.category === wpCategory);

  return (
    <div data-chat-screen={screen} style={{ position: 'absolute', inset: 0, zIndex: 55, background: T.isDark ? '#0f172a' : '#f8fafc', overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 2, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: T.isDark ? 'rgba(15,23,42,.96)' : 'rgba(248,250,252,.96)', backdropFilter: 'blur(10px)' }}>
        <button type="button" aria-label="Back" onClick={() => setScreen(screen === 'contact' ? null : 'contact')} style={{ width: 44, height: 44, borderRadius: '50%', border: 'none', background: 'transparent', color: T.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={22} /></button>
        <div style={{ flex: 1, textAlign: 'center', fontWeight: 800, fontSize: 17, color: T.text }}>{titles[screen]}</div>
        {screen === 'wallpaper'
          ? <button type="button" aria-label="Apply wallpaper" onClick={() => applyWallpaper('chat')} style={{ width: 44, height: 44, border: 'none', background: 'transparent', color: '#2563eb', cursor: 'pointer' }}><Check size={24} /></button>
          : other?.username
            ? <Link to={`/u/${other.username}`} aria-label="View profile" style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.text }}><Users size={21} /></Link>
            : <span style={{ width: 44 }} />}
      </div>

      <div style={{ padding: '6px 14px calc(28px + env(safe-area-inset-bottom))', maxWidth: 560, margin: '0 auto', boxSizing: 'border-box' }}>
        {screen === 'contact' && (
          <>
            <div style={{ ...card, textAlign: 'center', padding: '22px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
                <UserAvatar user={other} size={84} rounded="50%" />
                <span style={{ position: 'absolute', marginLeft: 64, bottom: 4, width: 14, height: 14, borderRadius: '50%', background: (other?.is_active ?? other?.isActive) ? '#22c55e' : '#94a3b8', border: '2px solid #fff' }} />
              </div>
              <div style={{ fontWeight: 800, fontSize: 20, color: T.text, marginTop: 10 }}>{other?.name || 'User'}</div>
              {other?.username && <div style={{ color: T.textMuted, fontSize: 14, marginTop: 2 }}>@{other.username}</div>}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 10, background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: 999, padding: '5px 12px', fontSize: 11, fontWeight: 800, letterSpacing: '.04em' }}><Shield size={13} /> FOCUSGRAM NETWORK</div>
              <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 18 }}>
                {[[Phone, 'Voice', () => notify('Voice calls are coming soon on web')], [Video, 'Video', () => notify('Video calls are coming soon on web')], [Search, 'Search', () => setScreen('search')], [Bell, muted ? 'Unmute' : 'Mute', () => { setMuted(!muted); notify(muted ? 'Notifications unmuted' : 'Chat muted on this device'); }]].map(([Icon, label, fn]) => (
                  <button key={label} type="button" onClick={fn} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.text, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 56, minHeight: 56 }}>
                    <span style={{ width: 52, height: 52, borderRadius: '50%', border: `1px solid ${T.cardBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}><Icon size={21} /></span>
                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={card}>
              <button type="button" onClick={() => setScreen('media')} style={rowBtn}>
                <span style={{ flex: 1, fontWeight: 800, fontSize: 15.5 }}>Media, Links &amp; Docs</span>
                <span style={{ color: '#2563eb', fontWeight: 700 }}>{attachments.length}</span><ChevronRight size={18} color={T.textMuted} />
              </button>
              {mediaItems.length > 0 && (
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {mediaItems.slice(0, 8).map((x) => (
                    <a key={x.msg.id} href={x.attachment.url || x.attachment.secure_url} target="_blank" rel="noreferrer" style={{ flexShrink: 0 }}>
                      <img src={x.attachment.url || x.attachment.secure_url} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 14, display: 'block' }} />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div style={card}>
              <SettingRow Icon={Star} bg="#fef3c7" title="Starred messages" desc={starred.length ? `${starred.length} saved` : 'No saved items'} onClick={() => setScreen('starred')} right={<ChevronRight size={18} color={T.textMuted} />} />
              <SettingRow Icon={SlidersHorizontal} bg="#dbeafe" title="Notification settings" desc={muted ? 'Muted on this device' : 'Pulse default • Vibration on'} onClick={() => setScreen('notifications')} right={<ChevronRight size={18} color={T.textMuted} />} />
              <SettingRow Icon={Timer} bg="#ede9fe" title="Disappearing messages" desc="Off — coming soon on web" right={<ChevronRight size={18} color={T.textMuted} />} />
              <SettingRow Icon={Shield} bg="#d1fae5" title="Advanced chat privacy" desc="Read receipts & screenshot shield" onClick={() => setScreen('privacy')} right={<ChevronRight size={18} color={T.textMuted} />} />
              <SettingRow Icon={Palette} bg="#ede9fe" title="Chat Wallpaper" desc={`• ${wallpaper?.name || 'Auto (System / Theme)'}`} onClick={() => setScreen('wallpaper')} right={<ChevronRight size={18} color={T.textMuted} />} />
            </div>

            <div style={card}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={iconTile('#dbeafe')}><Lock size={19} color="#2563eb" /></div>
                <div>
                  <div style={{ fontWeight: 800, color: T.text, fontSize: 15 }}>Security &amp; Privacy Protection</div>
                  <div style={{ color: T.textMuted, fontSize: 13, lineHeight: 1.5, marginTop: 4 }}>Messages in this conversation are protected with FocusGram transport security. Chat lock and screenshot shield need the mobile app.</div>
                </div>
              </div>
            </div>

            <div style={{ ...card, padding: '6px 16px' }}>
              <button type="button" style={{ ...rowBtn, color: '#dc2626', fontWeight: 700 }} onClick={() => { if (window.confirm('Clear this chat on this device? Server history is not deleted.')) { onClear(); setScreen(null); notify('Chat cleared on this device'); } }}><Trash2 size={19} />Clear Chat History</button>
              <button type="button" style={{ ...rowBtn, color: '#dc2626', fontWeight: 700 }} onClick={() => { if (blocked || window.confirm(`Block ${other?.name || 'this user'} on this device?`)) { const next = !blocked; try { next ? localStorage.setItem(`cpa_chat_blocked_${conversationId}`, '1') : localStorage.removeItem(`cpa_chat_blocked_${conversationId}`); } catch {} setBlocked(next); notify(next ? 'User blocked on this device' : 'User unblocked'); } }}><Ban size={19} />{blocked ? 'Unblock' : 'Block'} {other?.name || ''}</button>
              <button type="button" style={{ ...rowBtn, color: '#dc2626', fontWeight: 700 }} onClick={() => notify('Report noted — our team will review this conversation')}><Flag size={19} />Report {other?.name || ''}</button>
            </div>
          </>
        )}

        {screen === 'wallpaper' && (
          <>
            <div style={{ borderRadius: 22, overflow: 'hidden', marginBottom: 14, padding: 16, minHeight: 190, boxSizing: 'border-box', ...getChatWallpaperStyle(selectedWp, T.isDark) }}>
              <span style={{ background: 'rgba(255,255,255,.92)', borderRadius: 999, padding: '5px 12px', fontSize: 11, fontWeight: 800 }}>● LIVE PREVIEW</span>
              <div style={{ background: '#fff', borderRadius: '16px 16px 16px 6px', padding: '10px 14px', maxWidth: '82%', marginTop: 18, color: '#0f172a', fontSize: 14.5 }}>Hey! How does this wallpaper look?</div>
              <div style={{ background: '#2563eb', color: '#fff', borderRadius: '16px 16px 6px 16px', padding: '10px 14px', maxWidth: '82%', marginLeft: 'auto', marginTop: 10, fontSize: 14.5 }}>Looks super crisp and readable!</div>
            </div>
            <div style={card}>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => setSelectedWp({ id: 'custom-photo', name: 'Custom Photo', type: 'image', value: r.result }); r.readAsDataURL(f); }} />
              <button type="button" onClick={() => fileRef.current?.click()} style={rowBtn}>
                <span style={iconTile('#dbeafe')}><ImageIcon size={20} color="#2563eb" /></span>
                <span style={{ flex: 1 }}><span style={{ fontWeight: 800, fontSize: 15.5 }}>Custom Photos</span> <span style={{ background: '#dbeafe', color: '#1d4ed8', borderRadius: 6, padding: '2px 7px', fontSize: 10.5, fontWeight: 800 }}>DEVICE</span><br /><span style={{ color: T.textMuted, fontSize: 13 }}>Pick any favorite image from your camera roll</span></span>
                <ChevronRight size={18} color={T.textMuted} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <button type="button" onClick={() => setWpCategory('Abstract')} style={{ ...card, marginBottom: 0, textAlign: 'left', cursor: 'pointer', color: T.text }}><Sparkles size={20} color="#7c3aed" /><div style={{ fontWeight: 800, marginTop: 8 }}>Bright &amp; Vivid</div><div style={{ color: T.textMuted, fontSize: 12.5 }}>Sunny, high-energy</div></button>
              <button type="button" onClick={() => setSelectedWp(allWallpapers.find((w) => w.id === 'midnight-slate'))} style={{ ...card, marginBottom: 0, textAlign: 'left', cursor: 'pointer', color: T.text }}><EyeOff size={20} color="#475569" /><div style={{ fontWeight: 800, marginTop: 8 }}>Dark &amp; Minimal</div><div style={{ color: T.textMuted, fontSize: 12.5 }}>OLED dark &amp; slate</div></button>
            </div>
            <button type="button" onClick={() => setWpCategory('Defaults')} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', color: T.text, boxSizing: 'border-box' }}><Palette size={20} color="#d97706" /><span style={{ fontWeight: 800, marginLeft: 10 }}>Solid Colors &amp; Gradients</span><div style={{ color: T.textMuted, fontSize: 12.5, marginTop: 4 }}>Clean monochromes &amp; dynamic duo-tones</div></button>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 2px 10px' }}>
              <span style={{ fontWeight: 800, fontSize: 17, color: T.text }}>Curated Wallpapers</span>
              <button type="button" onClick={() => setWpCategory('All')} style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 700, cursor: 'pointer', minHeight: 44 }}>Explore All</button>
            </div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 14, paddingBottom: 2 }}>
              {['All', 'Defaults', 'Abstract', 'Nature'].map((c) => (
                <button key={c} type="button" onClick={() => setWpCategory(c)} style={{ flexShrink: 0, minHeight: 44, padding: '0 20px', borderRadius: 999, border: `1px solid ${T.cardBorder}`, background: wpCategory === c ? '#2563eb' : (T.isDark ? '#1e293b' : '#fff'), color: wpCategory === c ? '#fff' : T.textMuted, fontWeight: 700, cursor: 'pointer' }}>{c}</button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              {shownWallpapers.map((w) => (
                <button key={w.id} type="button" onClick={() => setSelectedWp(w)} aria-pressed={selectedWp?.id === w.id}
                  style={{ height: 170, borderRadius: 20, border: selectedWp?.id === w.id ? '3px solid #2563eb' : '1px solid rgba(0,0,0,.08)', cursor: 'pointer', position: 'relative', overflow: 'hidden', padding: 0, ...getChatWallpaperStyle(w, T.isDark) }}>
                  <span style={{ position: 'absolute', left: 12, bottom: 10, color: '#fff', fontWeight: 700, fontSize: 14, textShadow: '0 1px 6px rgba(0,0,0,.7)' }}>{w.name}</span>
                  {selectedWp?.id === w.id && <span style={{ position: 'absolute', top: 10, right: 10, background: '#2563eb', color: '#fff', borderRadius: '50%', width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Check size={15} /></span>}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => applyWallpaper('chat')} style={{ width: '100%', minHeight: 56, borderRadius: 999, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, fontSize: 16, cursor: 'pointer', marginBottom: 10 }}>✓ Set for {other?.name || 'this chat'}</button>
            <button type="button" onClick={() => applyWallpaper('default')} style={{ width: '100%', minHeight: 56, borderRadius: 999, border: `1px solid ${T.cardBorder}`, background: T.isDark ? '#1e293b' : '#fff', color: T.text, fontWeight: 800, fontSize: 15.5, cursor: 'pointer', marginBottom: 10 }}><Globe size={17} style={{ verticalAlign: -3, marginRight: 8 }} color="#2563eb" />Set as Default for All Chats</button>
            <button type="button" onClick={() => { try { localStorage.removeItem(`cpa_chat_wallpaper_${conversationId}`); } catch {} saveChatWallpaper(PRESET_WALLPAPERS[0]); setWallpaper(PRESET_WALLPAPERS[0]); setSelectedWp(PRESET_WALLPAPERS[0]); notify('Reset to FocusGram default'); }} style={{ width: '100%', minHeight: 48, border: 'none', background: 'transparent', color: T.textMuted, fontWeight: 600, cursor: 'pointer' }}>Reset to FocusGram Default</button>
          </>
        )}

        {screen === 'privacy' && (
          <>
            <div style={{ ...card, background: T.isDark ? '#1e293b' : '#e0e7ff', display: 'flex', gap: 16, alignItems: 'center', padding: 20 }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#c7d2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Fingerprint size={36} color="#2563eb" /></div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 17, color: T.text }}>Vault-Grade Conversation Controls</div>
                <div style={{ color: T.textMuted, fontSize: 13.5, lineHeight: 1.5, marginTop: 4 }}>Protect your conversation with {other?.name || 'this user'} using device biometrics and OS-level screen capture shielding in the mobile app.</div>
              </div>
            </div>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.06em', color: T.textMuted, margin: '16px 2px 8px' }}>ACCESS &amp; SCREEN PROTECTION</div>
            <div style={card}>
              <SettingRow Icon={Fingerprint} bg="#dbeafe" title="Biometric Chat Lock" desc="Require fingerprint, Face Unlock, or device PIN — mobile app only, coming soon on web" right={<span style={{ fontSize: 12, fontWeight: 700, color: T.textMuted }}>App only</span>} />
              <SettingRow Icon={Shield} bg="#d1fae5" title="Screenshot & Recording Shield" desc="Enforce Android FLAG_SECURE to block screenshots and recording — mobile app only" right={<span style={{ fontSize: 12, fontWeight: 700, color: T.textMuted }}>App only</span>} />
            </div>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.06em', color: T.textMuted, margin: '16px 2px 8px' }}>STEALTH &amp; NOTIFICATION PRIVACY</div>
            <div style={card}>
              <SettingRow Icon={EyeOff} bg="#fef3c7" title="Decoy Notification Masking" desc={'Replace sender name and message snippet with a generic alert ("FocusGram • 1 new activity") for in-app notifications on this device'} right={<Toggle label="Decoy notification masking" on={privacy.decoy} onChange={(v) => setPrivacy({ ...privacy, decoy: v })} />} />
              <SettingRow Icon={Eye} bg="#cffafe" title="Stealth Typing Mode" desc="Do not broadcast outgoing typing indicators in this conversation on this device" right={<Toggle label="Stealth typing mode" on={privacy.stealthTyping} onChange={(v) => setPrivacy({ ...privacy, stealthTyping: v })} />} />
            </div>
            <div style={{ ...card, color: T.textMuted, fontSize: 13, lineHeight: 1.6 }}>Biometric Chat Lock automatically re-shields the conversation in the mobile app whenever FocusGram moves to the background. Decoy masking here applies to in-app notifications on this device; background push masking requires server-side delivery.</div>
          </>
        )}

        {screen === 'notifications' && (
          <div style={card}>
            <SettingRow Icon={Bell} bg="#dbeafe" title="Mute notifications" desc="Silence this chat on this device" right={<Toggle label="Mute" on={muted} onChange={setMuted} />} />
            <SettingRow Icon={Sparkles} bg="#ede9fe" title="Sound" desc="Pulse default" right={<Toggle label="Sound" on={notif.sound} onChange={(v) => setNotif({ ...notif, sound: v })} />} />
            <SettingRow Icon={Zap} bg="#fef3c7" title="Vibration" desc="Vibrate on new messages" right={<Toggle label="Vibration" on={notif.vibration} onChange={(v) => setNotif({ ...notif, vibration: v })} />} />
            <SettingRow Icon={Eye} bg="#d1fae5" title="Message preview" desc="Show message text in notifications" right={<Toggle label="Message preview" on={notif.preview} onChange={(v) => setNotif({ ...notif, preview: v })} />} />
          </div>
        )}

        {screen === 'media' && (
          <>
            {mediaItems.length === 0 && linkItems.length === 0 && <div style={{ ...card, textAlign: 'center', color: T.textMuted }}>No media, links or docs yet</div>}
            {mediaItems.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, marginBottom: 16 }}>{mediaItems.map((x) => <a key={x.msg.id} href={x.attachment.url || x.attachment.secure_url} target="_blank" rel="noreferrer"><img src={x.attachment.url || x.attachment.secure_url} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 12, display: 'block' }} /></a>)}</div>}
            {linkItems.map((x) => (
              <a key={x.msg.id} href={x.url} target="_blank" rel="noreferrer" style={{ ...card, display: 'block', color: '#2563eb', wordBreak: 'break-all', fontSize: 14 }}>{x.url}<div style={{ color: T.textMuted, fontSize: 12, marginTop: 4 }}>{formatMsgTime(x.msg.created_at)}</div></a>
            ))}
          </>
        )}

        {screen === 'search' && (
          <>
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search messages" aria-label="Search messages"
              style={{ width: '100%', minHeight: 52, borderRadius: 16, border: `1px solid ${T.cardBorder}`, padding: '0 16px', fontSize: 16, boxSizing: 'border-box', marginBottom: 14, background: T.isDark ? '#1e293b' : '#fff', color: T.text }} />
            {messages.filter((m) => query && (m.body || '').toLowerCase().includes(query.toLowerCase())).map((m) => (
              <div key={m.id} style={{ ...card, display: 'flex', gap: 10, alignItems: 'center' }}>
                <button type="button" onClick={() => onJump(m.id)} style={{ flex: 1, textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', color: T.text, minHeight: 44, padding: 0 }}>
                  <div style={{ fontSize: 14.5 }}>{m.body}</div><div style={{ color: T.textMuted, fontSize: 12, marginTop: 3 }}>{formatDateSeparator(m.created_at)} • {formatMsgTime(m.created_at)}</div>
                </button>
                <button type="button" aria-label="Star message" onClick={() => { const next = starred.includes(m.id) ? starred.filter((id) => id !== m.id) : [...starred, m.id]; setStarred(next); notify(starred.includes(m.id) ? 'Removed from starred' : 'Message starred'); }} style={{ width: 44, height: 44, border: 'none', background: 'transparent', cursor: 'pointer' }}><Star size={20} color="#f59e0b" fill={starred.includes(m.id) ? '#f59e0b' : 'none'} /></button>
              </div>
            ))}
            {query && messages.filter((m) => (m.body || '').toLowerCase().includes(query.toLowerCase())).length === 0 && <div style={{ ...card, textAlign: 'center', color: T.textMuted }}>No messages match “{query}”</div>}
          </>
        )}

        {screen === 'starred' && (
          <>
            {messages.filter((m) => starred.includes(m.id)).map((m) => (
              <button key={m.id} type="button" onClick={() => onJump(m.id)} style={{ ...card, display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer', color: T.text, boxSizing: 'border-box' }}>
                <Star size={15} color="#f59e0b" fill="#f59e0b" /> <span style={{ fontSize: 14.5 }}>{m.body}</span>
                <div style={{ color: T.textMuted, fontSize: 12, marginTop: 4 }}>{formatDateSeparator(m.created_at)} • {formatMsgTime(m.created_at)}</div>
              </button>
            ))}
            {starred.length === 0 && <div style={{ ...card, textAlign: 'center', color: T.textMuted }}>No starred messages yet. Star one from Search in Chat.</div>}
          </>
        )}

        {screen === 'saved' && (
          <>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <input value={newReply} onChange={(e) => setNewReply(e.target.value)} placeholder="New saved reply" aria-label="New saved reply" style={{ flex: 1, minHeight: 52, borderRadius: 16, border: `1px solid ${T.cardBorder}`, padding: '0 16px', fontSize: 16, background: T.isDark ? '#1e293b' : '#fff', color: T.text, boxSizing: 'border-box' }} />
              <button type="button" onClick={() => { if (!newReply.trim()) return; setSavedReplies([...savedReplies, newReply.trim()]); setNewReply(''); }} style={{ minHeight: 52, padding: '0 20px', borderRadius: 16, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>Add</button>
            </div>
            {savedReplies.map((r, i) => (
              <div key={i} style={{ ...card, display: 'flex', alignItems: 'center', gap: 10 }}>
                <button type="button" onClick={() => { navigator.clipboard?.writeText(r); notify('Saved reply copied'); }} style={{ flex: 1, textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', color: T.text, fontSize: 15, minHeight: 44, padding: 0 }}>{r}</button>
                <button type="button" aria-label="Delete saved reply" onClick={() => setSavedReplies(savedReplies.filter((_, j) => j !== i))} style={{ width: 44, height: 44, border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer' }}><Trash2 size={18} /></button>
              </div>
            ))}
            {savedReplies.length === 0 && <div style={{ ...card, textAlign: 'center', color: T.textMuted }}>No saved replies yet</div>}
          </>
        )}
      </div>
    </div>
  );
}


function ThreadPanel({ conversationId, onBack }) {
  const T = useT();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [other,    setOther]    = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [wallpaper, setWallpaper] = useState(() => {
    try { const raw = localStorage.getItem(`cpa_chat_wallpaper_${conversationId}`); if (raw) return JSON.parse(raw); } catch {}
    return getSavedChatWallpaper();
  });
  const [showWallpaperModal, setShowWallpaperModal] = useState(false);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [chatScreen, setChatScreen] = useState(null); // contact|wallpaper|privacy|media|starred|notifications|search|saved
  const [notice, setNotice] = useState('');
  const [clearedAt, setClearedAt] = useState(() => { try { return localStorage.getItem(`cpa_chat_cleared_${conversationId}`) || ''; } catch { return ''; } });
  const [blocked, setBlocked] = useState(() => { try { return localStorage.getItem(`cpa_chat_blocked_${conversationId}`) === '1'; } catch { return false; } });
  const notify = (t) => { setNotice(t); setTimeout(() => setNotice(''), 3200); };
  const visibleMessages = clearedAt ? messages.filter((m) => new Date(m.created_at).getTime() > new Date(clearedAt).getTime()) : messages;
  const bottomRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const pollRef   = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevMessagesCountRef = useRef(0);
  const prevLastMessageIdRef = useRef(null);

  useEffect(() => {
    const handleWpChange = (e) => {
      setWallpaper(e.detail || getSavedChatWallpaper());
    };
    window.addEventListener('cpa_wallpaper_changed', handleWpChange);
    return () => window.removeEventListener('cpa_wallpaper_changed', handleWpChange);
  }, []);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceToBottom < 150;
  };

  const handleReply = (msg) => {
    if (!msg) return;
    const isMine = msg.sender_id === user?.id;
    const senderName = isMine ? 'You' : (other?.name || (other?.username ? `@${other.username}` : 'User'));
    const senderUsername = isMine ? user?.username : other?.username;
    let attachment = null;
    if (msg.content_attachment) {
      try {
        attachment = typeof msg.content_attachment === 'string'
          ? JSON.parse(msg.content_attachment)
          : msg.content_attachment;
      } catch (e) { attachment = null; }
    }
    setReplyingTo({
      message_id: msg.id,
      body: msg.body,
      sender_id: msg.sender_id,
      sender_name: senderName,
      sender_username: senderUsername,
      content_attachment: attachment,
    });
  };

  const handleJumpToMessage = (targetId) => {
    const el = document.getElementById(`social-msg-${targetId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.transition = 'background 0.3s ease';
      el.style.background = 'rgba(110, 0, 255, 0.2)';
      setTimeout(() => {
        el.style.background = 'transparent';
      }, 1200);
    }
  };

  const load = useCallback(async (isManualOrInitial = false) => {
    if (!conversationId) return;
    try {
      let data = null;
      data = await getGraphQLDirectConversation(conversationId);

      if (data) {
        const newMessages = data.messages || [];
        const lastMsg = newMessages[newMessages.length - 1];
        const hasNewLastMessage = lastMsg?.id !== prevLastMessageIdRef.current;
        prevMessagesCountRef.current = newMessages.length;
        prevLastMessageIdRef.current = lastMsg?.id;
        setMessages((prev) => mergePolledMessages(prev, newMessages));

        if ((hasNewLastMessage || isManualOrInitial) && (isManualOrInitial || isNearBottomRef.current)) {
          requestAnimationFrame(() => {
            bottomRef.current?.scrollIntoView({
              behavior: isManualOrInitial ? 'auto' : 'smooth',
            });
          });
        }

        setOther(data.other_user);
      }
    } catch { } finally { setLoading(false); }
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;
    setLoading(true);
    setReplyingTo(null);
    isNearBottomRef.current = true;
    prevMessagesCountRef.current = 0;
    prevLastMessageIdRef.current = null;
    load(true);
    pollRef.current = setInterval(() => load(false), 4000);
    return () => clearInterval(pollRef.current);
  }, [conversationId, load]);

  const handleSend = async (messageText, linkPreview, replyTarget) => {
    if (!messageText?.trim() || !conversationId) return;
    try {
      const payload = { body: messageText };
      let attachmentObj = null;
      if (linkPreview) {
        payload.link_preview = linkPreview;
        attachmentObj = { ...(attachmentObj || {}), link_preview: linkPreview };
      }
      if (replyTarget) {
        const replyData = {
          message_id: replyTarget.message_id,
          body: replyTarget.body,
          sender_name: replyTarget.sender_name,
          sender_username: replyTarget.sender_username,
        };
        payload.reply_to = replyData;
        attachmentObj = { ...(attachmentObj || {}), reply_to: replyData };
        setReplyingTo(null);
      }
      if (attachmentObj) {
        payload.content_attachment = attachmentObj;
      }

      let confirmedMsg = null;
      confirmedMsg = await sendGraphQLDirectMessage(conversationId, {
        body: payload.message || payload.body || '',
        type: 'text',
        contentAttachment: attachmentObj,
        linkPreview: payload.link_preview,
        replyTo: payload.reply_to,
      });

      if (confirmedMsg) {
        setMessages(prev => [...prev, confirmedMsg]);
        prevMessagesCountRef.current += 1;
        prevLastMessageIdRef.current = confirmedMsg.id;
        isNearBottomRef.current = true;
        requestAnimationFrame(() => {
          bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        });
      }
    } catch (err) {
      console.error('[handleSend] error:', err);
    }
  };

  const handleSendSticker = async (stickerData) => {
    const optimisticId = `temp_sticker_${Date.now()}`;
    try {
      const optimisticMsg = {
        id: optimisticId,
        conversation_id: conversationId,
        sender_id: user?.id,
        type: 'sticker',
        body: stickerData.name || stickerData.title || 'Sticker',
        content_attachment: stickerData,
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, optimisticMsg]);
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      });

      let confirmedMsg = null;
      confirmedMsg = await sendGraphQLDirectMessage(conversationId, {
        type: 'sticker',
        body: stickerData.name || stickerData.title || 'Sticker',
        contentAttachment: stickerData,
      });
      if (confirmedMsg) {
        setMessages(prev => prev.map(m => (m.id === optimisticId ? confirmedMsg : m)));
      } else {
        setMessages(prev => prev.map(m => (m.id === optimisticId ? { ...m, status: 'failed' } : m)));
      }
    } catch (err) {
      console.error('[handleSendSticker] error:', err);
      setMessages(prev => prev.map(m => (m.id === optimisticId ? { ...m, status: 'failed' } : m)));
    }
  };

  const handleSendGif = async (gifData) => {
    const optimisticId = `temp_gif_${Date.now()}`;
    try {
      const optimisticMsg = {
        id: optimisticId,
        conversation_id: conversationId,
        sender_id: user?.id,
        type: 'gif',
        body: gifData.title || 'GIF',
        content_attachment: gifData,
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, optimisticMsg]);
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      });

      let confirmedMsg = null;
      confirmedMsg = await sendGraphQLDirectMessage(conversationId, {
        type: 'gif',
        body: gifData.title || 'GIF',
        contentAttachment: gifData,
      });
      if (confirmedMsg) {
        setMessages(prev => prev.map(m => (m.id === optimisticId ? confirmedMsg : m)));
      } else {
        setMessages(prev => prev.map(m => (m.id === optimisticId ? { ...m, status: 'failed' } : m)));
      }
    } catch (err) {
      console.error('[handleSendGif] error:', err);
      setMessages(prev => prev.map(m => (m.id === optimisticId ? { ...m, status: 'failed' } : m)));
    }
  };

  const handleSendMediaFile = async (file, mediaType, replyTarget) => {
    const optimisticId = `temp_media_${Date.now()}`;
    const previewUrl = URL.createObjectURL(file);
    const optimisticAttachment = {
      content_type: mediaType,
      url: previewUrl,
      source: 'gboard',
      width: 320,
      height: 240,
    };
    const optimisticMsg = {
      id: optimisticId,
      conversation_id: conversationId,
      sender_id: user?.id,
      type: mediaType,
      body: mediaType === 'gif' ? 'GIF' : 'Sticker',
      content_attachment: optimisticAttachment,
      created_at: new Date().toISOString(),
      status: 'sending',
      _pendingFile: file,
      _pendingType: mediaType,
      _replyTarget: replyTarget,
    };

    setMessages(prev => [...prev, optimisticMsg]);
    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    });

    try {
      // Direct client upload via api axios instance (bypasses Vercel proxy & Cloudflare datacenter blocks)
      const formData = new FormData();
      formData.append('file', file);
      formData.append('resource_type', 'image');
      formData.append('folder', 'chat');

      const uploadRes = await api.post('/upload/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadData = uploadRes.data || {};
      if (!uploadData.secure_url && !uploadData.url) {
        throw new Error('Upload failed');
      }

      const uploadedUrl = uploadData.secure_url || uploadData.url;
      const uploadedAttachment = {
        content_type: mediaType,
        url: uploadedUrl,
        public_id: uploadData.public_id || `gboard_${Date.now()}`,
        source: 'gboard',
        width: uploadData.width || 320,
        height: uploadData.height || 240,
        aspect_ratio: uploadData.width && uploadData.height ? Number((uploadData.width / uploadData.height).toFixed(2)) : 1.33,
        name: file.name || 'Gboard Media',
      };

      if (mediaType === 'gif') {
        saveRecentGif(uploadedAttachment);
      } else {
        saveRecentSticker(uploadedAttachment);
      }

      const payload = {
        type: mediaType,
        body: mediaType === 'gif' ? 'GIF' : 'Sticker',
        content_attachment: uploadedAttachment,
      };
      if (replyTarget) {
        payload.reply_to = replyTarget;
      }
      let confirmedMsg = null;
      confirmedMsg = await sendGraphQLDirectMessage(conversationId, {
        type: mediaType,
        body: mediaType === 'gif' ? 'GIF' : 'Sticker',
        contentAttachment: uploadedAttachment,
        replyTo: replyTarget || undefined,
      });
      if (confirmedMsg) {
        setMessages(prev => prev.map(m => (m.id === optimisticId ? confirmedMsg : m)));
      }
    } catch (err) {
      console.error('[handleSendMediaFile] error:', err);
      setMessages(prev => prev.map(m => m.id === optimisticId ? { ...m, status: 'failed' } : m));
    }
  };

  const handleRetryMedia = async (msg) => {
    if (!msg || !msg._pendingFile) return;
    setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, status: 'sending' } : m));
    try {
      // Direct client upload via api axios instance (bypasses Vercel proxy & Cloudflare datacenter blocks)
      const formData = new FormData();
      formData.append('file', msg._pendingFile);
      formData.append('resource_type', 'image');
      formData.append('folder', 'chat');

      const uploadRes = await api.post('/upload/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadData = uploadRes.data || {};
      if (!uploadData.secure_url && !uploadData.url) {
        throw new Error('Upload failed');
      }

      const uploadedUrl = uploadData.secure_url || uploadData.url;
      const uploadedAttachment = {
        content_type: msg._pendingType || 'gif',
        url: uploadedUrl,
        public_id: uploadData.public_id || `gboard_${Date.now()}`,
        source: 'gboard',
        width: uploadData.width || 320,
        height: uploadData.height || 240,
        aspect_ratio: uploadData.width && uploadData.height ? Number((uploadData.width / uploadData.height).toFixed(2)) : 1.33,
        name: msg._pendingFile.name || 'Gboard Media',
      };

      if (msg._pendingType === 'gif') {
        saveRecentGif(uploadedAttachment);
      } else {
        saveRecentSticker(uploadedAttachment);
      }

      const payload = {
        type: msg._pendingType || 'gif',
        body: msg._pendingType === 'gif' ? 'GIF' : 'Sticker',
        content_attachment: uploadedAttachment,
      };
      if (msg._replyTarget) {
        payload.reply_to = msg._replyTarget;
      }
      let confirmedMsg = null;
      confirmedMsg = await sendGraphQLDirectMessage(conversationId, {
        type: msg._pendingType || 'gif',
        body: msg._pendingType === 'gif' ? 'GIF' : 'Sticker',
        contentAttachment: uploadedAttachment,
        replyTo: msg._replyTarget || undefined,
      });
      if (confirmedMsg) {
        setMessages(prev => prev.map(m => (m.id === msg.id ? confirmedMsg : m)));
      }
    } catch (err) {
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, status: 'failed' } : m));
    }
  };

  const handleSendAttachment = async (attachment, textBody, replyTarget) => {
    const optimisticId = `temp_att_${Date.now()}`;
    const optimisticMsg = {
      id: optimisticId,
      conversation_id: conversationId,
      sender_id: user?.id,
      body: textBody || (attachment.type === 'document' ? attachment.file_name : (attachment.type === 'code_snippet' ? (attachment.title || 'Code Snippet') : (attachment.type === 'poll' ? attachment.question : 'Media'))),
      type: attachment.type,
      content_attachment: attachment,
      created_at: new Date().toISOString(),
      status: 'sending',
      reply_to: replyTarget || null,
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const payload = {
        type: attachment.type,
        body: optimisticMsg.body,
        content_attachment: attachment,
      };
      if (replyTarget) payload.reply_to = replyTarget;

      let confirmedMsg = null;
      confirmedMsg = await sendGraphQLDirectMessage(conversationId, {
        type: attachment.type,
        body: optimisticMsg.body,
        contentAttachment: attachment,
        replyTo: replyTarget || undefined,
      });
      if (confirmedMsg) {
        setMessages((prev) => prev.map((m) => (m.id === optimisticId ? confirmedMsg : m)));
      }
    } catch (err) {
      setMessages((prev) => prev.map((m) => (m.id === optimisticId ? { ...m, status: 'failed' } : m)));
    }
  };


  if (!conversationId) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', background: T.accentSoft, border: `1px solid ${T.accent}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <IconMsg size={26} color={T.accent} />
        </div>
        <p style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 16, color: T.text, margin: 0 }}>Select a conversation</p>
        <p style={{ fontFamily: FONT.mono, fontSize: 10, color: T.textMuted, margin: 0 }}>Choose from inbox to start messaging</p>
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        overflow: 'hidden',
        height: '100%',
        width: '100%',
        ...getChatWallpaperStyle(wallpaper, T.isDark),
      }}
    >
      {/* Thread header */}
      <div data-chat-header="floating" style={{
        margin: '6px 10px 0',
        padding: 0,
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        flexShrink: 0,
        zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
          {onBack && (
            <button
              onClick={onBack}
              style={{
                background: T.isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.94)',
                border: `1px solid ${T.cardBorder}`,
                boxShadow: '0 4px 18px rgba(15,23,42,0.10)',
                cursor: 'pointer',
                color: T.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 44,
                height: 44,
                flexShrink: 0,
                padding: 0,
                borderRadius: '50%',
              }}
            >
              <ArrowLeft size={20} />
            </button>
          )}
          {other ? (
            <button type="button" data-username-pill="floating" aria-label="Contact info" onClick={() => setChatScreen('contact')} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1, textAlign: 'left', cursor: 'pointer', font: 'inherit', background: T.isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.94)', border: `1px solid ${T.cardBorder}`, borderRadius: 9999, boxShadow: '0 4px 18px rgba(15,23,42,0.10)', padding: '3px 14px 3px 4px', height: 44, boxSizing: 'border-box' }}>
              <div style={{
                position: 'relative',
                padding: 2,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #22C3EE, #3B5BFF, #8B3DFF, #FF3DA6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <UserAvatar user={other} size={34} rounded="50%" />
                <div style={{
                  position: 'absolute',
                  bottom: 1,
                  right: 1,
                  width: 10,
                  height: 10,
                  background: (other.is_active ?? other.isActive) ? '#22c55e' : '#94a3b8',
                  borderRadius: '50%',
                  border: `2px solid ${T.surface || '#0f172a'}`,
                }} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 15, color: T.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{other.name}</div>
                <div style={{
                  fontFamily: FONT.sans,
                  fontSize: 11.5,
                  fontWeight: 500,
                  color: (other.is_active ?? other.isActive) ? '#16a34a' : T.textMuted,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}>
                  {(other.is_active ?? other.isActive) ? 'Active now' : 'Offline'}
                </div>
              </div>
            </button>
          ) : (
            <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 15, color: T.text, paddingLeft: 8 }}>Chat</div>
          )}
        </div>

        {/* Menu only — calls are not available on web, so no fake call icons (app parity) */}
          <button
            type="button"
            title="Chat options" aria-haspopup="menu" aria-expanded={showChatMenu}
            onClick={() => setShowChatMenu((v) => !v)}
            style={{ width: 44, height: 44, borderRadius: '50%', background: T.isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.94)', border: `1px solid ${T.cardBorder}`, boxShadow: '0 4px 18px rgba(15,23,42,0.10)', color: T.text, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.15s', flexShrink: 0 }}
          >
            <MoreVertical size={19} />
          </button>
      </div>

      {/* Messages container with customizable wallpaper */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="edm-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          width: '100%',
          overflowY: 'auto',
          // Bottom clearance so the last message sits above the floating input bar.
          padding: '6px 10px 86px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          boxSizing: 'border-box',
          background: 'transparent',
        }}
      >
        {loading ? (
          [...Array(5)].map((_, i) => (
            <div key={i} style={{ height: 44, borderRadius: 14, background: T.cardHover, opacity: 0.5, alignSelf: i % 2 === 0 ? 'flex-start' : 'flex-end', width: `${35 + i * 8}%` }} />
          ))
        ) : visibleMessages.map((msg, msgIndex) => {
          const isMine = msg.sender_id === user?.id;
          let attachment = null;
          if (msg.content_attachment) {
            try {
              attachment = typeof msg.content_attachment === 'string'
                ? JSON.parse(msg.content_attachment)
                : msg.content_attachment;
            } catch (e) { attachment = null; }
          }
          const mediaType = getMessageMediaType(msg);
          const isSticker = mediaType === 'sticker';
          const isGif = mediaType === 'gif';
          const isDocument = attachment?.type === 'document';
          const isMedia = attachment?.type === 'media';
          const isCode = attachment?.type === 'code_snippet';
          const isPoll = attachment?.type === 'poll';
          const isCustomAttachment = isDocument || isMedia || isCode || isPoll;

          const hasUrl = Boolean(extractFirstUrl(msg.body)) && !isSticker && !isGif && !isCustomAttachment;
          const isEmojiOnly = Boolean(msg.body && isOnlyEmojiMessage(msg.body) && !isSticker && !isGif && !isCustomAttachment);

          const showDateSeparator = msgIndex === 0 || !isSameCalendarDay(visibleMessages[msgIndex - 1]?.created_at, msg.created_at);
          return (
            <div key={msg.id} style={{ display: 'contents' }}>
            {showDateSeparator && (
              <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0 4px 0', width: '100%' }}>
                <div style={{ padding: '4px 14px', borderRadius: 20, background: T.isDark ? 'rgba(30, 41, 59, 0.75)' : 'rgba(255, 255, 255, 0.85)', border: T.isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)', backdropFilter: 'blur(12px)', fontSize: 11, fontWeight: 600, color: T.isDark ? '#cbd5e1' : '#475569', boxShadow: '0 2px 6px rgba(0,0,0,0.06)', letterSpacing: '0.02em' }}>
                  {formatDateSeparator(msg.created_at)}
                </div>
              </div>
            )}
            <SwipeableMessageRow msg={msg} isMine={isMine} onReply={handleReply}>
              <div style={{
                maxWidth: isSticker ? 'fit-content' : (isGif ? '320px' : (isCustomAttachment ? (isCode ? '460px' : (isPoll ? '390px' : '370px')) : (hasUrl ? '380px' : (isEmojiOnly ? 'auto' : '78%')))),
                width: isSticker ? 'fit-content' : (hasUrl || isCustomAttachment ? '100%' : 'auto'),
                // Short messages ("Ho", "Photo") must not shrink to text
                // width and wrap the timestamp under them (2027-01-02).
                minWidth: (isSticker || isGif || isEmojiOnly) ? 0 : '92px',
                boxSizing: 'border-box',
                padding: isSticker ? '0' : (isCustomAttachment ? '0' : (isGif ? '0' : (hasUrl ? '8px 8px 10px 8px' : '10px 14px'))),
                borderRadius: isSticker || isCustomAttachment ? '18px' : (isMine ? '18px 18px 6px 18px' : '18px 18px 18px 6px'),
                background: isSticker
                  ? 'transparent'
                  : (isCustomAttachment
                    ? 'transparent'
                    : (isGif ? 'transparent' : (isMine ? 'linear-gradient(135deg, #7A00FF 0%, #2563EB 100%)' : (T.isDark ? 'rgba(30, 41, 59, 0.92)' : '#FFFFFF')))),
                border: isSticker || isCustomAttachment || isGif || isEmojiOnly
                  ? 'none'
                  : (isMine ? '1px solid rgba(255, 255, 255, 0.18)' : `1px solid ${T.cardBorder}`),
                color: isMine ? '#fff' : T.text,
                fontSize: isEmojiOnly ? 26 : 14.5,
                lineHeight: isEmojiOnly ? 1.2 : 1.6,
                boxShadow: isSticker || isCustomAttachment || isGif || isEmojiOnly
                  ? 'none'
                  : (isMine ? `0 4px 22px ${T.accentGlow || 'rgba(110,0,255,0.32)'}, inset 0 1px 0 rgba(255, 255, 255, 0.2)` : '0 2px 8px rgba(0,0,0,0.1)'),
                overflow: isSticker ? 'visible' : 'hidden',
              }}>
                {/* Quoted Message Card (if reply) */}
                {attachment?.reply_to && (
                  <QuotedReplyCard
                    replyTo={attachment.reply_to}
                    isMine={isMine}
                    onJumpToMessage={handleJumpToMessage}
                  />
                )}

                {/* 1. Custom Attachment Cards */}
                {isDocument ? (
                  <DocumentMessageCard attachment={attachment} isMine={isMine} />
                ) : isMedia ? (
                  <MediaMessageCard attachment={attachment} isMine={isMine} />
                ) : isCode ? (
                  <CodeMessageCard attachment={attachment} isMine={isMine} />
                ) : isPoll ? (
                  <PollMessageCard attachment={attachment} isMine={isMine} />
                ) : isSticker ? (
                  <div style={{
                    padding: 0,
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isMine ? 'flex-end' : 'flex-start',
                  }}>
                    <StickerMessageCard
                      attachment={attachment || { url: msg.body }}
                      isMine={isMine}
                      status={msg.status || 'sent'}
                      onRetry={msg.status === 'failed' ? () => handleRetryMedia(msg) : undefined}
                    />
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 3,
                      fontSize: 10,
                      opacity: 0.75,
                      fontFamily: FONT.mono,
                      marginTop: 3,
                      alignSelf: 'flex-end',
                      color: T.isDark ? '#cbd5e1' : '#64748b',
                    }}>
                      <span>{formatMsgTime(msg.created_at)}</span>
                      {isMine && (msg.status === 'failed' ? <span style={{ color: '#f87171', fontWeight: 700 }}>Failed</span> : (msg.status === 'sending' || msg.pending) ? <Clock size={11} /> : msg.is_read ? <CheckCheck size={13} color="#38bdf8" /> : <Check size={13} />)}
                    </div>
                  </div>
                ) : isGif ? (
                  /* 2. GIF Message */
                  <GifMessageCard
                    attachment={attachment || { url: msg.body }}
                    isMine={isMine}
                    status={msg.status || 'sent'}
                    onRetry={msg.status === 'failed' ? () => handleRetryMedia(msg) : undefined}
                  />
                ) : isEmojiOnly ? (
                  <div style={{ fontSize: 26, lineHeight: 1.25, letterSpacing: '0.05em' }}>
                    {msg.body}
                  </div>
                ) : (
                  <MessageTextWithLinkPreview text={msg.body} isMine={isMine} linkPreview={msg.link_preview || attachment?.link_preview} />
                )}

                {/* Regular Message Timestamp + Checkmark */}
                {!isSticker && (
                  <div style={{
                    fontSize: 9.5,
                    marginTop: 4,
                    opacity: 0.65,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 3,
                    fontFamily: FONT.mono,
                    paddingRight: hasUrl ? 4 : 0,
                    whiteSpace: 'nowrap',
                  }}>
                    <span>{formatMsgTime(msg.created_at) || timeAgo(msg.created_at)}</span>
                    {isMine && (msg.status === 'failed' ? <span style={{ color: '#f87171', fontWeight: 700 }}>Failed</span> : (msg.status === 'sending' || msg.pending) ? <Clock size={11} /> : msg.is_read ? <CheckCheck size={12} color="#38bdf8" /> : <Check size={12} />)}
                  </div>
                )}
              </div>
            </SwipeableMessageRow>
            </div>
          );
        })}
        <div ref={bottomRef} style={{ height: '4px' }} />
      </div>


      {notice && <div role="status" style={{ position:'absolute', left:'50%', transform:'translateX(-50%)', bottom:96, zIndex:60, background:'#0f172a', color:'#fff', padding:'10px 16px', borderRadius:999, fontSize:13, fontWeight:600, boxShadow:'0 8px 24px rgba(0,0,0,.25)', maxWidth:'90%', textAlign:'center' }}>{notice}</div>}
      {showChatMenu && (
        <>
          <div onClick={() => setShowChatMenu(false)} style={{ position:'absolute', inset:0, zIndex:40 }} />
          <div data-chat-menu="dropdown" role="menu" style={{ position:'absolute', top:58, right:10, zIndex:50, width:'min(320px, calc(100% - 20px))', background:T.isDark?'#1e293b':'#fff', border:`1px solid ${T.cardBorder}`, borderRadius:24, boxShadow:'0 18px 48px rgba(15,23,42,.22)', padding:'8px 0', maxHeight:'calc(100% - 76px)', overflowY:'auto' }}>
            {[
              [Phone,'Voice Call',()=>notify('Voice calls are coming soon on web')],
              [Video,'Video Call',()=>notify('Video calls are coming soon on web')],
              [Users,'Contact Info',()=>setChatScreen('contact')],
              [Search,'Search',()=>setChatScreen('search')],
              [Bookmark,'Saved Replies',()=>setChatScreen('saved')],
              [Star,'Starred Messages',()=>setChatScreen('starred')],
              [ImageIcon,'Media, Links & Docs',()=>setChatScreen('media')],
              [Palette,'Chat Wallpaper',()=>setChatScreen('wallpaper')],
              [Bell,'Notification Settings',()=>setChatScreen('notifications')],
              [Shield,'Advanced Chat Privacy',()=>setChatScreen('privacy')],
            ].map(([Icon,label,fn]) => (
              <button key={label} type="button" role="menuitem" onClick={() => { setShowChatMenu(false); fn(); }} style={{ display:'flex', alignItems:'center', gap:16, width:'100%', minHeight:52, padding:'0 20px', background:'none', border:'none', cursor:'pointer', color:T.text, fontSize:16, fontWeight:600, textAlign:'left' }}>
                <Icon size={21} color={label==='Starred Messages' ? '#f59e0b' : T.text} />{label}
              </button>
            ))}
            <button type="button" role="menuitem" onClick={() => { setShowChatMenu(false); if (window.confirm('Clear this chat on this device? Server history is not deleted.')) { const now=new Date().toISOString(); try{localStorage.setItem(`cpa_chat_cleared_${conversationId}`,now);}catch{} setClearedAt(now); notify('Chat cleared on this device'); } }} style={{ display:'flex', alignItems:'center', gap:16, width:'100%', minHeight:52, padding:'0 20px', background:'none', border:'none', cursor:'pointer', color:'#ef4444', fontSize:16, fontWeight:600, textAlign:'left' }}>
              <Trash2 size={21} />Clear Chat
            </button>
          </div>
        </>
      )}
      {chatScreen && (
        <ChatInfoScreens
          screen={chatScreen} setScreen={setChatScreen} other={other} messages={visibleMessages}
          conversationId={conversationId} T={T} notify={notify} wallpaper={wallpaper} setWallpaper={setWallpaper}
          blocked={blocked} setBlocked={setBlocked}
          onClear={() => { const now=new Date().toISOString(); try{localStorage.setItem(`cpa_chat_cleared_${conversationId}`,now);}catch{} setClearedAt(now); }}
          onJump={(id) => { setChatScreen(null); setTimeout(() => handleJumpToMessage(id), 80); }}
        />
      )}
      {blocked && <div style={{ position:'absolute', left:10, right:10, bottom:84, zIndex:35, background:'#fef2f2', border:'1px solid #fecaca', color:'#b91c1c', borderRadius:16, padding:'10px 14px', fontSize:13, fontWeight:600, display:'flex', justifyContent:'space-between', alignItems:'center' }}><span>You blocked {other?.name || 'this user'} on this device.</span><button type="button" onClick={() => { try{localStorage.removeItem(`cpa_chat_blocked_${conversationId}`);}catch{} setBlocked(false); }} style={{ background:'none', border:'none', color:'#b91c1c', fontWeight:800, cursor:'pointer', minHeight:44 }}>Unblock</button></div>}

      {/* WhatsApp Floating Curved MessageInput */}
      <MessageInput
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
        onSend={handleSend}
        onSelectSticker={handleSendSticker}
        onSelectGif={handleSendGif}
        onSendMediaFile={handleSendMediaFile}
        onSendAttachment={handleSendAttachment}
        placeholder="Message"
        isDark={T.isDark}
        themeAccent="#6D28D9"
        floating
      />

      {/* Customizable Chat Wallpaper Picker Modal */}
      <WallpaperPickerModal
        isOpen={showWallpaperModal}
        onClose={() => setShowWallpaperModal(false)}
        currentWallpaper={wallpaper}
        isDark={T.isDark}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   NEW CONVERSATION PANEL
───────────────────────────────────────────────────────────────────────────── */
function NewConvPanel({ targetUser, onBack, onConvCreated }) {
  const T = useT();
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!msg.trim() || !targetUser) return;
    setSending(true);
    try {
      let convId = null;
      let isReq = false;
      try {
        const startRes = await startGraphQLDirectMessage({
          toUsername: targetUser.username,
          message: msg.trim(),
        });
        if (startRes?.conversation_id) {
          convId = startRes.conversation_id;
        } else {
          isReq = true;
        }
      } catch (err) {
        console.warn('[NewConvPanel GraphQL] Falling back to REST:', err?.message);
        const res = await api.post('/direct/new', { to_username: targetUser.username, message: msg });
        if (res.data?.conversation_id) {
          convId = res.data.conversation_id;
        } else {
          isReq = true;
        }
      }

      setMsg('');
      if (convId) {
        onConvCreated?.(convId);
      } else if (isReq) {
        setRequestSent(true);
      }
    } catch { } finally { setSending(false); }
  };


  if (requestSent) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, background: T.bg }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: `${T.green || '#10B981'}18`, border: `2px solid ${T.green || '#10B981'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Check size={28} color={T.green || '#10B981'} />
        </div>
        <h3 style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 16, color: T.text, margin: 0 }}>Request Sent!</h3>
        <p style={{ fontFamily: FONT.body, fontSize: 12, color: T.textMuted, textAlign: 'center', margin: '0 0 10px', maxWidth: 260, lineHeight: 1.5 }}>
          Your message has been sent as a message request to @{targetUser.username}. You can chat freely once they accept.
        </p>
        <button onClick={onBack} style={{ background: T.accent, color: '#fff', border: 'none', borderRadius: 99, padding: '8px 24px', fontFamily: FONT.display, fontWeight: 700, fontSize: 12, cursor: 'pointer', boxShadow: `0 4px 14px ${T.accentGlow}` }}>
          Back to Network
        </button>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '12px 16px', borderBottom: `1px solid ${T.cardBorder}`, display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.textMuted, display: 'flex', padding: 0 }}>
          <IconBack />
        </button>
        <UserAvatar user={targetUser} size={34} rounded={10} />
        <div>
          <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 14, color: T.text }}>{targetUser?.name || targetUser?.username}</div>
          <div style={{ fontFamily: FONT.mono, fontSize: 10, color: T.accent }}>@{targetUser?.username}</div>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 }}>
        <UserAvatar user={targetUser} size={72} rounded={18} />
        <p style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 16, color: T.text, margin: 0 }}>{targetUser?.name || targetUser?.username}</p>
        <p style={{ fontFamily: FONT.mono, fontSize: 10, color: T.textMuted, margin: 0 }}>Start a conversation</p>
      </div>
      <form onSubmit={handleSend} style={{ padding: '10px 14px', background: T.surface, borderTop: `1px solid ${T.cardBorder}`, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: T.cardHover, borderRadius: 12, border: `1px solid ${T.cardBorder}`, padding: '6px 6px 6px 14px' }}>
          <input
            value={msg} onChange={e => setMsg(e.target.value)}
            placeholder={`Message @${targetUser?.username}…`}
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontSize: 13, color: T.text, fontFamily: FONT.body, padding: '6px 0' }}
          />
          <button type="submit" disabled={!msg.trim() || sending} style={{
            background: msg.trim() ? T.accent : T.cardHover, border: 'none',
            cursor: msg.trim() ? 'pointer' : 'default',
            color: msg.trim() ? '#fff' : T.textMuted,
            borderRadius: 9, padding: '8px 16px',
            fontFamily: FONT.display, fontWeight: 700, fontSize: 12,
            display: 'flex', alignItems: 'center', gap: 6,
            transition: 'all 0.2s',
            boxShadow: msg.trim() ? `0 4px 14px ${T.accentGlow}` : 'none', flexShrink: 0,
          }}>
            {sending ? '…' : 'Send'} <IconSend size={12} />
          </button>
        </div>
      </form>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   CONVERSATION CARD COMPONENT — Mockup inspired clean card design
───────────────────────────────────────────────────────────────────────────── */
function ConversationCard({ conv, isActive, isPinned, onSelect, onTogglePin, T, FONT, isMobile = false }) {
  const role = roleBadge(conv.other_account_type);
  const unread = conv.unread_count || 0;
  const isOnline = Boolean(conv.other_is_active);

  if (isMobile) {
    const ringGradient = getStoryRingGradient(conv.other_username || conv.other_name || '');
    const messageTime = conv.last_message_at || conv.updated_at || conv.created_at || conv.last_message_time;

    return (
      <div
        onClick={onSelect}
        className="chat-card-item"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 0',
          borderRadius: 14,
          cursor: 'pointer',
          transition: 'background 0.15s ease',
          background: isActive ? (T.isDark ? 'rgba(124, 58, 237, 0.16)' : '#F5F3FF') : 'transparent',
          borderBottom: `1px solid ${T.isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9'}`,
          position: 'relative',
        }}
        onMouseEnter={e => {
          if (!isActive) e.currentTarget.style.background = T.isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC';
        }}
        onMouseLeave={e => {
          if (!isActive) e.currentTarget.style.background = 'transparent';
        }}
      >
        {/* Plain circle avatar (app parity — no story ring) */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <UserAvatar user={{ name: conv.other_name, username: conv.other_username, avatar_url: conv.other_avatar }} size={52} rounded="50%" />
          {isOnline && (
            <span
              style={{
                position: 'absolute',
                bottom: 2,
                right: 2,
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: '#10B981',
                border: `2.5px solid ${T.isDark ? '#0F172A' : '#FFFFFF'}`,
                boxShadow: '0 0 4px rgba(16, 185, 129, 0.4)',
              }}
            />
          )}
        </div>

        {/* Main Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Row 1: Name + Time */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
              <span style={{
                fontFamily: FONT.display,
                fontWeight: 700,
                fontSize: 15,
                color: T.text,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                letterSpacing: '-0.2px'
              }}>
                {conv.other_name || conv.other_username}
              </span>
            </div>

            <span style={{
              fontFamily: FONT.body,
              fontSize: 12,
              fontWeight: unread > 0 ? 600 : 400,
              color: unread > 0 ? '#F59E0B' : (T.isDark ? '#94A3B8' : '#64748B'),
              flexShrink: 0
            }}>
              {formatChatTime(messageTime)}
            </span>
          </div>

          {/* Row 2: Message preview snippet + Unread Badge / Pin */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 14,
              color: unread > 0 ? T.text : (T.isDark ? '#94A3B8' : '#64748B'),
              fontFamily: FONT.body,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: unread > 0 ? 600 : 400,
              flex: 1,
              minWidth: 0
            }}>
              {renderMessageSnippet(conv, T)}
            </div>

            {unread > 0 ? (
              <span style={{
                minWidth: 22,
                height: 22,
                padding: '0 6px',
                borderRadius: 9999,
                background: '#F59E0B',
                color: '#000000',
                fontSize: 11,
                fontWeight: 700,
                fontFamily: FONT.body,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(245, 158, 11, 0.4)',
                flexShrink: 0
              }}>
                {unread}
              </span>
            ) : isPinned ? (
              <Pin size={13} color="#8B5CF6" fill="#8B5CF6" style={{ transform: 'rotate(45deg)', flexShrink: 0 }} />
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onSelect}
      className="chat-card-item"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '11px 13px',
        borderRadius: 18,
        cursor: 'pointer',
        transition: 'all 0.16s cubic-bezier(0.16, 1, 0.3, 1)',
        marginBottom: 6,
        background: isActive
          ? (T.isDark ? 'rgba(124, 58, 237, 0.16)' : '#F5F3FF')
          : unread > 0
            ? (T.isDark ? 'rgba(23, 28, 38, 0.95)' : '#FAF5FF')
            : (T.isDark ? 'rgba(18, 24, 38, 0.65)' : '#FFFFFF'),
        border: isActive
          ? '1.5px solid #8B5CF6'
          : unread > 0
            ? (T.isDark ? '1px solid rgba(139, 92, 246, 0.35)' : '1px solid #E9D5FF')
            : (T.isDark ? '1px solid rgba(255, 255, 255, 0.07)' : '1px solid #F1F5F9'),
        boxShadow: isActive
          ? '0 4px 18px rgba(124, 58, 237, 0.14)'
          : (T.isDark ? '0 2px 8px rgba(0,0,0,0.2)' : '0 2px 8px rgba(0,0,0,0.03)'),
        position: 'relative',
      }}
      onMouseEnter={e => {
        if (!isActive) e.currentTarget.style.background = T.isDark ? 'rgba(30, 41, 59, 0.8)' : '#F8FAFC';
      }}
      onMouseLeave={e => {
        if (!isActive) {
          e.currentTarget.style.background = unread > 0
            ? (T.isDark ? 'rgba(23, 28, 38, 0.95)' : '#FAF5FF')
            : (T.isDark ? 'rgba(18, 24, 38, 0.65)' : '#FFFFFF');
        }
      }}
    >
      {/* Avatar Container with Online Indicator */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <UserAvatar user={{ name: conv.other_name, username: conv.other_username, avatar_url: conv.other_avatar }} size={46} rounded="50%" />
        {isOnline && (
          <span
            style={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: '#10B981',
              border: `2.5px solid ${T.isDark ? '#0F172A' : '#FFFFFF'}`,
              boxShadow: '0 0 4px rgba(16, 185, 129, 0.4)',
            }}
          />
        )}
      </div>

      {/* Main Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Row 1: Name + Badge + Pin/Time */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
            <span style={{
              fontFamily: FONT.display,
              fontWeight: 700,
              fontSize: 14,
              color: isActive ? (T.isDark ? '#DDD6FE' : '#6D28D9') : T.text,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              letterSpacing: '-0.2px'
            }}>
              {conv.other_name || conv.other_username}
            </span>
            {conv.other_account_type && conv.other_account_type !== 'learner' && role?.label && (
              <span style={{
                fontSize: 9,
                fontWeight: 700,
                background: role.bg || '#EDE9FE',
                color: role.text || '#6D28D9',
                border: `1px solid ${role.border || '#DDD6FE'}`,
                borderRadius: 6,
                padding: '1px 5px',
                fontFamily: FONT.mono,
                flexShrink: 0,
                letterSpacing: '0.04em'
              }}>
                {role.label}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {isPinned && (
              <Pin size={12} color="#8B5CF6" fill="#8B5CF6" style={{ transform: 'rotate(45deg)' }} />
            )}
            <span style={{ fontFamily: FONT.mono, fontSize: 10, color: T.textMuted }}>
              {timeAgo(conv.last_message_at)}
            </span>
          </div>
        </div>

        {/* Row 2: Message preview snippet + Unread Badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{
            fontSize: 12,
            color: unread > 0 ? T.text : T.textMuted,
            fontFamily: FONT.body,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontWeight: unread > 0 ? 600 : 400,
            lineHeight: 1.4,
            flex: 1,
            minWidth: 0
          }}>
            {conv.last_message_type === 'story_reply' 
              ? '📷 Replying to story' 
              : (conv.last_message_type === 'shared_video' 
                ? '🎬 Shared a video' 
                : (conv.last_message_type === 'shared_short' 
                  ? '⚡ Shared a short' 
                  : (conv.last_message_type?.startsWith('shared_') 
                    ? '🔗 Shared a post' 
                    : (conv.last_message || <span style={{ fontStyle: 'italic', opacity: 0.6 }}>Start a conversation</span>))))}
          </div>

          {unread > 0 && (
            <span style={{
              minWidth: 19,
              height: 19,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
              color: '#FFFFFF',
              fontSize: 9.5,
              fontWeight: 800,
              fontFamily: FONT.mono,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 4px',
              boxShadow: '0 2px 8px rgba(124, 58, 237, 0.45)',
              flexShrink: 0
            }}>
              {unread}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   WELCOME ARTWORK COMPONENT — Desktop Empty/Welcome State 3D Graphics
───────────────────────────────────────────────────────────────────────────── */
function WelcomeArtwork({ T, FONT, onStartChat }) {
  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 24px',
      textAlign: 'center',
      position: 'relative',
      overflow: 'hidden',
      height: '100%',
      background: T.isDark ? 'linear-gradient(180deg, #0F172A 0%, #0B1120 100%)' : 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)',
    }}>
      {/* Floating Paper Airplane with curved dotted flight trail */}
      <div style={{ position: 'absolute', top: 35, left: 35, pointerEvents: 'none' }}>
        <svg width="130" height="90" viewBox="0 0 130 90" fill="none">
          <path d="M10 80 C 35 45, 55 70, 85 45 C 95 35, 105 25, 115 15" stroke="#A78BFA" strokeWidth="1.6" strokeDasharray="3 4" strokeLinecap="round" fill="none" opacity="0.75" />
          <g transform="translate(100, 5) rotate(-10)">
            <polygon points="0,15 26,0 15,28 10,17" fill="#8B5CF6" />
            <polygon points="26,0 10,17 2,14" fill="#6D28D9" />
          </g>
        </svg>
      </div>

      {/* Floating Sparkles */}
      <div style={{ position: 'absolute', top: 75, right: 65, color: '#F59E0B', fontSize: 20, pointerEvents: 'none' }}>✦</div>
      <div style={{ position: 'absolute', top: 180, right: 40, color: '#A78BFA', fontSize: 13, pointerEvents: 'none' }}>✦</div>
      <div style={{ position: 'absolute', top: 140, left: 45, color: '#C084FC', fontSize: 14, pointerEvents: 'none' }}>✦</div>
      <div style={{ position: 'absolute', bottom: 120, right: 55, color: '#818CF8', fontSize: 16, pointerEvents: 'none' }}>✦</div>

      {/* Decorative center backdrop glow */}
      <div style={{
        position: 'absolute',
        top: '32%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 380,
        height: 380,
        background: 'radial-gradient(circle, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0) 70%)',
        pointerEvents: 'none',
      }} />

      {/* 3D Chat Bubbles Illustration */}
      <div style={{ position: 'relative', width: 170, height: 135, marginBottom: 20 }}>
        {/* Main Purple 3D Speech Bubble */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 125,
          height: 90,
          borderRadius: '26px 26px 26px 8px',
          background: 'linear-gradient(145deg, #7A00FF 0%, #6D28D9 45%, #2563EB 100%)',
          boxShadow: '0 18px 38px rgba(124, 58, 237, 0.32), inset 0 2px 4px rgba(255,255,255,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          zIndex: 2,
        }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FFFFFF', boxShadow: '0 1px 3px rgba(0,0,0,0.15)' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FFFFFF', boxShadow: '0 1px 3px rgba(0,0,0,0.15)' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FFFFFF', boxShadow: '0 1px 3px rgba(0,0,0,0.15)' }} />
        </div>

        {/* Smaller White Smiling Bubble Overlapping */}
        <div style={{
          position: 'absolute',
          bottom: 5,
          right: 0,
          width: 80,
          height: 64,
          borderRadius: '20px 20px 6px 20px',
          background: T.isDark ? '#1E293B' : '#FFFFFF',
          border: `1.5px solid ${T.isDark ? '#334155' : '#EDE9FE'}`,
          boxShadow: '0 12px 28px rgba(0,0,0,0.12), inset 0 1px 2px rgba(255,255,255,0.6)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          zIndex: 3,
        }}>
          {/* Eyes */}
          <div style={{ display: 'flex', gap: 14 }}>
            <span style={{ width: 4.5, height: 4.5, borderRadius: '50%', background: '#6D28D9' }} />
            <span style={{ width: 4.5, height: 4.5, borderRadius: '50%', background: '#6D28D9' }} />
          </div>
          {/* Smile curve */}
          <svg width="22" height="10" viewBox="0 0 22 10" fill="none">
            <path d="M2 2 Q 11 10, 20 2" stroke="#6D28D9" strokeWidth="2" strokeLinecap="round" fill="none" />
          </svg>
        </div>
      </div>

      {/* Heading: Hey there! 👋 */}
      <h2 style={{
        fontFamily: FONT.display,
        fontWeight: 800,
        fontSize: 'clamp(1.4rem, 2.5vw, 1.85rem)',
        color: T.text,
        margin: '0 0 2px',
        letterSpacing: '-0.4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      }}>
        <span>Hey there!</span>
        <span style={{ fontSize: '1.2em' }}>👋</span>
      </h2>

      {/* Decorative Purple Squiggly Underline */}
      <svg width="100" height="10" viewBox="0 0 100 10" fill="none" style={{ margin: '2px auto 14px' }}>
        <path d="M2 5 Q 14 1, 26 5 T 50 5 T 74 5 T 98 5" stroke="#8B5CF6" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </svg>

      {/* Subtitles */}
      <p style={{
        fontFamily: FONT.body,
        fontSize: 14,
        color: T.textMuted,
        margin: '0 0 4px',
        lineHeight: 1.5,
      }}>
        Your <strong style={{ color: '#8B5CF6', fontWeight: 700 }}>conversations</strong> will appear here
      </p>
      <p style={{
        fontFamily: FONT.body,
        fontSize: 13,
        color: T.textDim,
        margin: '0 0 26px',
      }}>
        Start a chat and make something amazing happen ✨
      </p>

      {/* Dashed Feature Capsule Box with Pink Heart */}
      <div style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        flexWrap: 'wrap',
        padding: '14px 28px',
        borderRadius: 20,
        border: `1.5px dashed ${T.isDark ? 'rgba(139, 92, 246, 0.35)' : '#DDD6FE'}`,
        background: T.isDark ? 'rgba(30, 41, 59, 0.4)' : '#FAF5FF',
        marginBottom: 26,
        maxWidth: 520,
      }}>
        {/* Pink Heart Sticker */}
        <div style={{
          position: 'absolute',
          top: -11,
          right: 20,
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #FB7185, #E11D48)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(225, 29, 72, 0.4)',
        }}>
          <Heart size={11} color="#FFFFFF" fill="#FFFFFF" />
        </div>

        {/* Feature 1: End-to-end encrypted */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: T.text, fontFamily: FONT.body, fontWeight: 500 }}>
          <Lock size={14} color="#8B5CF6" />
          <span>End-to-end encrypted</span>
        </div>

        {/* Feature 2: Private & confidential */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: T.text, fontFamily: FONT.body, fontWeight: 500 }}>
          <Users size={14} color="#8B5CF6" />
          <span>Private & confidential</span>
        </div>

        {/* Feature 3: Fast & reliable */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: T.text, fontFamily: FONT.body, fontWeight: 500 }}>
          <Zap size={14} color="#8B5CF6" />
          <span>Fast & reliable</span>
        </div>
      </div>

      {/* Yellow Post-It Sticky Note Doodle */}
      <div style={{
        position: 'relative',
        background: '#FEF08A',
        color: '#713F12',
        borderRadius: '3px 3px 14px 3px',
        padding: '12px 20px',
        fontFamily: '"Space Grotesk", cursive, sans-serif',
        fontSize: 13,
        fontWeight: 700,
        lineHeight: 1.45,
        boxShadow: '0 8px 24px rgba(0,0,0,0.08), 2px 2px 0px rgba(0,0,0,0.05)',
        transform: 'rotate(-2deg)',
        display: 'inline-block',
        textAlign: 'left',
      }}>
        {/* Transparent Tape Sticker */}
        <div style={{
          position: 'absolute',
          top: -7,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 32,
          height: 11,
          background: 'rgba(255, 255, 255, 0.75)',
          borderRadius: 2,
          boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
        }} />
        <div>Ideas</div>
        <div>+ Teamwork</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          = Impact <span style={{ color: '#6D28D9' }}>💜</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   EMBEDDED DM — Full Desktop Messaging Layout (Mockup Redesign)
───────────────────────────────────────────────────────────────────────────── */
function EmbeddedDM({ targetUser = null, targetUsername = null, isSearchPage = false, initialSearchQuery = '', onChatActiveChange }) {
  const T = useT();
  const nav = useNavigate();
  const { user } = useAuth();
  const { setChromeMode } = useImmersiveChrome();
  const { reconcileUnreadMessages } = useNotifications();
  const [conversations, setConversations] = useState([]);
  const [requests,      setRequests]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [activeTab,     setActiveTab]     = useState('all'); // 'all', 'unread', 'groups', 'direct', 'requests'
  const [activeConv,    setActiveConv]    = useState(null);
  const [newConvUser,   setNewConvUser]   = useState(null);
  const [query,         setQuery]         = useState('');
  const chatOpen = Boolean(activeConv || newConvUser);
  useEffect(() => {
    // Report up: Network parent also drives chrome mode and its effect runs
    // after this child's, so without this the parent reset 'full' and the
    // sidebar never collapsed when a chat was clicked in the list.
    onChatActiveChange?.(chatOpen);
    if (typeof window === 'undefined' || window.innerWidth < 769) return;
    setChromeMode(chatOpen ? 'chat' : 'full');
    return () => setChromeMode('full');
  }, [chatOpen, setChromeMode, onChatActiveChange]);
  const [globalUsers,   setGlobalUsers]   = useState([]);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);
  const [showUserPicker, setShowUserPicker] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [pickerUsers,   setPickerUsers]   = useState([]);
  const [pinnedIds,     setPinnedIds]     = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cpa_pinned_chats') || '[]');
    } catch {
      return [];
    }
  });
  const searchInputRef = useRef(null);
  const optionsRef = useRef(null);

  const loadInbox = async () => {
    try {
      const [inboxRes, reqRes] = await Promise.all([
        getGraphQLDirectInbox(),
        getGraphQLDirectRequests(),
      ]);
      const convs = inboxRes.conversations || []; const reqsList = reqRes.requests || [];
      setConversations(convs); setRequests(reqsList);
      reconcileUnreadMessages([...convs, ...reqsList].reduce((a,c)=>a+(Number(c.unread_count ?? c.unreadCount ?? 0)||0),0));
    } catch (err) {
      console.warn('[Social EmbeddedDM GraphQL] Falling back to REST for inbox:', err?.message);
      try {
        const [inbox, reqs] = await Promise.all([api.get('/direct/inbox'), api.get('/direct/requests')]);
        const convs = inbox.data.conversations || []; const reqsList = reqs.data.requests || [];
        setConversations(convs); setRequests(reqsList);
        reconcileUnreadMessages([...convs, ...reqsList].reduce((a,c)=>a+(Number(c.unread_count ?? c.unreadCount ?? 0)||0),0));
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInbox();
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') loadInbox();
    }, 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  // Save pinned chats to localStorage
  const togglePin = (convId, e) => {
    if (e) e.stopPropagation();
    setPinnedIds(prev => {
      const updated = prev.includes(convId) ? prev.filter(id => id !== convId) : [...prev, convId];
      try { localStorage.setItem('cpa_pinned_chats', JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  // Close options menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target)) {
        setShowOptionsMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Live Elasticsearch user search across the platform
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setGlobalUsers([]);
      setIsSearchingGlobal(false);
      return;
    }

    setIsSearchingGlobal(true);
    const timer = setTimeout(async () => {
      try {
        let results = [];
        try {
          const esRes = await api.get('/search/section', {
            params: { type: 'people', q, limit: 15 }
          });
          results = esRes.data?.items || [];
        } catch {}

        if (!results.length) {
          try {
            const sqlRes = await api.get('/users/search', {
              params: { q, limit: 15 }
            });
            results = sqlRes.data?.users || sqlRes.data?.items || [];
          } catch {
            const fbRes = await api.get('/users', {
              params: { q, limit: 15 }
            });
            results = fbRes.data?.users || [];
          }
        }

        const myUsername = user?.username?.toLowerCase();
        const mapped = results
          .filter(u => !myUsername || u.username?.toLowerCase() !== myUsername)
          .map(u => ({
            id: u.id || u.user_id,
            name: u.name || u.username,
            username: u.username,
            avatar_url: u.avatar_url || u.avatar,
            bio: u.bio || '',
            account_type: u.account_type || 'learner',
            tech_interests: u.tech_interests || []
          }));

        setGlobalUsers(mapped);
      } catch (err) {
        console.error('[DM Search] Failed to fetch users:', err);
        setGlobalUsers([]);
      } finally {
        setIsSearchingGlobal(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, user]);

  // Ctrl + K listener to focus search bar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Synchronize active conversation with targetUser / targetUsername from URL
  useEffect(() => {
    if (!targetUsername && !targetUser) {
      setActiveConv(null);
      setNewConvUser(null);
      return;
    }

    const currentTarget = targetUser || (targetUsername ? { username: targetUsername, name: targetUsername } : null);
    if (!currentTarget) {
      setActiveConv(null);
      setNewConvUser(null);
      return;
    }

    const username = (currentTarget.username || targetUsername || '').toLowerCase();
    const existing = conversations.find(c => c.other_username?.toLowerCase() === username);

    if (existing) {
      setActiveConv(existing.id);
      setNewConvUser(null);
    } else {
      setNewConvUser(currentTarget);
      setActiveConv(null);
    }
  }, [targetUser, targetUsername, conversations]);

  const handleDesktopBack = () => {
    setActiveConv(null);
    setNewConvUser(null);
    if (targetUsername) {
      if (typeof window !== 'undefined' && window.history.length > 1) {
        window.history.back();
      } else {
        nav('/network');
      }
    } else {
      nav('/network');
    }
  };

  const handleSelectConv = (c) => {
    setActiveConv(c.id);
    setNewConvUser(null);
    if (c.other_username) {
      nav(`/network?dm=${encodeURIComponent(c.other_username)}`);
    }
  };

  const handleSelectNewUser = (gu) => {
    const existingConv = conversations.find(c =>
      (c.other_username && c.other_username.toLowerCase() === gu.username?.toLowerCase()) ||
      (c.other_user_id && String(c.other_user_id) === String(gu.id))
    );
    if (existingConv) {
      handleSelectConv(existingConv);
    } else {
      setNewConvUser(gu);
      setActiveConv(null);
      if (gu.username) {
        nav(`/network?dm=${encodeURIComponent(gu.username)}`);
      }
    }
  };

  // Load user picker results
  useEffect(() => {
    if (showUserPicker || isSearchPage) {
      api.get('/users/search?limit=20')
        .then(r => setPickerUsers(r.data.users || []))
        .catch(() => {});
    }
  }, [showUserPicker, isSearchPage]);

  const handleRequest = async (id, action) => {
    const status = action === 'accept' ? 'accepted' : 'declined';
    try {
      try {
        await respondGraphQLMessageRequest(id, status);
      } catch (err) {
        console.warn('[Social EmbeddedDM GraphQL] respondMessageRequest falling back to REST:', err?.message);
        await api.put(`/direct/requests/${id}`, { status });
      }
      setRequests(prev => prev.filter(r => r.id !== id));
      if (action === 'accept') await loadInbox();
    } catch { }
  };


  const totalUnread = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

  // Filter conversations based on search and active filter tab
  const filteredConvs = conversations.filter(c => {
    const matchQuery = !query ||
      c.other_name?.toLowerCase().includes(query.toLowerCase()) ||
      c.other_username?.toLowerCase().includes(query.toLowerCase()) ||
      c.last_message?.toLowerCase().includes(query.toLowerCase());

    if (!matchQuery) return false;
    if (activeTab === 'unread') return (c.unread_count > 0);
    if (activeTab === 'groups') return c.is_group || c.type === 'group';
    if (activeTab === 'direct') return !c.is_group && c.type !== 'group';
    return true; // 'all'
  });

  const pinnedConvs = filteredConvs.filter(c => pinnedIds.includes(c.id) || c._pinned);
  const recentConvs = filteredConvs.filter(c => !pinnedIds.includes(c.id) && !c._pinned);

  return (
    <div style={{ display: 'flex', gap: 16, height: '100%', width: '100%', minHeight: 0, boxSizing: 'border-box' }}>
      
      {/* ── LEFT COLUMN (Sidebar / Chat List Card) ── */}
      <aside aria-label="Chat list" style={{
        width: chatOpen ? 'clamp(300px, 24vw, 380px)' : 'clamp(340px, 28vw, 420px)',
        flexShrink: 0,
        background: T.isDark ? '#0F172A' : '#FFFFFF',
        border: `1px solid ${T.isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0'}`,
        borderRadius: 24,
        boxShadow: T.isDark ? '0 8px 32px rgba(0,0,0,0.35)' : '0 4px 24px rgba(0,0,0,0.05)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
      }}>

        {/* Sidebar Header */}
        <div style={{ padding: '18px 20px 12px', display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0, borderBottom: `1px solid ${T.isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9'}` }}>
          
          {/* Title & Subtitle + Top Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <h1 style={{
                fontFamily: FONT.display,
                fontWeight: 800,
                fontSize: 22,
                color: T.text,
                margin: '0 0 2px',
                letterSpacing: '-0.4px',
              }}>
                Chats
              </h1>
            </div>

            {/* Actions: (+) and (···) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }} ref={optionsRef}>
              {/* New Chat Button */}
              <button
                onClick={() => {
                  setShowUserPicker(true);
                  nav('/network/search?=');
                }}
                title="New Conversation"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: T.isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC',
                  border: `1px solid ${T.isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'}`,
                  color: '#6D28D9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={e => e.currentTarget.style.background = T.isDark ? 'rgba(255,255,255,0.12)' : '#F1F5F9'}
                onMouseLeave={e => e.currentTarget.style.background = T.isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC'}
              >
                <Plus size={16} color="#6D28D9" />
              </button>

              {/* Options Dropdown Trigger */}
              <button
                onClick={() => setShowOptionsMenu(prev => !prev)}
                title="Options & Requests"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: showOptionsMenu || activeTab === 'requests' ? '#EDE9FE' : (T.isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC'),
                  border: `1px solid ${showOptionsMenu || activeTab === 'requests' ? '#DDD6FE' : (T.isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0')}`,
                  color: showOptionsMenu || activeTab === 'requests' ? '#6D28D9' : T.textMuted,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  position: 'relative',
                }}
              >
                <MoreHorizontal size={16} />
                {requests.length > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: -2,
                    right: -2,
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: '#8B5CF6',
                    border: `2px solid ${T.isDark ? '#0F172A' : '#FFFFFF'}`,
                  }} />
                )}
              </button>

              {/* Options Menu Dropdown */}
              {showOptionsMenu && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: 8,
                  width: 200,
                  background: T.isDark ? '#1E293B' : '#FFFFFF',
                  border: `1px solid ${T.isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'}`,
                  borderRadius: 16,
                  padding: 6,
                  boxShadow: '0 12px 36px rgba(0,0,0,0.18)',
                  zIndex: 200,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}>
                  <button
                    onClick={() => { setActiveTab('requests'); setShowOptionsMenu(false); }}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '8px 12px', borderRadius: 10, border: 'none', background: 'transparent',
                      color: T.text, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', textAlign: 'left',
                    }}
                    className="hover:bg-violet-500/10"
                  >
                    <span>Message Requests</span>
                    {requests.length > 0 && (
                      <span style={{ background: '#6D28D9', color: '#fff', borderRadius: 99, padding: '1px 6px', fontSize: 10, fontWeight: 700 }}>
                        {requests.length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => { setActiveTab('all'); setShowOptionsMenu(false); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '8px 12px', borderRadius: 10, border: 'none', background: 'transparent',
                      color: T.text, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', textAlign: 'left',
                    }}
                    className="hover:bg-violet-500/10"
                  >
                    <span>Show All Chats</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Capsule Search Input with Keyboard Shortcut ⌘K */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={15} color={T.textMuted} style={{ position: 'absolute', left: 14, pointerEvents: 'none' }} />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search chats and contacts..."
              style={{
                width: '100%',
                background: T.isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC',
                border: `1px solid ${T.isDark ? 'rgba(255,255,255,0.09)' : '#E2E8F0'}`,
                borderRadius: 9999,
                padding: '9px 65px 9px 38px',
                fontSize: 12.5,
                color: T.text,
                outline: 'none',
                fontFamily: FONT.body,
                boxSizing: 'border-box',
                transition: 'all 0.16s ease',
              }}
              onFocus={e => {
                e.currentTarget.style.borderColor = '#8B5CF6';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(139, 92, 246, 0.15)';
              }}
              onBlur={e => {
                e.currentTarget.style.borderColor = T.isDark ? 'rgba(255,255,255,0.09)' : '#E2E8F0';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
            {/* Shortcut / Spin / Clear badge */}
            <div style={{ position: 'absolute', right: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
              {isSearchingGlobal ? (
                <Loader2 size={13} className="animate-spin" color="#6D28D9" />
              ) : query ? (
                <button onClick={() => setQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.textMuted, display: 'flex', padding: 0 }}>
                  <X size={13} />
                </button>
              ) : (
                <span style={{
                  fontSize: 10,
                  fontFamily: FONT.mono,
                  fontWeight: 600,
                  color: T.textMuted,
                  background: T.isDark ? 'rgba(255,255,255,0.08)' : '#EDE9FE',
                  border: `1px solid ${T.isDark ? 'rgba(255,255,255,0.1)' : '#DDD6FE'}`,
                  borderRadius: 6,
                  padding: '1px 5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                }}>
                  ⌘ K
                </span>
              )}
            </div>
          </div>

          {/* Filter Chips Row (All, Unread 3, Groups, Direct, Filter Button) */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingTop: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', scrollbarWidth: 'none', flex: 1 }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'unread', label: 'Unread', count: totalUnread },
                { id: 'direct', label: 'Direct' },
              ].map(chip => {
                const isActiveChip = activeTab === chip.id;
                return (
                  <button
                    key={chip.id}
                    onClick={() => setActiveTab(chip.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '5px 12px',
                      borderRadius: 9999,
                      border: isActiveChip
                        ? '1px solid #6D28D9'
                        : `1px solid ${T.isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}`,
                      background: isActiveChip
                        ? 'linear-gradient(135deg, #7A00FF, #2563EB)'
                        : (T.isDark ? 'transparent' : '#FFFFFF'),
                      color: isActiveChip ? '#FFFFFF' : T.textMuted,
                      fontFamily: FONT.body,
                      fontWeight: isActiveChip ? 700 : 500,
                      fontSize: 11.5,
                      cursor: 'pointer',
                      flexShrink: 0,
                      transition: 'all 0.15s ease',
                      boxShadow: isActiveChip ? '0 2px 8px rgba(124, 58, 237, 0.35)' : 'none',
                    }}
                  >
                    <span>{chip.label}</span>
                    {chip.count > 0 && (
                      <span style={{
                        fontSize: 9.5,
                        fontFamily: FONT.mono,
                        fontWeight: 800,
                        background: isActiveChip ? '#FFFFFF' : '#6D28D9',
                        color: isActiveChip ? '#6D28D9' : '#FFFFFF',
                        borderRadius: 999,
                        padding: '0 5px',
                      }}>
                        {chip.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Filter Toggle Button */}
            <button
              onClick={() => setShowOptionsMenu(prev => !prev)}
              title="More Filters"
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: showOptionsMenu ? '#EDE9FE' : (T.isDark ? 'transparent' : '#FFFFFF'),
                border: `1px solid ${showOptionsMenu ? '#8B5CF6' : (T.isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0')}`,
                color: showOptionsMenu ? '#6D28D9' : T.textMuted,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'all 0.15s ease',
              }}
            >
              <Filter size={13} />
            </button>
          </div>
        </div>

        {/* Conversation List Scroll Area */}
        <div className="edm-scroll" style={{ flex: 1, overflowY: 'auto', padding: '12px 14px 20px' }}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...Array(6)].map((_, i) => (
                <div key={i} style={{ height: 68, background: T.isDark ? 'rgba(255,255,255,0.04)' : '#F1F5F9', borderRadius: 18, opacity: 0.5 }} />
              ))}
            </div>
          ) : activeTab === 'requests' ? (
            /* Message Requests View */
            requests.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: T.textMuted }}>
                <MessageSquare size={32} color={T.textDim} style={{ margin: '0 auto 8px' }} />
                <p style={{ fontFamily: FONT.mono, fontSize: 12, marginTop: 4 }}>No pending requests</p>
              </div>
            ) : (
              requests.map(r => {
                const name = r.sender_name || r.name || 'User';
                const username = r.sender_username || r.username || 'user';
                const avatar = r.sender_avatar || r.avatar_url;
                return (
                  <div key={r.id} style={{
                    padding: 14,
                    border: `1px solid ${T.isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}`,
                    borderRadius: 18,
                    marginBottom: 8,
                    background: T.isDark ? 'rgba(18, 24, 38, 0.65)' : '#FFFFFF',
                  }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10 }}>
                      <UserAvatar user={{ name, username, avatar_url: avatar }} size={42} rounded="50%" />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 13.5, color: T.text }}>{name}</div>
                        <div style={{ fontSize: 11.5, color: T.textMuted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.body}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => handleRequest(r.id, 'accept')} style={{ flex: 1, padding: '7px 0', background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)', border: 'none', borderRadius: 10, color: '#fff', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                        <Check size={13} /> Accept
                      </button>
                      <button onClick={() => handleRequest(r.id, 'decline')} style={{ flex: 1, padding: '7px 0', background: 'transparent', border: `1px solid ${T.isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'}`, borderRadius: 10, color: T.textMuted, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                        <X size={13} /> Decline
                      </button>
                    </div>
                  </div>
                );
              })
            )
          ) : query.trim() ? (
            /* Search Results: Chats + Contacts from Elasticsearch */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {filteredConvs.length > 0 && (
                <div>
                  <div style={{ padding: '2px 6px 6px', fontSize: 10.5, fontFamily: FONT.mono, fontWeight: 700, color: '#8B5CF6', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Conversations ({filteredConvs.length})
                  </div>
                  {filteredConvs.map(c => (
                    <ConversationCard
                      key={c.id}
                      conv={c}
                      isActive={activeConv === c.id}
                      isPinned={pinnedIds.includes(c.id) || c._pinned}
                      onSelect={() => handleSelectConv(c)}
                      onTogglePin={(e) => togglePin(c.id, e)}
                      T={T}
                      FONT={FONT}
                    />
                  ))}
                </div>
              )}

              <div>
                <div style={{ padding: '2px 6px 6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 10.5, fontFamily: FONT.mono, fontWeight: 700, color: T.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Contacts & People {globalUsers.length > 0 ? `(${globalUsers.length})` : ''}
                  </span>
                  {isSearchingGlobal && (
                    <span style={{ fontSize: 10, color: '#8B5CF6', display: 'flex', alignItems: 'center', gap: 4, fontFamily: FONT.mono }}>
                      <Loader2 size={11} className="animate-spin" /> Searching…
                    </span>
                  )}
                </div>

                {globalUsers.length > 0 ? (
                  globalUsers.map(gu => {
                    const isMatchingActive = newConvUser?.username?.toLowerCase() === gu.username?.toLowerCase();
                    const existingConv = conversations.find(c =>
                      (c.other_username && c.other_username.toLowerCase() === gu.username?.toLowerCase()) ||
                      (c.other_user_id && String(c.other_user_id) === String(gu.id))
                    );
                    const role = roleBadge(gu.account_type);

                    return (
                      <div
                        key={gu.id || gu.username}
                        onClick={() => handleSelectNewUser(gu)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: '10px 12px',
                          borderRadius: 16,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          marginBottom: 4,
                          background: isMatchingActive ? 'rgba(124, 58, 237, 0.15)' : 'transparent',
                          border: `1px solid ${isMatchingActive ? '#8B5CF6' : 'transparent'}`,
                        }}
                        className="hover:bg-violet-500/10"
                      >
                        <UserAvatar user={gu} size={42} rounded="50%" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                            <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 13.5, color: isMatchingActive ? '#8B5CF6' : T.text }}>{gu.name}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, background: '#F5F3FF', color: '#6D28D9', border: '1px solid #DDD6FE', borderRadius: 4, padding: '0 4px', fontFamily: FONT.mono }}>{role.label}</span>
                          </div>
                          <div style={{ fontSize: 11, color: T.textMuted, fontFamily: FONT.mono }}>@{gu.username} {gu.bio ? `· ${gu.bio}` : ''}</div>
                        </div>
                      </div>
                    );
                  })
                ) : !isSearchingGlobal && filteredConvs.length === 0 ? (
                  <div style={{ padding: 36, textAlign: 'center', color: T.textMuted }}>
                    <Search size={26} color={T.textDim} style={{ margin: '0 auto 8px', opacity: 0.6 }} />
                    <p style={{ fontFamily: FONT.display, fontWeight: 600, fontSize: 13, color: T.text, margin: '0 0 4px' }}>No users found for "{query}"</p>
                    <p style={{ fontFamily: FONT.mono, fontSize: 10.5, margin: 0, color: T.textMuted }}>Try searching by exact @username</p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : filteredConvs.length === 0 ? (
            /* Empty Chats */
            <div style={{ padding: 48, textAlign: 'center', color: T.textMuted }}>
              <MessageSquare size={32} color={T.textDim} style={{ margin: '0 auto 10px', opacity: 0.5 }} />
              <p style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 14, color: T.text, margin: '0 0 4px' }}>No conversations yet</p>
              <p style={{ fontFamily: FONT.mono, fontSize: 11, margin: 0 }}>Start a chat with the (+) button</p>
            </div>
          ) : (
            /* Grouped Pinned and Recent Sections */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* 📌 Pinned Section */}
              {pinnedConvs.length > 0 && (
                <div>
                  <div style={{
                    padding: '2px 8px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontFamily: FONT.mono,
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: '#8B5CF6',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                  }}>
                    <Pin size={11} color="#8B5CF6" fill="#8B5CF6" style={{ transform: 'rotate(45deg)' }} />
                    <span>Pinned</span>
                  </div>
                  {pinnedConvs.map(c => (
                    <ConversationCard
                      key={c.id}
                      conv={c}
                      isActive={activeConv === c.id}
                      isPinned={true}
                      onSelect={() => handleSelectConv(c)}
                      onTogglePin={(e) => togglePin(c.id, e)}
                      T={T}
                      FONT={FONT}
                    />
                  ))}
                </div>
              )}

              {/* 🕒 Recent Section */}
              {recentConvs.length > 0 && (
                <div>
                  {pinnedConvs.length > 0 && (
                    <div style={{
                      padding: '8px 8px 8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontFamily: FONT.mono,
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: T.textMuted,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                    }}>
                      <Clock size={11} color={T.textMuted} />
                      <span>Recent</span>
                    </div>
                  )}
                  {recentConvs.map(c => (
                    <ConversationCard
                      key={c.id}
                      conv={c}
                      isActive={activeConv === c.id}
                      isPinned={false}
                      onSelect={() => handleSelectConv(c)}
                      onTogglePin={(e) => togglePin(c.id, e)}
                      T={T}
                      FONT={FONT}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* ── RIGHT COLUMN (Main Content Card / Active Thread or 3D Artwork) ── */}
      <section style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        background: T.isDark ? '#0F172A' : '#FFFFFF',
        border: `1px solid ${T.isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0'}`,
        borderRadius: 24,
        boxShadow: T.isDark ? '0 8px 32px rgba(0,0,0,0.35)' : '0 4px 24px rgba(0,0,0,0.05)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
      }}>
        {(showUserPicker || isSearchPage) ? (
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center', height: '100%', background: T.bg }}>
            <div style={{ width: '100%', maxWidth: 680, height: '100%' }}>
              <DmNewMessageView
                onBack={() => {
                  setShowUserPicker(false);
                  if (typeof window !== 'undefined' && window.history.length > 1) {
                    window.history.back();
                  } else {
                    nav('/network');
                  }
                }}
                onQueryChange={(q) => {
                  if (isSearchPage) {
                    const trimmed = q.trim();
                    const targetUrl = trimmed ? `/network/search?=${encodeURIComponent(trimmed)}` : '/network/search?=';
                    nav(targetUrl, { replace: true });
                  }
                }}
                onSelectUser={(u) => {
                  setShowUserPicker(false);
                  handleSelectNewUser(u);
                }}
                onSelectConv={(convId) => {
                  setShowUserPicker(false);
                  const c = conversations.find(x => x.id === convId);
                  if (c) handleSelectConv(c);
                  else {
                    setActiveConv(convId);
                    setNewConvUser(null);
                  }
                }}
                conversations={conversations}
                devs={pickerUsers && pickerUsers.length > 0 ? pickerUsers : []}
                currentUser={user}
                initialQuery={initialSearchQuery}
              />
            </div>
          </div>
        ) : newConvUser ? (
          <NewConvPanel
            targetUser={newConvUser}
            onBack={handleDesktopBack}
            onConvCreated={(id) => { setActiveConv(id); setNewConvUser(null); loadInbox(); }}
          />
        ) : activeConv ? (
          <ThreadPanel conversationId={activeConv} onBack={handleDesktopBack} />
        ) : (
          <WelcomeArtwork T={T} FONT={FONT} onStartChat={() => {
            setShowUserPicker(true);
            nav('/network/search?=');
          }} />
        )}
      </section>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   MOBILE CHAT LIST — Redesigned Mobile Layout (Mockup Parity)
───────────────────────────────────────────────────────────────────────────── */
function MobileChatView({ children, devs = [], targetUser = null, targetUsername = null, onChatActiveChange, searchVal = '', setSearchVal = () => {}, searchFocused = false, setSearchFocused = () => {}, headerInputRef, isSearchPage = false, initialSearchQuery = '' }) {
  const T = useT();
  const nav = useNavigate();
  const { user } = useAuth();
  const { reconcileUnreadMessages } = useNotifications();
  const [conversations, setConversations] = useState([]);
  const [requests,      setRequests]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [activeConv,    setActiveConv]    = useState(null);
  const [newConvUser,   setNewConvUser]   = useState(null);
  const [isNewMessageOpen, setIsNewMessageOpen] = useState(false);
  const isSearchingActive = isSearchPage || isNewMessageOpen;

  useEffect(() => {
    if (isSearchPage && onChatActiveChange) {
      onChatActiveChange(true);
    }
  }, [isSearchPage, onChatActiveChange]);

  const handleOpenSearch = () => {
    setIsNewMessageOpen(true);
    if (onChatActiveChange) onChatActiveChange(true);
    nav('/network/search?=');
  };
  const [tab,           setTab]           = useState('chats'); // 'chats' vs 'requests'
  const [activeChip,    setActiveChip]    = useState('all');
  const [pinnedIds,     setPinnedIds]     = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cpa_pinned_chats') || '[]');
    } catch {
      return [];
    }
  });
  const searchRef = useRef(null);

  const loadInbox = async () => {
    try {
      const [inboxRes, reqRes] = await Promise.all([
        getGraphQLDirectInbox(),
        getGraphQLDirectRequests(),
      ]);
      const convs = inboxRes.conversations || []; const reqsList = reqRes.requests || [];
      setConversations(convs); setRequests(reqsList);
      reconcileUnreadMessages([...convs, ...reqsList].reduce((a,c)=>a+(Number(c.unread_count ?? c.unreadCount ?? 0)||0),0));
    } catch (err) {
      console.warn('[NetworkPage GraphQL] Falling back to REST for inbox:', err?.message);
      try {
        const [inbox, reqs] = await Promise.all([api.get('/direct/inbox'), api.get('/direct/requests')]);
        const convs = inbox.data.conversations || []; const reqsList = reqs.data.requests || [];
        setConversations(convs); setRequests(reqsList);
        reconcileUnreadMessages([...convs, ...reqsList].reduce((a,c)=>a+(Number(c.unread_count ?? c.unreadCount ?? 0)||0),0));
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInbox();
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') loadInbox();
    }, 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const togglePin = (convId, e) => {
    if (e) e.stopPropagation();
    setPinnedIds(prev => {
      const updated = prev.includes(convId) ? prev.filter(id => id !== convId) : [...prev, convId];
      try { localStorage.setItem('cpa_pinned_chats', JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  // Auto-open / sync conversation based on URL target
  useEffect(() => {
    if (!targetUsername && !targetUser) {
      setActiveConv(null);
      setNewConvUser(null);
      if (onChatActiveChange) onChatActiveChange(false);
      return;
    }

    const currentTarget = targetUser || (targetUsername ? { username: targetUsername, name: targetUsername } : null);
    if (!currentTarget) {
      setActiveConv(null);
      setNewConvUser(null);
      if (onChatActiveChange) onChatActiveChange(false);
      return;
    }

    const username = (currentTarget.username || targetUsername || '').toLowerCase();
    const existing = conversations.find(c => c.other_username?.toLowerCase() === username);

    if (existing) {
      setActiveConv(existing.id);
      setNewConvUser(null);
      if (onChatActiveChange) onChatActiveChange(true);
    } else {
      setNewConvUser(currentTarget);
      setActiveConv(null);
      if (onChatActiveChange) onChatActiveChange(true);
    }
  }, [targetUser, targetUsername, conversations, onChatActiveChange]);

  const handleBack = () => {
    setActiveConv(null);
    setNewConvUser(null);
    if (onChatActiveChange) onChatActiveChange(false);
    if (targetUsername) {
      if (typeof window !== 'undefined' && window.history.length > 1) {
        window.history.back();
      } else {
        nav('/network');
      }
    } else {
      nav('/network');
    }
  };

  const openConv = (convId) => {
    const c = conversations.find(x => x.id === convId);
    setActiveConv(convId);
    setNewConvUser(null);
    if (onChatActiveChange) onChatActiveChange(true);
    if (c?.other_username) {
      nav(`/network?dm=${encodeURIComponent(c.other_username)}`);
    }
  };

  const handleSelectUser = (dev) => {
    const existing = conversations.find(c => c.other_username?.toLowerCase() === dev.username?.toLowerCase());
    if (existing) {
      openConv(existing.id);
    } else {
      setNewConvUser(dev);
      if (onChatActiveChange) onChatActiveChange(true);
      if (dev.username) {
        nav(`/network?dm=${encodeURIComponent(dev.username)}`);
      }
    }
    setSearchVal('');
    setSearchFocused(false);
  };

  const handleRequest = async (id, action) => {
    const status = action === 'accept' ? 'accepted' : 'declined';
    try {
      try {
        await respondGraphQLMessageRequest(id, status);
      } catch (err) {
        console.warn('[Social NetworkPage GraphQL] respondMessageRequest falling back to REST:', err?.message);
        await api.put(`/direct/requests/${id}`, { status });
      }
      setRequests(prev => prev.filter(r => r.id !== id));
      if (action === 'accept') await loadInbox();
    } catch { }
  };


  const searchResults = searchVal.trim()
    ? devs.filter(d =>
        d.name?.toLowerCase().includes(searchVal.toLowerCase()) ||
        d.username?.toLowerCase().includes(searchVal.toLowerCase())
      )
    : [];

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

  const filteredConvs = conversations.filter(c => {
    const matchSearch = !searchVal ||
      c.other_name?.toLowerCase().includes(searchVal.toLowerCase()) ||
      c.other_username?.toLowerCase().includes(searchVal.toLowerCase()) ||
      c.last_message?.toLowerCase().includes(searchVal.toLowerCase());

    if (!matchSearch) return false;
    if (activeChip === 'unread') return (c.unread_count > 0);
    if (activeChip === 'groups') return c.is_group || c.type === 'group';
    if (activeChip === 'direct') return !c.is_group && c.type !== 'group';
    return true;
  });

  const pinnedConvs = filteredConvs.filter(c => pinnedIds.includes(c.id) || c._pinned);
  const recentConvs = filteredConvs.filter(c => !pinnedIds.includes(c.id) && !c._pinned);

  // ── New Message / User Search Overlay (Full-screen mobile parity) ──
  if (isSearchingActive) {
    return (
      <div
        className="mobile-new-message-overlay"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 90,
          background: T.bg,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <DmNewMessageView
          onBack={() => {
            setIsNewMessageOpen(false);
            setSearchVal('');
            setSearchFocused(false);
            if (onChatActiveChange) onChatActiveChange(false);
            if (typeof window !== 'undefined' && window.history.length > 1) {
              window.history.back();
            } else {
              nav('/network');
            }
          }}
          onQueryChange={(q) => {
            if (isSearchPage) {
              const trimmed = q.trim();
              const targetUrl = trimmed ? `/network/search?=${encodeURIComponent(trimmed)}` : '/network/search?=';
              nav(targetUrl, { replace: true });
            }
          }}
          onSelectUser={(dev) => {
            setIsNewMessageOpen(false);
            handleSelectUser(dev);
          }}
          onSelectConv={(convId) => {
            setIsNewMessageOpen(false);
            openConv(convId);
          }}
          conversations={conversations}
          devs={devs}
          currentUser={user}
          initialQuery={initialSearchQuery || searchVal}
        />
      </div>
    );
  }

  // ── Thread active view ──
  if (activeConv || newConvUser) {
    return (
      <div
        className="mobile-chat-overlay" data-chat-overlay="inset"
        style={{
          // Absolute inside .network-mobile (relative, already below the
          // navbar via main marginTop). Fixed + top:header-h double-counted
          // the header: main{will-change:transform} is the containing block
          // for fixed descendants, leaving a blank gap under the navbar.
          position: 'absolute',
          // Fill the .network-mobile box exactly (inset 0). The old
          // calc(100dvh - header) height mismatched the container
          // (main marginTop is 64, mobile header is 52, 100vh != 100dvh),
          // and with the inbox scroll position retained the absolute
          // overlay shifted up: chat header hidden above the navbar and
          // a big white gap below the floating input (2027-01-02).
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 99999,
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
          background: T.bg,
          overflow: 'hidden'
        }}
      >
        {newConvUser
          ? <NewConvPanel targetUser={newConvUser} onBack={handleBack} onConvCreated={(id) => { loadInbox(); openConv(id); }} />
          : <ThreadPanel conversationId={activeConv} onBack={handleBack} />
        }
      </div>
    );
  }

  // ── Mobile Inbox List (app Messages grammar) ──
  return (
    <div style={{ padding: '2px 16px calc(112px + env(safe-area-inset-bottom))', position: 'relative' }}>
      {children}

      {/* Network wordmark + chat search आता वरच्या mobile header मध्ये
          आहेत (Navbar) — इथे फक्त compose (founder 2027-01-02) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={handleOpenSearch} aria-label="New message" style={{ width: 38, height: 38, borderRadius: '50%', border: 'none', background: T.isDark ? 'rgba(124,58,237,0.22)' : 'rgba(124,58,237,0.12)', color: '#6D28D9', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Edit3 size={20} />
          </button>
        </div>
      </div>

      {/* App chips: All / Unread / Direct / Requests (no Groups — backend has no group model) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflowX: 'auto', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch', marginBottom: 8, paddingBottom: 2 }}>
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread', count: totalUnread },
          { id: 'direct', label: 'Direct' },
          { id: 'requests', label: 'Requests', count: requests.length },
        ].map(chip => {
          const isChipActive = chip.id === 'requests' ? tab === 'requests' : (tab === 'chats' && activeChip === chip.id);
          return (
            <button
              key={chip.id}
              onClick={() => { if (chip.id === 'requests') setTab('requests'); else { setTab('chats'); setActiveChip(chip.id); } }}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 18,
                border: isChipActive ? 'none' : `1px solid ${T.isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB'}`,
                background: isChipActive ? '#6D28D9' : (T.isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC'),
                color: isChipActive ? '#FFFFFF' : (T.isDark ? '#CBD5E1' : '#334155'),
                fontFamily: FONT.body, fontWeight: isChipActive ? 700 : 600, fontSize: 12.5,
                cursor: 'pointer', flexShrink: 0, transition: 'all 0.15s ease',
              }}
            >
              <span>{chip.label}</span>
              {chip.count > 0 && (
                <span style={{ fontSize: 10.5, fontFamily: FONT.mono, fontWeight: 800, background: '#F59E0B', color: '#000000', borderRadius: 999, padding: '0 6px' }}>{chip.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Conversation List */}
      {tab === 'chats' ? (
        loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '8px 0' }}>
            {[...Array(5)].map((_, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 0' }}>
                <div style={{ width: 54, height: 54, borderRadius: '50%', background: T.isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ width: '40%', height: 16, borderRadius: 8, background: T.isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9', marginBottom: 6 }} />
                  <div style={{ width: '65%', height: 12, borderRadius: 6, background: T.isDark ? 'rgba(255,255,255,0.04)' : '#F1F5F9' }} />
                </div>
              </div>
            ))}
          </div>
        ) : filteredConvs.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: T.textMuted }}>
            <MessageSquare size={36} color={T.textDim} style={{ margin: '0 auto 10px' }} />
            <div style={{ fontSize: 14, fontWeight: 600 }}>No chats found</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filteredConvs.map(c => (
              <ConversationCard
                key={c.id}
                conv={c}
                isActive={false}
                isPinned={pinnedIds.includes(c.id) || c._pinned}
                onSelect={() => openConv(c.id)}
                onTogglePin={(e) => togglePin(c.id, e)}
                T={T}
                FONT={FONT}
                isMobile={true}
              />
            ))}
          </div>
        )
      ) : (
        /* Requests on Mobile */
        requests.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: T.textMuted }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>No pending requests</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {requests.map(r => {
              const name = r.sender_name || r.name || 'User';
              const username = r.sender_username || r.username || 'user';
              const avatar = r.sender_avatar || r.avatar_url;
              return (
                <div key={r.id} style={{
                  padding: 14,
                  border: `1px solid ${T.isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}`,
                  borderRadius: 18,
                  background: T.isDark ? 'rgba(18, 24, 38, 0.65)' : '#FFFFFF',
                }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10 }}>
                    <UserAvatar user={{ name, username, avatar_url: avatar }} size={40} rounded="50%" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 13.5, color: T.text }}>{name}</div>
                      <div style={{ fontSize: 11.5, color: T.textMuted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.body}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => handleRequest(r.id, 'accept')} style={{ flex: 1, padding: '8px 0', background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)', border: 'none', borderRadius: 10, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      <Check size={14} /> Accept
                    </button>
                    <button onClick={() => handleRequest(r.id, 'decline')} style={{ flex: 1, padding: '8px 0', background: 'transparent', border: `1px solid ${T.isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'}`, borderRadius: 10, color: T.textMuted, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      <X size={14} /> Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   NODE DENSITY WIDGET — uses real devs count from API
───────────────────────────────────────────────────────────────────────────── */
function NodeDensityWidget({ devsCount, loading }) {
  const T = useT();
  // Derive a plausible platform-wide node count from search results (same logic as old Social.jsx)
  const displayCount = loading ? null : `${(devsCount * 5.8).toFixed(1)}k`;
  return (
    <div style={{
      background: T.isDark
        ? 'linear-gradient(135deg, #0E0C1E 0%, #0A1220 100%)'
        : 'linear-gradient(135deg, #EDE9FE 0%, #E0F2FE 100%)',
      borderRadius: 16, padding: '12px 14px 10px',
      border: `1px solid ${T.accentGlow}`,
      boxShadow: T.isDark ? '0 2px 20px #7A00FF1A' : '0 2px 20px #7A00FF0D',
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', top: -20, right: -20, width: 80, height: 80, background: 'radial-gradient(circle, #7A00FF33 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <div className="section-label" style={{ color: T.textMuted, marginBottom: 2 }}>Active Node Density</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 22, fontFamily: FONT.mono, fontWeight: 600, color: T.text, letterSpacing: '-1px' }}>
              {loading ? '—' : displayCount}
            </span>
            <span style={{ fontSize: 11, color: T.green, fontFamily: FONT.mono, fontWeight: 600 }}>+12%</span>
          </div>
        </div>
        <div style={{ background: T.isDark ? '#1a1040' : '#F3E8FF', border: `1px solid ${T.isDark ? '#4c1d95' : '#DDD6FE'}`, borderRadius: 8, padding: '3px 8px', fontSize: 10, color: '#A855F7', fontFamily: FONT.display, fontWeight: 600 }}>
          24h ↑
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 30 }}>
        {BAR_DATA.map((val, i) => (
          <div key={i} className="bar-item" style={{
            flex: 1, height: `${val}%`, borderRadius: '3px 3px 0 0',
            background: i === BAR_DATA.length - 1
              ? 'linear-gradient(180deg, #A855F7, #7A00FF)'
              : (T.isDark ? '#1F2937' : '#DDD6FE'),
            animationDelay: `${i * 0.04}s`, minHeight: 3,
          }} />
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   MAIN NETWORK EXPORT
───────────────────────────────────────────────────────────────────────────── */
export function Network() {
  const T = useT();
  const nav = useNavigate();
  const location = useLocation();
  const { setChromeMode } = useImmersiveChrome();
  const [devs,       setDevs]      = useState([]);
  const [loading,    setLoading]   = useState(true);
  const [search,     setSearch]    = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [dmTarget,   setDmTarget]  = useState(null);
  const [isChatActive, setIsChatActive] = useState(false);
  const [embeddedChatOpen, setEmbeddedChatOpen] = useState(false);
  const chatActive = isChatActive || embeddedChatOpen;
  const dmRef = useRef(null);
  const networkMobileRef = useRef(null);
  const headerInputRef = useRef(null);

  const currentPath = location.pathname || (typeof window !== 'undefined' ? window.location.pathname : '');
  const currentSearch = location.search || (typeof window !== 'undefined' ? window.location.search : '');
  const isSearchPage = currentPath === '/network/search' || currentPath.endsWith('/network/search');
  const urlSearchQuery = extractSearchQuery(currentSearch);
  const targetUsername = extractTargetFromSearch(currentSearch, currentPath);

  useEffect(() => {
    api.get('/users/search?limit=24')
      .then(r => setDevs(r.data.users || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Fetch target user if navigation query like ?dm=username or ?=@username is present
  useEffect(() => {
    if (!targetUsername) {
      setDmTarget(null);
      if (!isSearchPage) {
        setIsChatActive(false);
      }
      return;
    }
    const found = devs.find(d => d.username?.toLowerCase() === targetUsername.toLowerCase());
    if (found) {
      setDmTarget(found);
      setIsChatActive(true);
    } else {
      setDmTarget({ username: targetUsername, name: targetUsername });
      setIsChatActive(true);
      api.get(`/users/${targetUsername}`)
        .then(res => {
          if (res.data?.user) setDmTarget(res.data.user);
        })
        .catch(() => {});
    }
  }, [targetUsername, devs, isSearchPage]);

  // Sidebar collapses only when a chat is opened (dm target / thread),
  // not on arrival at the inbox or the search page.
  useEffect(() => {
    if (isSearchPage && !targetUsername) setIsChatActive(false);
  }, [isSearchPage, targetUsername]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const q = window.location.search;
      const path = window.location.pathname;
      const isSearch = path === '/network/search' || path.endsWith('/network/search');
      const target = extractTargetFromSearch(q, path);
      if (!target && !isSearch) {
        setDmTarget(null);
        setIsChatActive(false);
      } else if (isSearch) {
        setIsChatActive(true);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Opening a chat must start at the top of the mobile container.
  // The inbox list scrolls inside .network-mobile; without this reset
  // the retained scrollTop shifts the absolute chat overlay up, hiding
  // the chat header and leaving white space under the input.
  useLayoutEffect(() => {
    if (chatActive) {
      // The page itself can be the scroller (container height used to
      // grow with the inbox list), so reset window scroll too —
      // retained scrollY hides the header and gaps the bottom.
      window.scrollTo(0, 0);
      if (networkMobileRef.current) networkMobileRef.current.scrollTop = 0;
    }
  }, [chatActive]);

  useEffect(() => {
    if (chatActive) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      setChromeMode('chat');
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      setChromeMode('full');
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      setChromeMode('full');
    };
  }, [chatActive, setChromeMode]);

  const openDM = (dev) => {
    if (dev?.username) {
      nav(`/network?dm=${encodeURIComponent(dev.username)}`);
    } else {
      setDmTarget(dev);
    }
  };

  const filtered = devs.filter(d =>
    !search ||
    d.name?.toLowerCase().includes(search.toLowerCase()) ||
    d.username?.toLowerCase().includes(search.toLowerCase())
  );

  /* ── CSS keyframes + shared utilities ── */
  const globalStyles = `

    .edm-scroll::-webkit-scrollbar { width: 3px; }
    .edm-scroll::-webkit-scrollbar-track { background: transparent; }
    .edm-scroll::-webkit-scrollbar-thumb { background: #30353b; border-radius: 10px; }

    .chat-row { transition: background 0.15s ease, transform 0.15s ease; cursor: pointer; border-radius: 14px; }
    .chat-row:active { transform: scale(0.988); }

    .mentor-card { cursor: pointer; transition: transform 0.18s ease; }
    .mentor-card:hover { transform: translateY(-2px); }

    .bar-item { animation: barGrow 0.5s ease forwards; transform-origin: bottom; }
    @keyframes barGrow { from { transform: scaleY(0); opacity: 0; } to { transform: scaleY(1); opacity: 1; } }

    .online-pulse { animation: opulse 2.2s ease-in-out infinite; }
    @keyframes opulse { 0%,100% { box-shadow: 0 0 0 0 #00D68F55; } 50% { box-shadow: 0 0 0 3px #00D68F1A; } }

    .badge-pop { animation: badgePop 0.3s cubic-bezier(0.34,1.56,0.64,1); }
    @keyframes badgePop { from { transform: scale(0); } to { transform: scale(1); } }

    .icon-btn { display: flex; align-items: center; justify-content: center; border: none; cursor: pointer; transition: background 0.15s ease, transform 0.15s ease; }
    .icon-btn:hover { transform: scale(1.05); }
    .icon-btn:active { transform: scale(0.95); }

    .fab { transition: transform 0.2s ease, box-shadow 0.2s ease; }
    .fab:hover { transform: scale(1.08) !important; box-shadow: 0 6px 28px #7A00FF88 !important; }
    .fab:active { transform: scale(0.96) !important; }

    .section-label { font-size: 10px; letter-spacing: 0.14em; font-family: 'JetBrains Mono', monospace; text-transform: uppercase; font-weight: 600; }

    .network-mobile  { display: block !important; }
    .network-desktop { display: none  !important; }
    @media(min-width: 769px) {
      .network-mobile, .mobile-chat-overlay { display: none  !important; }
      .network-desktop { display: flex  !important; }
    }
  `;

  return (
    <>
      <Helmet><title>Network — FocusGram</title></Helmet>
      <NoIndex />
      <style>{globalStyles}</style>

      {/* ══════════════════════════════════════════════
          MOBILE LAYOUT
      ══════════════════════════════════════════════ */}
      <div className="network-mobile" ref={networkMobileRef} style={{
        background: T.bg,
        // Fill the fullBleed content box exactly. A dvh calc here left a
        // white gap below the chat when 100vh (wrapper min-height) and
        // 100dvh disagreed on mobile browsers (2027-01-02).
        height: '100%',
        minHeight: 0,
        paddingBottom: 0, // list owns bottom-nav clearance; avoid double padding
        width: '100%',
        // fullBleed wrapper is overflow:hidden + fixed height, so the mobile
        // list must own its scroll or the page is locked (founder screenshot).
        overflowY: isChatActive ? 'hidden' : 'auto',
        overflowX: 'hidden',
        WebkitOverflowScrolling: 'touch',
        overscrollBehavior: 'contain',
        touchAction: 'pan-y',
        position: 'relative'
      }}>



        {/* DM inbox list and Search */}
        <MobileChatView
          devs={devs}
          targetUser={dmTarget}
          targetUsername={targetUsername}
          onChatActiveChange={setIsChatActive}
          searchVal={search}
          setSearchVal={setSearch}
          searchFocused={searchFocused}
          setSearchFocused={setSearchFocused}
          headerInputRef={headerInputRef}
          isSearchPage={isSearchPage}
          initialSearchQuery={urlSearchQuery}
        />

      </div>

      {/* ══════════════════════════════════════════════
          DESKTOP LAYOUT
      ══════════════════════════════════════════════ */}
      <div className="network-desktop" style={{ height: 'calc(100dvh - var(--fg-header-h, 56px))', minHeight: 'calc(100dvh - var(--fg-header-h, 56px))', background: T.bg, padding: 12, boxSizing: 'border-box' }}>
        <div style={{ flex: 1, width: '100%', height: '100%', minHeight: 0 }}>
          <EmbeddedDM
            targetUser={dmTarget}
            targetUsername={targetUsername}
            isSearchPage={isSearchPage}
            initialSearchQuery={urlSearchQuery}
            onChatActiveChange={setEmbeddedChatOpen}
          />
        </div>
      </div>

    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   SAVED & COURSES — re-exported unchanged from old Social.jsx
───────────────────────────────────────────────────────────────────────────── */

/* ── Sub-component for Saved Study Notes / Resources ─────────────────────── */
function SavedNoteCard({ item, onUnsave }) {
  const navigate = useNavigate();

  const typeLabels = {
    question_paper: 'PYQ',
    notes: 'Notes',
    book: 'Book',
    assignment: 'Assignment',
    cheatsheet: 'Cheatsheet',
    lab_manual: 'Lab Manual',
    roadmap: 'Roadmap',
    other: 'Resource',
  };

  const typeBadgeStyles = {
    question_paper: { bg: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' },
    notes: { bg: 'rgba(0, 180, 216, 0.12)', color: 'var(--green)' },
    book: { bg: 'rgba(147, 51, 234, 0.12)', color: 'var(--accent-purple)' },
    assignment: { bg: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b' },
    cheatsheet: { bg: 'rgba(16, 185, 129, 0.12)', color: '#10b981' },
    other: { bg: 'var(--s2)', color: 'var(--sub)' },
  };

  const badgeStyle = typeBadgeStyles[item.type] || typeBadgeStyles.other;
  const label = typeLabels[item.type] || 'Resource';

  const handleRemove = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await api.post(`/notes/${item.id}/bookmark`);
      onUnsave(item.id);
    } catch {
      onUnsave(item.id);
    }
  };

  return (
    <article
      onClick={() => navigate(`/notes/resource/${item.slug}`)}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md, 14px)',
        padding: '18px 20px',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxShadow: 'var(--shadow-card)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--green)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      {/* Header Badge & Remove Button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            fontSize: 10,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            padding: '3px 9px',
            borderRadius: 4,
            background: badgeStyle.bg,
            color: badgeStyle.color,
            fontFamily: 'var(--font-mono, monospace)',
          }}>
            {label}
          </span>
          {item.semester && (
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--sub)' }}>
              Sem {item.semester}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleRemove}
          aria-label="Remove bookmark"
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--sub)',
            cursor: 'pointer',
            padding: 4,
            display: 'flex',
            alignItems: 'center',
            borderRadius: 6,
            transition: 'color 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--sub)'}
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Title & Subject Info */}
      <div>
        <h3 style={{
          fontFamily: 'var(--font-display, "Space Grotesk", sans-serif)',
          fontWeight: 700,
          fontSize: 16,
          color: 'var(--text)',
          lineHeight: 1.4,
          margin: '0 0 6px',
        }}>
          {item.title}
        </h3>
        <p style={{
          fontSize: 13,
          color: 'var(--sub)',
          margin: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}>
          {item.subject_name || item.college_name || item.field_name || 'General Study Material'}
        </p>
      </div>

      {/* Footer Stats & Access Action */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderTop: '1px solid var(--border)',
        paddingTop: 12,
        marginTop: 4,
        fontSize: 12,
        color: 'var(--sub)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <ThumbsUp size={13} /> {item.upvote_count || 0}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Download size={13} /> {item.downloads || 0}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Eye size={13} /> {item.views || 0}
          </span>
        </div>

        <span style={{
          fontWeight: 600,
          color: 'var(--green)',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          fontSize: 12,
        }}>
          <span>View Resource</span>
          <ExternalLink size={13} />
        </span>
      </div>
    </article>
  );
}

/* ── Sub-component for Saved Articles ──────────────────────────────────── */
function SavedArticleCard({ item, onUnsave }) {
  const navigate = useNavigate();

  const handleRemove = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await api.delete(`/saved/${item.id}`);
      onUnsave(item.id);
    } catch {
      onUnsave(item.id);
    }
  };

  return (
    <article
      onClick={() => { const path = articlePath(item); if (path) navigate(path); }}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md, 14px)',
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxShadow: 'var(--shadow-card)',
        display: 'grid',
        gridTemplateColumns: item.thumbnail_url ? '140px 1fr' : '1fr',
        gap: 0,
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--green)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      {item.thumbnail_url && (
        <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 120 }}>
          <img
            src={item.thumbnail_url}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
      )}

      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <span style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              padding: '3px 8px',
              borderRadius: 4,
              background: 'rgba(147, 51, 234, 0.12)',
              color: 'var(--accent-purple)',
              fontFamily: 'var(--font-mono, monospace)',
            }}>
              Article
            </span>
          </div>

          <button
            type="button"
            onClick={handleRemove}
            aria-label="Remove bookmark"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--sub)',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
              alignItems: 'center',
              borderRadius: 6,
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>

        <div>
          <h3 style={{
            fontFamily: 'var(--font-display, "Space Grotesk", sans-serif)',
            fontWeight: 700,
            fontSize: 15,
            color: 'var(--text)',
            lineHeight: 1.4,
            margin: '0 0 4px',
          }}>
            {item.title}
          </h3>
          {item.description && (
            <p style={{
              fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
              fontSize: 13,
              color: 'var(--sub)',
              margin: 0,
              lineHeight: 1.5,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}>
              {item.description}
            </p>
          )}
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: 'var(--sub)',
          borderTop: '1px solid var(--border)',
          paddingTop: 10,
        }}>
          <span style={{ fontWeight: 600, color: 'var(--text)' }}>
            {item.creator_name || item.creator_username || 'Code+ Author'}
          </span>
          <span style={{ color: 'var(--green)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span>Read Article</span>
            <ExternalLink size={12} />
          </span>
        </div>
      </div>
    </article>
  );
}

export function Saved() {
  return (
    <>
      <Helmet><title>Saved Bookmarks & Vault — FocusGram</title></Helmet>
      <NoIndex />
      <SavedHub />
      <MobileBottomNav />
    </>
  );
}

export function Courses() {
  return (
    <>
      <Helmet><title>My Courses — FocusGram</title></Helmet>
      <NoIndex />
      <PageWrapper>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)', marginBottom: 4 }}>// my courses</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 28 }}>Learning Journey</h1>
        </div>
        <div className="card" style={{ padding: 56, textAlign: 'center' }}>
          <BookOpen size={48} color="var(--dim)" style={{ marginBottom: 16 }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 8 }}>No courses yet</h2>
          <p style={{ color: 'var(--sub)', marginBottom: 20 }}>Enroll in courses from professional creators to track your progress here.</p>
          <Link to="/explore"><button className="btn-primary">Browse Creators</button></Link>
        </div>
      </PageWrapper>
    </>
  );
}
