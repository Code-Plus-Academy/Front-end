/**
 * Explore.jsx — CPA Content Discovery Engine
 *
 * Changes from previous version:
 *  1. YouTube-style auth gate — page is PUBLIC (no login needed to browse).
 *     Login is required ONLY for: clap (like), save (bookmark), comments.
 *     Unauthenticated users see a "Login to like / save / comment" modal prompt
 *     instead of being redirected. Same pattern as YouTube's home page.
 *
 *  2. Rich article cards — thumbnail comes from:
 *       a) article.og_image_url (manually uploaded at publish time, highest priority)
 *       b) First <img> found in article.content_blocks (auto-extracted)
 *       c) Type-specific gradient fallback
 *     Cards now show: thumbnail, title, author avatar (fetched from API),
 *     author name, time ago, view count, clap count — like a YouTube video card.
 *
 *  3. Thumbnail at publish time — the PublishModal (used by Studio) passes a
 *     separate thumbnail upload field. For the Explore page this means we always
 *     prefer og_image_url when available, otherwise auto-extract from blocks.
 *
 *  Integration map unchanged from before — see top of original file.
 */

'use client';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Search, X, Bookmark, BookOpen, Palette, Cloud, Plug, FileText, Heart, MessageSquare, SearchX, ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react';
import ClapIcon from '../components/icons/ClapIcon';
import { OfficialTypeIcon, CommentIcon, ShareIcon } from '../components/icons/OfficialIcons';
import { exploreTabFromSearch, withExploreTab } from '../lib/exploreTab';
import { Helmet } from 'react-helmet-async';
import { useNavigate, useLocation } from 'react-router-dom';
import MobileBottomNav from '../components/layout/MobileBottomNav';
import LottieSearchLoader from '../components/ui/LottieSearchLoader';

import api, { getErrorMessage } from '../api/axios';
import { EMAIL_REGEX, PASSWORD_REGEX } from '../constants/registration';
import { recordConsivaFormConsent } from '../utils/consivaConsent';
import {
  getGraphQLSearch,
  getGraphQLSearchSection,
  getGraphQLSearchCreators,
} from '../api/graphql';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DARK as DARK_T, LIGHT as LIGHT_T } from '../styles/tokens';
import VideoShortsRow, { ShortCard } from '../components/videos/VideoShortsRow';
import { columnsFor, pageLimitFor, gridStyle, contentWidthFor } from '../utils/responsiveGrid';
import VideoDiscoveryBlock from '../components/videos/VideoDiscoveryBlock';
import { articlePath } from '../lib/contentLinks';
import { TopProfileCard, PeopleCard } from '../components/people/PeopleCards';

/* ─────────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS
───────────────────────────────────────────────────────────────────────────── */
function useT() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const base = isDark ? DARK_T : LIGHT_T;
  return {
    bg:        isDark ? '#0B0F14'  : '#F8FAFC',
    card:      isDark ? '#111827'  : '#FFFFFF',
    cardHov:   isDark ? '#161f2e'  : '#FAFAFA',
    border:    isDark ? base.cardBorder : 'rgba(0,0,0,0.08)',
    borderHov: isDark ? '#374151'  : '#D1D5DB',
    text:      base.txt,
    sub:       base.txt2,
    muted:     base.txt3,
    tint:      isDark ? 'rgba(122,0,255,0.12)' : '#F3E8FF',
    inputBg:   isDark ? '#1F2937'  : '#F1F5F9',
    navBg:     isDark ? '#0B0F14'  : '#FFFFFF',
    codeBg:    isDark ? '#0d1117'  : '#F8F8FF',
    isDark,
    purple:     base.accent,
    purpleHov:  isDark ? '#6A00E6' : '#6B12DD',
    purpleDark: isDark ? '#9333EA' : '#7c3aed',
    purpleTint: isDark ? 'rgba(122,0,255,0.12)' : '#F3E8FF',
    purpleGlow: 'rgba(122,0,255,0.25)',
    success:    base.green,
    error:      base.red || '#DC2626',
    overlay:    isDark ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.55)',
  };
}

/* ─────────────────────────────────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────────────────────────────────── */
// Mobile app Explore tabs (founder naming: Deep Bites / Quick Bites)
const CHIP_MAP = {
  'Deep Bites':  null,
  'Quick Bites': null,
  'Notes':       null,
  'Articles':    null,
};
const CHIPS = Object.keys(CHIP_MAP);

const TYPE_META = {
  'standard-article':  { icon: '◆', color: '#4F46E5', mono: 'article'    },
  'course':            { icon: '▣', color: '#7A00FF', mono: 'course'     },
  'project-showcase':  { icon: '◉', color: '#0891B2', mono: 'project'    },
  'tech-deep-dive':    { icon: '⬡', color: '#3B82F6', mono: 'deep-dive'  },
  'learning-path':     { icon: '▷', color: '#E11D48', mono: 'learning'   },
  'resource-article':  { icon: '⬢', color: '#F97316', mono: 'resource'   },
  'repository-article':{ icon: '⬡', color: '#B45309', mono: 'repo'       },
  'document-article':  { icon: '◆', color: '#4F46E5', mono: 'doc'        },
  'toolkit':           { icon: '⬢', color: '#F97316', mono: 'toolkit'    },
  'comparison':        { icon: '◈', color: '#16A34A', mono: 'compare'    },
  'code-playground':   { icon: '▷', color: '#E11D48', mono: 'playground' },
};
const COVER_GRAD = {
  'standard-article':  'linear-gradient(145deg,#1a1060,#0a0830)',
  'course':            'linear-gradient(145deg,#2a0060,#140030)',
  'project-showcase':  'linear-gradient(145deg,#002a38,#001520)',
  'tech-deep-dive':    'linear-gradient(145deg,#0a1a4a,#1a0a4a)',
  'learning-path':     'linear-gradient(145deg,#3a0018,#180008)',
  'resource-article':  'linear-gradient(145deg,#3a0e00,#1a0500)',
  'repository-article':'linear-gradient(145deg,#2a1a00,#140c00)',
  'toolkit':           'linear-gradient(145deg,#3a0e00,#1a0500)',
};
function typeMeta(pageType) {
  return TYPE_META[pageType] || { icon: '◆', color: '#4F46E5', mono: pageType || 'article' };
}
function coverGrad(pageType) {
  return COVER_GRAD[pageType] || COVER_GRAD['standard-article'];
}

/* ─────────────────────────────────────────────────────────────────────────────
   THUMBNAIL EXTRACTOR
   Pulls the first image URL from content_blocks if og_image_url is not set.
   Supports image blocks, hero blocks, and inline <img> in HTML blocks.
───────────────────────────────────────────────────────────────────────────── */
const GENERIC_COVER_RE = /(notes[-_ ]?arena|notes-thumbnail|default[-_ ]?(cover|thumbnail)|placeholder)/i;
function honestCover(url) { return url && !GENERIC_COVER_RE.test(String(url)) ? url : null; }
// Honest list filter: hide untitled / obvious test rows, never real titles.
const JUNK_TITLE_RE = /^(untitled([\s_-]+(article|post|material|notes?|page))?|(beta[\s_-]*)?(test|testing|demo|sample)([\s_-]+(article|post|material|notes?|page))?|asdf+|qwerty|lorem( ipsum)?|x{3,}|\.+|-+)$/i;
function isHonestTitle(title) {
  const t = String(title || '').trim();
  return t.length >= 3 && !JUNK_TITLE_RE.test(t);
}
function isHonestItem(item) {
  return isHonestTitle(item?.title) && isHonestTitle(String(item?.slug || 'x').replace(/[-_]+/g, ' '));
}
function honestItems(items) {
  const seen = new Set();
  return (Array.isArray(items) ? items : []).filter(it => {
    if (!isHonestItem(it)) return false;
    const key = String(it.id ?? it.slug ?? `${it.title}|${it.creator_username || it.uploader_username || ''}`);
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}
// Varied-hue cover art seeded by item, so fallback covers differ per card
// without inventing a thumbnail. Subject/file art only — title is NOT
// repeated on the cover (card title below already shows it).
function coverHue(seed) {
  let h = 0; const str = String(seed || 'focusgram');
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
  return h;
}
function coverGradient(seed) {
  const h = coverHue(seed);
  return `linear-gradient(135deg,hsl(${h} 72% 22%),hsl(${(h + 55) % 360} 78% 42%) 58%,hsl(${(h + 115) % 360} 85% 52%))`;
}
function plural(n, one, many) { return `${fmtCount(n)} ${Number(n) === 1 ? one : many}`; }
function fileMeta(note) {
  const parts = [];
  const ext = String(note.file_type || note.file_extension || note.mime_type || '').split('/').pop().replace(/^\./, '').toUpperCase();
  if (ext && ext.length <= 5) parts.push(ext);
  const pages = note.page_count ?? note.pages;
  if (pages) parts.push(plural(pages, 'page', 'pages'));
  const size = Number(note.file_size_bytes ?? note.file_size);
  if (size > 0) parts.push(size >= 1048576 ? `${(size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`);
  return parts;
}
function subjectOf(item) {
  return item.subject_name || item.subject || item.topic_name || item.topic || item.category_name || item.category || item.field_name || item.field || '';
}
function parseMaybeJson(value, fallback) {
  if (value && typeof value === 'object') return value;
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try { return JSON.parse(value); } catch { return fallback; }
}
function cleanExcerpt(value) {
  return String(value || '').replace(/<[^>]*>/g, ' ').replace(/[#>*_`~]/g, ' ').replace(/\s+/g, ' ').trim();
}
function blockExcerpt(article) {
  const blocks = parseMaybeJson(article.content_blocks || article.contentBlocks, []);
  if (!Array.isArray(blocks)) return '';
  for (const block of blocks) {
    const d = block?.data || block || {};
    const text = d.subtitle || d.description || d.excerpt || d.summary || d.content || d.body || d.text || (Array.isArray(d.points) ? d.points[0] : '');
    const clean = cleanExcerpt(text);
    if (clean && clean.toLowerCase() !== String(article.title || '').trim().toLowerCase()) return clean;
  }
  return '';
}
const GENERIC_EXCERPT_RE = /^(read (this|the|more)|click (here|to read)|learn more|discover more|explore (this|the)|welcome to|in this (article|post|blog)|this (article|post|blog) (is about|covers|explains|will)|no description( available)?|description not available|untitled)/i;
function isGenericExcerpt(clean, title) {
  const norm = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const c = norm(clean), t = norm(title);
  if (!c || c.length < 24) return true;
  if (t && (c === t || c.startsWith(t + ' ') || t.startsWith(c))) return true;
  return GENERIC_EXCERPT_RE.test(clean.trim());
}
function articleExcerpt(article) {
  const meta = parseMaybeJson(article.meta, {}), metadata = parseMaybeJson(article.metadata, {});
  const candidates = [article.excerpt, article.description, article.snippet, article.summary, article.subtitle, article.seo_description, article.intro, meta.excerpt, meta.description, meta.summary, meta.subtitle, metadata.excerpt, metadata.description, metadata.summary, article.content, article.body, blockExcerpt(article)];
  for (const c of candidates) { const clean = cleanExcerpt(c); if (clean && !isGenericExcerpt(clean, article.title)) return clean; }
  return '';
}
function normalizeTagList(raw, out = []) {
  if (raw == null) return out;
  if (Array.isArray(raw)) { raw.forEach(v => normalizeTagList(v, out)); return out; }
  if (typeof raw === 'object') { normalizeTagList(raw.name || raw.label || raw.title || raw.slug || '', out); return out; }
  let text = String(raw).trim();
  const parsed = parseMaybeJson(text, null);
  if (parsed && typeof parsed === 'object') return normalizeTagList(parsed, out);
  // Backend rows contain malformed tag strings like: Go",\n"System Design",\n"Caching
  text = text.replace(/^\[|\]$/g, '');
  text.split(/"\s*,\s*"|'\s*,\s*'|\r?\n|[,;|]/).forEach(part => {
    const tag = part.replace(/^["'\[\]\s#]+|["'\[\]\s]+$/g, '').trim();
    if (tag) out.push(tag);
  });
  return out;
}
function articleTags(article) {
  const meta = parseMaybeJson(article.meta, {}), metadata = parseMaybeJson(article.metadata, {});
  const sources = [article.tags, article.topics, article.keywords, meta.tags, meta.topics, meta.keywords, metadata.tags, metadata.topics, metadata.keywords];
  for (const raw of sources) {
    const tags = [...new Set(normalizeTagList(raw))];
    if (tags.length) return tags;
  }
  return [];
}
function readMins(article) {
  const m = article.read_time_mins || article.read_time_minutes || article.reading_time || article.read_time;
  if (m) return Math.max(1, Math.round(Number(m)) || 1);
  if (article.word_count) return Math.max(1, Math.ceil(article.word_count / 250));
  return null;
}
function extractThumbnail(article) {
  // Priority 1: manually set OG image (uploaded at publish time).
  // Repeated generic Notes Arena covers are data fallbacks, not this item's
  // thumbnail — treat as missing so the honest type fallback renders.
  if (honestCover(article.og_image_url)) return article.og_image_url;

  // Priority 2: scan content_blocks for first image
  const blocks = Array.isArray(article.content_blocks)
    ? article.content_blocks
    : (typeof article.content_blocks === 'string'
        ? (() => { try { return JSON.parse(article.content_blocks); } catch { return []; } })()
        : []);

  for (const block of blocks) {
    // image / hero block with direct src
    if (block?.src && typeof block.src === 'string' && block.src.startsWith('http') && honestCover(block.src)) {
      return block.src;
    }
    if (block?.url && typeof block.url === 'string' && block.url.startsWith('http') && honestCover(block.url)) {
      return block.url;
    }
    // HTML / markdown block — extract first <img src="...">
    if (block?.html || block?.content) {
      const html = block.html || block.content || '';
      const match = html.match(/src=["']([^"']+)["']/);
      if (match && match[1].startsWith('http') && honestCover(match[1])) return match[1];
    }
  }

  return null; // honest gradient fallback, no repeated generic cover
}

/* ─────────────────────────────────────────────────────────────────────────────
   TIME AGO
───────────────────────────────────────────────────────────────────────────── */
function timeAgo(date) {
  if (!date) return '';
  const m = Math.floor((Date.now() - new Date(date)) / 60000);
  if (m < 60)        return `${m} min ago`;
  if (m < 1440)      return `${Math.floor(m / 60)} hr ago`;
  if (m < 43200)     return `${Math.floor(m / 1440)} d ago`;
  const months = Math.floor(m / 43200);
  if (months < 12)   return `${months} ${months === 1 ? 'month' : 'months'} ago`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? 'year' : 'years'} ago`;
}

function fmtCount(n) {
  if (!n) return '0';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

/* ─────────────────────────────────────────────────────────────────────────────
   DEBOUNCE HOOK
───────────────────────────────────────────────────────────────────────────── */
function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/* ─────────────────────────────────────────────────────────────────────────────
   LOGIN PROMPT MODAL
   Shown when a guest tries to like / save / comment.
   YouTube-style: non-blocking, dismissible, appears in-place.
───────────────────────────────────────────────────────────────────────────── */
function LoginPromptModal({ reason, onClose, t }) {
  const navigate = useNavigate();
  const { login, refreshUser } = useAuth();
  const [mode, setMode] = useState('choice'); // choice | login | signup | otp | done
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '', date_of_birth: '', consent: false, otp: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const REASONS = {
    like:    { icon: <Heart size={22} color={t.purple} />, title: 'Like this article?',   sub: 'Sign in to show your appreciation to creators.' },
    save:    { icon: <Bookmark size={22} color={t.purple} />, title: 'Save for later?',      sub: 'Sign in to build your personal reading list.'   },
    comment: { icon: <MessageSquare size={22} color={t.purple} />, title: 'Join the discussion?', sub: 'Sign in to comment and connect with creators.'   },
    try:     { icon: <Search size={22} color={t.purple} />, title: 'Try FocusGram',        sub: 'Log in or sign up here — you stay on Explore.' },
  };
  const r = REASONS[reason] || REASONS.like;
  const heading = mode === 'login' ? 'Log in to FocusGram'
    : mode === 'signup' ? 'Create your account'
    : mode === 'otp' ? 'Verify your email'
    : mode === 'done' ? 'Email verified'
    : r.title;
  const subheading = mode === 'login' ? 'Use your email and password. You will stay on this Explore page.'
    : mode === 'signup' ? 'Start registration here with your email. No page change yet.'
    : mode === 'otp' ? `Enter the 6-digit code sent to ${form.email || 'your email'}.`
    : mode === 'done' ? 'Continue on the normal registration page to finish your profile setup.'
    : r.sub;

  const setField = (key, value) => { setForm(prev => ({ ...prev, [key]: value })); setError(''); };
  const switchMode = (next) => { setMode(next); setError(''); setNotice(''); };
  const fail = (err, fallback) => setError(
    err?.response?.data?.error?.message || err?.response?.data?.message || getErrorMessage(err) || fallback
  );

  const submitLogin = async (e) => {
    e.preventDefault();
    if (!EMAIL_REGEX.test(form.email.trim())) { setError('Enter a valid email address.'); return; }
    if (!form.password) { setError('Enter your password.'); return; }
    setBusy(true); setError('');
    try {
      const res = await api.post('/auth/login', { email: form.email.trim(), password: form.password });
      if (login) login(res.data);
      await refreshUser();
      onClose(); // stay on Explore
    } catch (err) {
      fail(err, err?.response?.status === 401 ? 'Invalid email or password.' : 'Could not log in. Please try again.');
    } finally { setBusy(false); }
  };

  const submitSignup = async (e) => {
    e.preventDefault();
    if (!EMAIL_REGEX.test(form.email.trim())) { setError('Enter a valid email address.'); return; }
    if (!PASSWORD_REGEX.test(form.password)) {
      setError('Password must be 8+ characters with uppercase, lowercase, number, and special character.'); return;
    }
    if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return; }
    if (!form.date_of_birth) { setError('Date of birth is required.'); return; }
    if (!form.consent) { setError('Please agree to the Terms and Privacy Policy.'); return; }
    setBusy(true); setError('');
    try {
      await api.post('/auth/register/start', {
        email: form.email.trim(),
        password: form.password,
        date_of_birth: form.date_of_birth,
        terms_privacy_consent: true,
      });
      void recordConsivaFormConsent({
        formType: 'signup',
        formLabel: 'Account Registration',
        consentText: 'I agree to the processing of my personal data to create my account.',
        consentGiven: true,
        fieldsDisclosed: ['email', 'password', 'date_of_birth'],
      });
      setForm(prev => ({ ...prev, password: '', confirmPassword: '', otp: '' }));
      await refreshUser();
      setNotice('Verification code sent. Check your email.');
      setMode('otp'); // user stays in this popup on Explore
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      if (code === 'EMAIL_EXISTS') setError('An account with this email already exists. Log in instead.');
      else fail(err, 'Could not start registration. Please try again.');
    } finally { setBusy(false); }
  };

  const submitOtp = async (e) => {
    e.preventDefault();
    const code = form.otp.replace(/\D/g, '').slice(0, 6);
    if (code.length !== 6) { setError('Enter all 6 digits of your verification code.'); return; }
    setBusy(true); setError('');
    try {
      const res = await api.post('/auth/verify-email-otp', { email: form.email.trim(), otp: code });
      if (!res.data?.verified) throw new Error('Invalid or expired code.');
      await refreshUser();
      setNotice('');
      setMode('done');
    } catch (err) {
      fail(err, 'Invalid or expired code. Please try again.');
    } finally { setBusy(false); }
  };

  const resendOtp = async () => {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api.post('/auth/resend-verification', { email: form.email.trim() });
      setNotice('A new 6-digit verification code has been sent to your email.');
    } catch (err) {
      fail(err, 'Could not resend the code. Please try again.');
    } finally { setBusy(false); }
  };

  const inputStyle = {
    width: '100%', boxSizing: 'border-box', padding: '12px 14px', borderRadius: 10,
    border: `1.5px solid ${t.border}`, background: t.inputBg, color: t.text,
    fontSize: 14, fontFamily: "'Inter',sans-serif", outline: 'none',
  };
  const labelStyle = { display: 'block', fontSize: 12, fontWeight: 700, color: t.text, margin: '0 0 6px', fontFamily: "'Inter',sans-serif" };
  const primaryStyle = {
    width: '100%', padding: '13px', borderRadius: 10, background: t.purple, color: '#fff',
    border: 'none', fontSize: 14, fontWeight: 700, cursor: busy ? 'not-allowed' : 'pointer',
    fontFamily: "'Inter',sans-serif", boxShadow: `0 4px 18px ${t.purple}55`, opacity: busy ? 0.7 : 1,
  };
  const secondaryStyle = {
    width: '100%', padding: '13px', borderRadius: 10, background: 'none', color: t.purple,
    border: `1.5px solid ${t.purple}40`, fontSize: 14, fontWeight: 700,
    cursor: busy ? 'not-allowed' : 'pointer', fontFamily: "'Inter',sans-serif", opacity: busy ? 0.7 : 1,
  };
  const textBtnStyle = {
    background: 'none', border: 'none', cursor: 'pointer', color: t.muted,
    fontSize: 13, fontFamily: "'Inter',sans-serif", padding: '6px',
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: t.overlay,
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
        animation: 'fadeIn 0.15s ease',
      }}>
      <div
        role="dialog" aria-modal="true" aria-label={heading}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 520, maxHeight: '92dvh', overflowY: 'auto',
          background: t.card,
          borderRadius: '20px 20px 0 0',
          padding: '24px 24px calc(28px + env(safe-area-inset-bottom))',
          border: `1px solid ${t.border}`,
          borderBottom: 'none',
          boxShadow: '0 -8px 48px rgba(0,0,0,0.4)',
          animation: 'slideUp 0.22s cubic-bezier(0.34,1.56,0.64,1)',
        }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: t.border, margin: '0 auto 20px' }} />

        <div style={{
          width: 52, height: 52, borderRadius: '50%',
          background: `${t.purple}18`, border: `2px solid ${t.purple}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 14px', color: t.purple,
        }}>{r.icon}</div>

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{
            fontSize: 18, fontWeight: 700, color: t.text,
            fontFamily: "'Manrope',sans-serif", letterSpacing: '-0.025em', marginBottom: 8,
          }}>{heading}</div>
          <div style={{
            fontSize: 13, color: t.sub, fontFamily: "'Inter',sans-serif",
            lineHeight: 1.65, fontWeight: 400,
          }}>{subheading}</div>
        </div>

        {error && (
          <div role="alert" style={{
            padding: '10px 14px', borderRadius: 10, marginBottom: 14,
            background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.35)',
            color: '#EF4444', fontSize: 13, fontWeight: 600, fontFamily: "'Inter',sans-serif",
          }}>{error}</div>
        )}
        {notice && !error && (
          <div role="status" style={{
            padding: '10px 14px', borderRadius: 10, marginBottom: 14,
            background: `${t.purple}14`, border: `1px solid ${t.purple}35`,
            color: t.text, fontSize: 13, fontWeight: 600, fontFamily: "'Inter',sans-serif",
          }}>{notice}</div>
        )}

        {mode === 'choice' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" onClick={() => switchMode('login')} style={primaryStyle}>Log in</button>
            <button type="button" onClick={() => switchMode('signup')} style={secondaryStyle}>Sign up</button>
            <button type="button" onClick={onClose} style={textBtnStyle}>Not now</button>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={submitLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label htmlFor="fg-popup-login-email" style={labelStyle}>Email address</label>
              <input id="fg-popup-login-email" type="email" required autoComplete="email" autoFocus
                value={form.email} onChange={e => setField('email', e.target.value)}
                placeholder="you@example.com" style={inputStyle} />
            </div>
            <div>
              <label htmlFor="fg-popup-login-password" style={labelStyle}>Password</label>
              <input id="fg-popup-login-password" type="password" required autoComplete="current-password"
                value={form.password} onChange={e => setField('password', e.target.value)}
                placeholder="Your password" style={inputStyle} />
            </div>
            <button type="submit" disabled={busy} style={primaryStyle}>{busy ? 'Logging in…' : 'Log in'}</button>
            <button type="button" disabled={busy} onClick={() => switchMode('signup')} style={secondaryStyle}>Create a free account</button>
            <button type="button" onClick={() => switchMode('choice')} style={textBtnStyle}>Back</button>
          </form>
        )}

        {mode === 'signup' && (
          <form onSubmit={submitSignup} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label htmlFor="fg-popup-signup-email" style={labelStyle}>Email address</label>
              <input id="fg-popup-signup-email" type="email" required autoComplete="email" autoFocus
                value={form.email} onChange={e => setField('email', e.target.value)}
                placeholder="you@example.com" style={inputStyle} />
            </div>
            <div>
              <label htmlFor="fg-popup-signup-password" style={labelStyle}>Create password</label>
              <input id="fg-popup-signup-password" type="password" required autoComplete="new-password"
                value={form.password} onChange={e => setField('password', e.target.value)}
                placeholder="8+ characters" style={inputStyle} />
              <p style={{ margin: '6px 0 0', fontSize: 11, color: t.sub, fontFamily: "'Inter',sans-serif" }}>
                Use uppercase, lowercase, a number and a special character.
              </p>
            </div>
            <div>
              <label htmlFor="fg-popup-signup-confirm" style={labelStyle}>Confirm password</label>
              <input id="fg-popup-signup-confirm" type="password" required autoComplete="new-password"
                value={form.confirmPassword} onChange={e => setField('confirmPassword', e.target.value)}
                placeholder="Repeat your password" style={inputStyle} />
            </div>
            <div>
              <label htmlFor="fg-popup-signup-dob" style={labelStyle}>Date of birth</label>
              <input id="fg-popup-signup-dob" type="date" required
                max={new Date().toISOString().split('T')[0]}
                value={form.date_of_birth} onChange={e => setField('date_of_birth', e.target.value)}
                style={inputStyle} />
            </div>
            <label style={{
              display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 12,
              lineHeight: 1.5, color: t.sub, fontFamily: "'Inter',sans-serif", cursor: 'pointer',
            }}>
              <input type="checkbox" required checked={form.consent}
                onChange={e => setField('consent', e.target.checked)}
                style={{ marginTop: 2, flex: '0 0 auto' }} />
              <span>
                I agree to the processing of my personal data to create my account.{' '}
                (<a href="/terms" target="_blank" rel="noreferrer" style={{ color: t.purple, fontWeight: 700 }}>Terms</a>
                {' · '}
                <a href="/privacy" target="_blank" rel="noreferrer" style={{ color: t.purple, fontWeight: 700 }}>Privacy Policy</a>)
              </span>
            </label>
            <button type="submit" disabled={busy} style={primaryStyle}>{busy ? 'Creating account…' : 'Sign up with email'}</button>
            <button type="button" disabled={busy} onClick={() => switchMode('login')} style={secondaryStyle}>Already have an account? Log in</button>
            <button type="button" onClick={() => switchMode('choice')} style={textBtnStyle}>Back</button>
          </form>
        )}

        {mode === 'otp' && (
          <form onSubmit={submitOtp} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label htmlFor="fg-popup-otp" style={labelStyle}>6-digit verification code</label>
              <input id="fg-popup-otp" type="text" required autoFocus inputMode="numeric"
                autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
                value={form.otp} onChange={e => setField('otp', e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                style={{ ...inputStyle, textAlign: 'center', fontSize: 22, letterSpacing: '0.35em', fontWeight: 700 }} />
            </div>
            <button type="submit" disabled={busy} style={primaryStyle}>{busy ? 'Verifying…' : 'Verify email'}</button>
            <button type="button" disabled={busy} onClick={resendOtp} style={secondaryStyle}>Resend code</button>
            <button type="button" onClick={onClose} style={textBtnStyle}>Not now</button>
          </form>
        )}

        {mode === 'done' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" onClick={() => navigate('/register?next=%2Fexplore')} style={primaryStyle}>
              Continue registration
            </button>
            <button type="button" onClick={onClose} style={textBtnStyle}>Stay on Explore</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   PRIMITIVES
───────────────────────────────────────────────────────────────────────────── */
function Mono({ children, color, size = 9, t }) {
  return (
    <span style={{
      fontFamily: "'JetBrains Mono','Fira Mono',monospace",
      fontSize: size, fontWeight: 500,
      color: color || t.muted, letterSpacing: '0.04em', lineHeight: 1.4,
    }}>{children}</span>
  );
}

function Avatar({ src, initials, size = 28, bg }) {
  return (
    <img src={src || '/default-profile.svg'} alt={initials}
      style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, background: '#fff', border: `1.5px solid ${bg || '#7A00FF'}44` }} />
  );
}

function Tag({ label, color, t }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      fontSize: 10, fontWeight: 500, color,
      background: color + '16', borderRadius: 5,
      padding: '2px 7px', border: `1px solid ${color}28`,
      fontFamily: "'JetBrains Mono','Fira Mono',monospace",
      letterSpacing: '0.03em', lineHeight: 1.5,
    }}>{label}</span>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   THUMBNAIL — the new card cover
   Uses og_image_url → first image in blocks → gradient fallback
   YouTube-style 16:9 aspect ratio thumbnail
───────────────────────────────────────────────────────────────────────────── */
function Thumbnail({ article, horizontal = false }) {
  const m = typeMeta(article.page_type);
  const [coverBroken, setCoverBroken] = useState(false);
  const thumbnail = coverBroken ? null : extractThumbnail(article);
  const grad = coverGrad(article.page_type);

  const containerStyle = horizontal
    ? { position: 'relative', width: 160, height: 90, borderRadius: 8, overflow: 'hidden', flexShrink: 0, background: '#0a0a0a' }
    : { position: 'relative', paddingTop: '56.25%' /* 16:9 */, borderRadius: '12px 12px 0 0', overflow: 'hidden', flexShrink: 0 };

  const imageStyle = horizontal
    ? { width: '100%', height: '100%', objectFit: 'cover' }
    : { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' };

  if (thumbnail) {
    return (
      <div style={containerStyle}>
        <img
          src={thumbnail} alt=""
          loading="lazy"
          onError={() => setCoverBroken(true)}
          style={imageStyle}
        />
        {/* type badge */}
        {!horizontal && (
          <div style={{
            position: 'absolute', top: 8, left: 8, zIndex: 2,
            display: 'inline-flex', alignItems: 'center', gap: 4,
            background: m.color, borderRadius: 6, padding: '3px 8px',
            boxShadow: `0 2px 10px ${m.color}66`,
          }}>
            <span style={{ fontFamily: "'JetBrains Mono','Fira Mono',monospace", fontSize: 9, color: '#fff', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{m.icon} {m.mono}</span>
          </div>
        )}
        {/* duration / read time badge bottom-right */}
        {readMins(article) && (
          <div style={{
            position: 'absolute', bottom: 8, right: 8,
            background: 'rgba(0,0,0,0.78)', borderRadius: 5, padding: '2px 7px',
          }}>
            <span style={{ fontFamily: "'JetBrains Mono','Fira Mono',monospace", fontSize: 10, color: '#fff', fontWeight: 500 }}>{readMins(article)} min read</span>
          </div>
        )}
      </div>
    );
  }

  // Gradient fallback — varied hue per article, subject/tag art, no title repeat
  const artLabel = subjectOf(article) || articleTags(article)[0] || m.mono;
  return (
    <div style={{ ...containerStyle, background: coverGradient(article.id || article.slug || article.title) }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 0.14, backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
      <span style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center', justifyContent: 'center', color: '#fff', padding: 14, textAlign: 'center' }}>
        <OfficialTypeIcon type="articles" size={horizontal ? 30 : 44} />
        {!horizontal && <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'capitalize', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{artLabel}</span>}
      </span>
      {/* type badge */}
      {!horizontal && (
        <div style={{
          position: 'absolute', top: 8, left: 8,
          display: 'inline-flex', alignItems: 'center', gap: 4,
          background: m.color, borderRadius: 6, padding: '3px 8px',
          boxShadow: `0 2px 10px ${m.color}66`,
        }}>
          <span style={{ fontFamily: "'JetBrains Mono','Fira Mono',monospace", fontSize: 9, color: '#fff', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{m.icon} {m.mono}</span>
        </div>
      )}
      {readMins(article) && (
        <div style={{ position: 'absolute', bottom: 8, right: 8, background: 'rgba(0,0,0,0.6)', borderRadius: 5, padding: '2px 7px' }}>
          <span style={{ fontFamily: "'JetBrains Mono','Fira Mono',monospace", fontSize: 10, color: '#fff', fontWeight: 500 }}>{readMins(article)} min read</span>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   ARTICLE CARD — YouTube-style
   Thumbnail (16:9) → Title → Author row → Stats
   Auth actions (like, save) trigger LoginPromptModal for guests.
───────────────────────────────────────────────────────────────────────────── */
function ArticleCard({ article, t, onNavigate, onAuthRequired, horizontal = false }) {
  const { user } = useAuth();
  const [liked,  setLiked]  = useState(article.is_clapped || false);
  const [saved,  setSaved]  = useState(false);
  const [hov,    setHov]    = useState(false);
  const [clapCount, setClapCount] = useState(article.clap_count || 0);

  const m = typeMeta(article.page_type);
  const tags  = articleTags(article);
  const desc  = articleExcerpt(article);

  const avatar = article.creator_avatar_url || article.creator_avatar || article.creator?.avatar_url || article.creator?.avatar;
  const name = article.creator_display_name || article.creator_name || article.creator?.display_name || article.creator?.name || article.creator_username;
  const verified = article.creator_verified || article.creator?.verified || article.creator_username === 'cpaadmin';

  const handleClap = async (e) => {
    e.stopPropagation();
    if (!user) { onAuthRequired('like'); return; }
    const was = liked;
    setLiked(!was);
    setClapCount(c => was ? Math.max(0, c - 1) : c + 1);
    try {
      if (was) await api.delete(`/articles/${article.id}/clap`);
      else     await api.post(`/articles/${article.id}/clap`);
    } catch {
      setLiked(was);
      setClapCount(c => was ? c + 1 : Math.max(0, c - 1));
    }
  };

  const handleSave = (e) => {
    e.stopPropagation();
    if (!user) { onAuthRequired('save'); return; }
    setSaved(s => !s);
  };

  if (horizontal) {
    return (
      <div
        onClick={() => onNavigate(article)}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          background: hov ? t.cardHov : t.card,
          borderRadius: 14, border: `1px solid ${hov ? t.borderHov : t.border}`,
          overflow: 'hidden', cursor: 'pointer',
          boxShadow: t.isDark
            ? (hov ? '0 8px 40px rgba(0,0,0,0.5)' : '0 2px 16px rgba(0,0,0,0.35)')
            : (hov ? '0 8px 32px rgba(0,0,0,0.1)' : '0 1px 6px rgba(0,0,0,0.05)'),
          transform: hov ? 'translateY(-2px)' : 'translateY(0)',
          display: 'flex',
          gap: 16,
          padding: 12,
          alignItems: 'center',
          transition: 'all 0.18s ease',
        }}>
        <Thumbnail article={article} horizontal={true} />
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
          <div>
            <div style={{
              fontSize: 10, fontWeight: 700, color: m.color, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4, fontFamily: "'JetBrains Mono',monospace"
            }}>{m.mono}</div>
            <div style={{
              fontSize: 14, fontWeight: 700, color: t.text, lineHeight: 1.4,
              fontFamily: "'Manrope',sans-serif", marginBottom: 6,
              display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              letterSpacing: '-0.02em',
            }}>{article.title}</div>
            {desc && (
              <div style={{
                fontSize: 12, color: t.sub, lineHeight: 1.5,
                fontFamily: "'Inter',sans-serif", marginBottom: 8,
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              }}>{desc}</div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Avatar src={avatar} initials={article.creator_username} size={20} bg={m.color + 'cc'} />
              <span style={{ fontSize: 11, fontWeight: 600, color: t.sub, fontFamily: "'Inter',sans-serif", display: 'flex', alignItems: 'center', gap: 4 }}>
                @{article.creator_username}
                {verified && (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ display: 'inline-block', flexShrink: 0 }}>
                    <circle cx="12" cy="12" r="10" fill="#3B82F6" />
                    <path d="M8 12.5l2.5 2.5 5.5-5.5" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span style={{ fontSize: 10, color: t.muted, fontFamily: "'JetBrains Mono',monospace" }}>• {timeAgo(article.published_at)}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                onClick={handleClap}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer', color: liked ? m.color : (t.isDark ? '#CBD5E1' : '#334155'),
                  display: 'flex', alignItems: 'center', gap: 3
                }}>
                <ClapIcon size={26} width={24} height={26} color="currentColor" filled={liked} />
                <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace" }}>{fmtCount(clapCount)}</span>
              </button>
              <button
                onClick={handleSave}
                aria-label="Save article"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: saved ? t.purple : t.muted, display: 'flex', alignItems: 'center' }}>
                <Bookmark size={20} strokeWidth={2} fill={saved ? t.purple : 'none'} color={saved ? t.purple : t.muted} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onNavigate(article)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: t.card,
        border: `1px solid ${hov ? m.color + '44' : t.border}`,
        borderRadius: 18,
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        transform: hov ? 'translateY(-3px)' : 'none',
        boxShadow: hov ? (t.isDark ? '0 4px 20px rgba(0,0,0,0.45)' : '0 2px 12px rgba(0,0,0,0.08)') : 'none',
        display: 'flex',
        flexDirection: 'column',
        height: '100%', minWidth: 0, boxSizing: 'border-box',
      }}>

      {/* Thumbnail */}
      <div style={{ position: 'relative', overflow: 'hidden', borderBottom: `1px solid ${t.border}` }}>
        <Thumbnail article={article} />
      </div>

      {/* Card Body */}
      <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
        {/* Publisher row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', overflow: 'hidden', border: `1.5px solid ${m.color}44`, flexShrink: 0 }}>
            <Avatar
              src={avatar}
              initials={article.creator_username}
              size={36}
              bg={m.color}
            />
          </div>
          <span style={{ fontSize: 14.5, fontWeight: 700, color: t.text, fontFamily: "'Inter',sans-serif", display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name || article.creator_username}</span>
            {verified && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ display: 'inline-block', flexShrink: 0 }}>
                <circle cx="12" cy="12" r="10" fill="#3B82F6" />
                <path d="M8 12.5l2.5 2.5 5.5-5.5" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        </div>

        <div title={[article.creator_username ? `@${article.creator_username}` : '', article.view_count !== undefined ? plural(article.view_count, 'view', 'views') : '', article.published_at ? timeAgo(article.published_at) : ''].filter(Boolean).join(' • ')} style={{ fontSize: 12.5, color: t.muted, marginBottom: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {[article.creator_username ? `@${article.creator_username}` : '', article.view_count !== undefined ? plural(article.view_count, 'view', 'views') : '', article.published_at ? timeAgo(article.published_at) : ''].filter(Boolean).join(' • ')}
        </div>
        {/* Title */}
        <div style={{
          fontSize: 16, fontWeight: 600, color: t.text, lineHeight: 1.35, letterSpacing: '0.005em', wordSpacing: '0.08em',
          fontFamily: "'Manrope','Inter',sans-serif",
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          marginBottom: 6, minHeight: '2.6em',
          wordBreak: 'break-word',
        }}>{article.title}</div>
        <div aria-hidden={!desc} style={{ fontSize: 13, color: t.sub, lineHeight: 1.5, marginBottom: 8, minHeight: '3em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{desc || '\u00a0'}</div>
        <div aria-hidden={tags.length === 0} style={{ display: 'flex', gap: 6, flexWrap: 'nowrap', overflow: 'hidden', height: 24, minHeight: 24, marginBottom: 4 }}>
          {tags.slice(0, 2).map(tag => <span key={String(tag)} title={`#${String(tag).replace(/^#/, '')}`} style={{ fontSize: 11, fontWeight: 600, color: t.muted, border: `1px solid ${t.border}`, borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '42%' }}>#{String(tag).replace(/^#/, '')}</span>)}
          {tags.length > 2 && <span title={tags.slice(2).map(tag => `#${String(tag).replace(/^#/, '')}`).join(' ')} style={{ fontSize: 11, fontWeight: 700, color: t.muted, border: `1px solid ${t.border}`, borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap', flexShrink: 0 }}>+{tags.length - 2}</span>}
        </div>

        {/* Actions: clap / comment / share (real counts) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto', paddingTop: 10, color: t.sub, fontSize: 13, flexWrap: 'nowrap' }}>
          <button onClick={handleClap} style={{ background: 'none', border: 'none', cursor: 'pointer', color: liked ? '#F59E0B' : (t.isDark ? '#CBD5E1' : '#334155'), display: 'flex', alignItems: 'center', gap: 6, padding: 0 }}>
            <ClapIcon size={26} width={24} height={26} color="currentColor" filled={liked} />{fmtCount(clapCount)}
          </button>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}><CommentIcon size={20} />{fmtCount(article.comments_count || article.comment_count || 0)}</span>
          <button onClick={(e) => { e.stopPropagation(); const path = articlePath(article); if (!path) return; const url = `${window.location.origin}${path}`; if (navigator.share) navigator.share({ title: article.title, url }).catch(() => {}); else navigator.clipboard?.writeText(url); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.muted, display: 'flex', alignItems: 'center', gap: 6, padding: 0 }}>
            <ShareIcon size={20} />Share
          </button>
          <button onClick={handleSave} aria-label="Save article" style={{ background: 'none', border: 'none', cursor: 'pointer', color: saved ? t.purple : t.muted, display: 'flex', alignItems: 'center', gap: 6, padding: 0, whiteSpace: 'nowrap' }}>
            <Bookmark size={20} strokeWidth={2} fill={saved ? t.purple : 'none'} />Save
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   ARTICLE CARD SKELETON
───────────────────────────────────────────────────────────────────────────── */
function MaterialCardSkeleton({ t }) {
  const shimmer = { background: t.isDark ? 'linear-gradient(90deg,#1F2937 25%,#2D3748 50%,#1F2937 75%)' : 'linear-gradient(90deg,#E5E7EB 25%,#F3F4F6 50%,#E5E7EB 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' };
  return (<div aria-hidden="true" style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: 18, overflow: 'hidden', height: '100%', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px' }}><div style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0, ...shimmer }} /><div style={{ flex: 1 }}><div style={{ height: 14, width: '55%', borderRadius: 4, marginBottom: 6, ...shimmer }} /><div style={{ height: 11, width: '38%', borderRadius: 4, ...shimmer }} /></div></div>
    <div style={{ width: '100%', aspectRatio: '16 / 9', ...shimmer }} />
    <div style={{ padding: '14px 16px 16px' }}><div style={{ height: 16, borderRadius: 4, marginBottom: 7, ...shimmer }} /><div style={{ height: 16, width: '72%', borderRadius: 4, marginBottom: 12, ...shimmer }} /><div style={{ height: 12, width: '64%', borderRadius: 4, marginBottom: 18, ...shimmer }} /><div style={{ display: 'flex', justifyContent: 'space-between' }}>{[0,1,2,3].map(i => <div key={i} style={{ width: 42, height: 20, borderRadius: 6, ...shimmer }} />)}</div></div>
  </div>);
}
function ArticleCardSkeleton({ t }) {
  const shimmer = {
    background: t.isDark
      ? 'linear-gradient(90deg, #1F2937 25%, #2D3748 50%, #1F2937 75%)'
      : 'linear-gradient(90deg, #E5E7EB 25%, #F3F4F6 50%, #E5E7EB 75%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.5s infinite',
  };
  return (
    <div>
      {/* 16:9 thumbnail skeleton */}
      <div style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ width: '100%', height: '100%', ...shimmer }} />
      </div>
      {/* Details skeleton — avatar + text */}
      <div style={{ display: 'flex', gap: 12, marginTop: 12, alignItems: 'flex-start' }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, ...shimmer }} />
        <div style={{ flex: 1 }}>
          <div style={{ height: 14, borderRadius: 4, marginBottom: 6, ...shimmer }} />
          <div style={{ height: 14, borderRadius: 4, width: '70%', marginBottom: 8, ...shimmer }} />
          <div style={{ height: 11, borderRadius: 4, width: '45%', ...shimmer }} />
        </div>
      </div>
    </div>
  );
}



/* ─────────────────────────────────────────────────────────────────────────────
   TRENDING SECTION
───────────────────────────────────────────────────────────────────────────── */
function TrendingSection({ posts, loading, t, onPostClick }) {
  const colors = ['#7A00FF', '#16A34A', '#DC2626', '#3B82F6', '#F97316', '#0891B2'];
  return (
    <div style={{
      background: t.card, borderRadius: 12, border: `1px solid ${t.border}`,
      overflow: 'hidden', marginBottom: 14,
      boxShadow: t.isDark ? 'none' : '0 1px 4px rgba(0,0,0,0.04)',
    }}>
      <div style={{ padding: '12px 15px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${t.border}` }}>
        <span style={{ fontFamily: "'Manrope',sans-serif", fontSize: 13, fontWeight: 700, color: t.text, letterSpacing: '-0.02em' }}>Trending</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div style={{ width: 5, height: 5, borderRadius: '50%', background: t.error, animation: 'pulse 1.5s ease-in-out infinite' }} />
          <Mono size={9} color={t.error} t={t}>live</Mono>
        </div>
      </div>

      {loading ? (
        [...Array(3)].map((_, i) => (
          <div key={i} style={{ display: 'flex', gap: 12, padding: '11px 15px', borderBottom: i < 2 ? `1px solid ${t.border}` : 'none' }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: t.border, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ height: 10, borderRadius: 4, background: t.border, marginBottom: 6, width: '40%' }} />
              <div style={{ height: 12, borderRadius: 4, background: t.border, width: '85%' }} />
            </div>
          </div>
        ))
      ) : posts.length === 0 ? (
        <div style={{ padding: 20, textAlign: 'center' }}>
          <Mono size={11} color={t.muted} t={t}>No trending posts yet</Mono>
        </div>
      ) : posts.map((post, i) => {
        const color = colors[i % colors.length];
        return (
          <div key={post.id}
            onClick={() => onPostClick(post)}
            style={{ display: 'flex', gap: 12, padding: '11px 15px', borderBottom: i < posts.length - 1 ? `1px solid ${t.border}` : 'none', cursor: 'pointer', alignItems: 'flex-start' }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: color + '18', border: `1px solid ${color}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Mono size={8} color={color} t={t}>{(post.type || 'post').slice(0, 3)}</Mono>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                <Tag label={`@${post.creator_username}`} color={color} t={t} />
                <Mono size={9} color={t.muted} t={t}>{timeAgo(post.created_at)}</Mono>
              </div>
              <div style={{ fontSize: 13, fontWeight: 500, color: t.text, lineHeight: 1.55, fontFamily: "'Inter',sans-serif", letterSpacing: '-0.01em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {post.title || post.caption || 'Untitled'}
              </div>
              <Mono size={9} color={t.muted} t={t}>{fmtCount(post.view_count)} views · {fmtCount(post.clap_count)} claps</Mono>
            </div>
            <span style={{ color: t.border, fontSize: 14, marginTop: 6, fontFamily: "'JetBrains Mono','Fira Mono',monospace" }}>›</span>
          </div>
        );
      })}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   SHORTS ROW
───────────────────────────────────────────────────────────────────────────── */





/* ─────────────────────────────────────────────────────────────────────────────
   HORIZONTAL TRENDING ARTICLES CAROUSEL (Scaled with fluid units & smooth transitions)
───────────────────────────────────────────────────────────────────────────── */
function TrendingArticlesBanner({ articles = [], t, onNavigate }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const displayList = Array.isArray(articles) && articles.length > 0 ? articles.slice(0, 8) : [];

  // Auto-rotate every 5 seconds if not hovered
  useEffect(() => {
    if (displayList.length <= 1 || isHovered) return;
    const interval = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setCurrentIndex(prev => (prev + 1) % displayList.length);
        setIsFading(false);
      }, 200);
    }, 5000);
    return () => clearInterval(interval);
  }, [displayList.length, isHovered]);

  if (displayList.length === 0) return null;

  const currentArticle = displayList[currentIndex] || displayList[0];
  const m = typeMeta(currentArticle.page_type || 'default');
  const thumbnail = extractThumbnail(currentArticle);

  const handlePrev = (e) => {
    e.stopPropagation();
    setIsFading(true);
    setTimeout(() => {
      setCurrentIndex(prev => (prev - 1 + displayList.length) % displayList.length);
      setIsFading(false);
    }, 150);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setIsFading(true);
    setTimeout(() => {
      setCurrentIndex(prev => (prev + 1) % displayList.length);
      setIsFading(false);
    }, 150);
  };

  return (
    <div style={{ marginBottom: 'clamp(16px, 2.5vh, 28px)', position: 'relative', width: '100%' }}>
      {/* ── Section Header ── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'clamp(8px, 1.5vw, 16px)',
          marginBottom: 'clamp(12px, 1.8vh, 18px)',
          width: '100%',
        }}
      >
        {/* Left: Icon + Title & Subtitle */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'clamp(8px, 1.2vw, 12px)',
            minWidth: 0,
            flex: '1 1 auto',
          }}
        >
          <div
            style={{
              width: 'clamp(32px, 2.6vw, 40px)',
              height: 'clamp(32px, 2.6vw, 40px)',
              borderRadius: 'clamp(8px, 1vw, 12px)',
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 'clamp(1.1rem, 1.5vw, 1.4rem)',
              flexShrink: 0,
            }}
          >
            ⚡
          </div>
          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontFamily: "'Manrope', sans-serif",
                fontSize: 'clamp(1.05rem, 1.6vw, 1.35rem)',
                fontWeight: 800,
                color: t.text,
                letterSpacing: '-0.03em',
                lineHeight: 1.25,
                display: 'block',
              }}
            >
              Featured Articles & Stories
            </span>
            <span
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 'clamp(0.7rem, 0.85vw, 0.8rem)',
                fontWeight: 400,
                color: t.muted,
                marginTop: '2px',
                display: 'block',
                letterSpacing: '-0.01em',
              }}
            >
              Curated reads, handpicked for you
            </span>
          </div>
        </div>

        {/* Right: Trending Pill + Navigation Carousel Arrows */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'clamp(6px, 0.8vw, 10px)',
            flexShrink: 0,
            marginLeft: 'auto',
          }}
        >
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.22)',
              borderRadius: '2rem',
              padding: '0.22rem 0.65rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <span
              style={{
                width: '0.45rem',
                height: '0.45rem',
                borderRadius: '50%',
                background: '#EF4444',
                animation: 'pulse 1.5s ease-in-out infinite',
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 'clamp(0.6rem, 0.72vw, 0.68rem)',
                color: '#EF4444',
                fontWeight: 700,
                letterSpacing: '0.06em',
              }}
            >
              TRENDING
            </span>
          </div>

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous article"
            style={{
              background: t.card,
              border: `1px solid ${t.border}`,
              color: t.text,
              borderRadius: '50%',
              width: 'clamp(30px, 2.4vw, 36px)',
              height: 'clamp(30px, 2.4vw, 36px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = t.purple;
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = t.border;
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <ChevronLeft size={16} />
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next article"
            style={{
              background: t.card,
              border: `1px solid ${t.border}`,
              color: t.text,
              borderRadius: '50%',
              width: 'clamp(30px, 2.4vw, 36px)',
              height: 'clamp(30px, 2.4vw, 36px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = t.purple;
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = t.border;
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* ── Main Banner Card ── */}
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={() => onNavigate(currentArticle)}
        style={{
          position: 'relative',
          width: '100%',
          height: 'clamp(340px, 46vh, 440px)',
          borderRadius: 'clamp(14px, 1.8vw, 22px)',
          overflow: 'hidden',
          cursor: 'pointer',
          border: t.isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)',
          boxShadow: isHovered
            ? '0 16px 48px rgba(0, 0, 0, 0.55), 0 0 30px rgba(79, 70, 229, 0.18)'
            : t.isDark ? '0 10px 36px rgba(0, 0, 0, 0.45)' : '0 6px 28px rgba(0, 0, 0, 0.1)',
          background: '#0c101a',
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
        }}
      >
        {/* Background Image */}
        {thumbnail ? (
          <img
            src={thumbnail}
            alt=""
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: isFading ? 0.2 : 0.45,
              transition: 'opacity 0.3s ease, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
              transform: isHovered ? 'scale(1.05)' : 'scale(1)',
            }}
          />
        ) : (
          <div style={{
            position: 'absolute',
            inset: 0,
            background: coverGrad(currentArticle.page_type),
            opacity: isFading ? 0.2 : 0.6,
            transition: 'opacity 0.3s ease',
          }} />
        )}

        {/* Gradient Overlays */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(12, 16, 26, 0.45) 0%, rgba(12, 16, 26, 0.75) 45%, rgba(12, 16, 26, 0.96) 100%)',
          zIndex: 1,
        }} />
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.22) 0%, transparent 60%)',
          zIndex: 1,
        }} />

        {/* Content Container */}
        <div style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          padding: 'clamp(18px, 2.5vw, 26px) clamp(18px, 2.5vw, 26px) clamp(44px, 5.5vh, 56px)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          opacity: isFading ? 0.15 : 1,
          transition: 'opacity 0.25s ease, transform 0.25s ease',
          transform: isFading ? 'translateY(6px)' : 'translateY(0)',
        }}>

          {/* Top Row: Type Badge + Counter */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{
              background: 'rgba(0,0,0,0.5)',
              border: `1px solid ${(m.color || '#4F46E5')}55`,
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              borderRadius: '0.6rem',
              padding: '0.3rem 0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}>
              <span style={{ width: '0.5rem', height: '0.5rem', borderRadius: '50%', background: m.color || '#4F46E5' }} />
              <span style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 'clamp(0.62rem, 0.78vw, 0.72rem)',
                fontWeight: 700,
                color: '#FFFFFF',
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
              }}>
                {m.mono || 'article'}
              </span>
            </div>

            <div style={{
              background: 'rgba(255, 255, 255, 0.12)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              borderRadius: '1.2rem',
              padding: '0.3rem 0.75rem',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 'clamp(0.65rem, 0.8vw, 0.75rem)',
              color: 'rgba(255,255,255,0.9)',
              fontWeight: 600,
            }}>
              {currentIndex + 1} / {displayList.length}
            </div>
          </div>

          {/* Middle: Title + Author */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: 'clamp(6px, 1vh, 12px)' }}>
            <h2 style={{
              fontSize: 'clamp(1.15rem, 2.2vw, 1.65rem)',
              fontWeight: 800,
              color: '#FFFFFF',
              lineHeight: 1.22,
              fontFamily: "'Space Grotesk', 'Manrope', sans-serif",
              letterSpacing: '-0.025em',
              marginBottom: 'clamp(8px, 1.2vh, 12px)',
              textShadow: '0 2px 10px rgba(0,0,0,0.85), 0 0 20px rgba(0,0,0,0.6)',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              maxWidth: '92%',
            }}>
              {currentArticle.title}
            </h2>

            {/* Author Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: 'clamp(8px, 1.2vh, 14px)' }}>
              <Avatar src={currentArticle.creator_avatar_url} initials={currentArticle.creator_username} size={32} bg={m.color} />
              <span style={{
                fontSize: 'clamp(0.78rem, 0.95vw, 0.9rem)',
                fontWeight: 600,
                color: '#FFFFFF',
                fontFamily: "'Inter', sans-serif",
                textShadow: '0 1px 4px rgba(0,0,0,0.8)',
              }}>
                @{currentArticle.creator_username}
              </span>
              <span style={{
                fontSize: 'clamp(0.68rem, 0.82vw, 0.78rem)',
                color: 'rgba(255,255,255,0.7)',
                fontFamily: "'JetBrains Mono', monospace",
                textShadow: '0 1px 4px rgba(0,0,0,0.8)',
              }}>
                • {timeAgo(currentArticle.published_at)}
              </span>
            </div>
          </div>

          {/* Bottom Stats Bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            flexWrap: 'wrap',
          }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              background: 'rgba(0, 0, 0, 0.45)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '0.75rem',
              padding: '0.35rem 0.65rem',
              gap: 0,
            }}>
              {/* Views */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                paddingRight: 'clamp(8px, 1vw, 14px)',
                borderRight: '1px solid rgba(255,255,255,0.15)',
              }}>
                <span style={{ fontSize: 'clamp(0.72rem, 0.85vw, 0.82rem)', opacity: 0.75 }}>👁</span>
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 'clamp(0.75rem, 0.9vw, 0.85rem)',
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}>{fmtCount(currentArticle.view_count || 0)}</span>
                <span style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 'clamp(0.65rem, 0.78vw, 0.75rem)',
                  color: 'rgba(255,255,255,0.7)',
                  fontWeight: 500,
                }}>Views</span>
              </div>

              {/* Min read */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0 clamp(8px, 1vw, 14px)',
                borderRight: '1px solid rgba(255,255,255,0.15)',
              }}>
                <span style={{ fontSize: 'clamp(0.72rem, 0.85vw, 0.82rem)', opacity: 0.75 }}>📖</span>
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 'clamp(0.75rem, 0.9vw, 0.85rem)',
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}>{currentArticle.read_time || Math.max(1, Math.ceil((currentArticle.word_count || 800) / 250))}</span>
                <span style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 'clamp(0.65rem, 0.78vw, 0.75rem)',
                  color: 'rgba(255,255,255,0.7)',
                  fontWeight: 500,
                }}>Min read</span>
              </div>

              {/* Category */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                paddingLeft: 'clamp(8px, 1vw, 14px)',
              }}>
                <span style={{ fontSize: 'clamp(0.72rem, 0.85vw, 0.82rem)', opacity: 0.75 }}>💡</span>
                <span style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 'clamp(0.65rem, 0.78vw, 0.75rem)',
                  color: 'rgba(255,255,255,0.85)',
                  fontWeight: 500,
                }}>{m.label || 'Tips & Tricks'}</span>
              </div>
            </div>

            {/* Read Post CTA */}
            <span
              style={{
                background: 'linear-gradient(135deg, #7C3AED, #6366F1)',
                color: '#FFFFFF',
                padding: 'clamp(0.45rem, 0.7vw, 0.58rem) clamp(1rem, 1.4vw, 1.3rem)',
                borderRadius: '0.65rem',
                fontSize: 'clamp(0.78rem, 0.95vw, 0.88rem)',
                fontWeight: 700,
                fontFamily: "'Inter', sans-serif",
                boxShadow: '0 4px 16px rgba(99, 102, 241, 0.45)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.2s ease',
                letterSpacing: '-0.01em',
              }}
            >
              Read Post <span style={{ fontSize: 'clamp(0.85rem, 1vw, 0.95rem)' }}>→</span>
            </span>
          </div>
        </div>

        {/* Carousel Dots */}
        <div style={{
          position: 'absolute',
          bottom: 'clamp(12px, 1.6vh, 18px)',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 'clamp(5px, 0.6vw, 7px)',
        }}>
          {displayList.map((_, idx) => (
            <button
              key={idx}
              onClick={(e) => {
                e.stopPropagation();
                setIsFading(true);
                setTimeout(() => {
                  setCurrentIndex(idx);
                  setIsFading(false);
                }, 150);
              }}
              style={{
                width: idx === currentIndex ? 'clamp(18px, 2vw, 24px)' : 'clamp(7px, 0.8vw, 9px)',
                height: 'clamp(7px, 0.8vw, 9px)',
                borderRadius: '1rem',
                background: idx === currentIndex
                  ? 'linear-gradient(135deg, #6366F1, #7C3AED)'
                  : 'rgba(255,255,255,0.35)',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: idx === currentIndex ? '0 0 8px rgba(99,102,241,0.5)' : 'none',
              }}
            />
          ))}
        </div>

        {/* Bottom gradient accent bar */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'linear-gradient(90deg, #6366F1, #7C3AED, #8B5CF6)',
          zIndex: 3,
          opacity: 0.8,
        }} />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   RESOURCE GRID
───────────────────────────────────────────────────────────────────────────── */
function ResourceGrid({ articles, t, onNavigate }) {
  const resources = articles
    .filter(a => ['resource-article', 'toolkit', 'document-article'].includes(a.page_type))
    .slice(0, 4);

  const staticItems = [
    { icon: <Palette size={20} color={t.purple} />, label: 'Free UI Kits',     mono: 'design', sub: '240+ components' },
    { icon: <Cloud size={20} color={t.purple} />, label: 'Hosting Tools',    mono: 'infra',  sub: 'Free tier guide'  },
    { icon: <Plug size={20} color={t.purple} />, label: 'API Directory',    mono: 'api',    sub: 'Public dev APIs'  },
    { icon: <FileText size={20} color={t.purple} />, label: 'Resume Templates', mono: 'career', sub: 'ATS-friendly'    },
  ];

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: t.text, marginBottom: 10, fontFamily: "'Manrope',sans-serif", letterSpacing: '-0.02em' }}>Curated Resources</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {(resources.length > 0 ? resources : staticItems).map((item, i) => {
          const isReal = !!item.id;
          return (
            <div key={isReal ? item.id : i}
              onClick={() => isReal && onNavigate(item)}
              style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: 10, padding: '12px 13px', cursor: isReal ? 'pointer' : 'default', boxShadow: t.isDark ? 'none' : '0 1px 4px rgba(0,0,0,0.03)' }}>
              {isReal ? (
                <>
                  <div style={{ fontSize: 20, marginBottom: 7, lineHeight: 1 }}>{typeMeta(item.page_type).icon}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: t.text, marginBottom: 3, fontFamily: "'Manrope',sans-serif", letterSpacing: '-0.02em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.title}</div>
                  <Mono size={9} color={t.muted} t={t}>@{item.creator_username}</Mono>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 20, marginBottom: 7, lineHeight: 1 }}>{item.icon}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: t.text, marginBottom: 3, fontFamily: "'Manrope',sans-serif", letterSpacing: '-0.02em' }}>{item.label}</div>
                  <Mono size={9} color={t.muted} t={t}>{item.sub}</Mono>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   BUILD CTA
───────────────────────────────────────────────────────────────────────────── */
function BuildCTA({ t }) {
  return (
    <div style={{ borderRadius: 12, padding: 20, marginBottom: 14, background: `linear-gradient(145deg,${t.purple},${t.purpleHov})`, boxShadow: `0 8px 32px ${t.purple}44`, textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: `radial-gradient(ellipse at 30% 30%, rgba(255,255,255,0.1) 0%, transparent 50%)` }} />
      <div style={{ position: 'relative' }}>
        <Mono size={10} color="rgba(200,160,255,0.8)" t={t}>// build-something-today</Mono>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#fff', fontFamily: "'Manrope',sans-serif", lineHeight: 1.25, marginTop: 8, marginBottom: 6, letterSpacing: '-0.025em' }}>
          50+ project starters.<br />Ship in minutes.
        </div>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)', marginBottom: 16, fontFamily: "'Inter',sans-serif", lineHeight: 1.7, fontWeight: 400 }}>
          Boilerplates, starter kits, and blueprints built by the community.
        </div>
        <button style={{ background: '#fff', color: t.purple, border: 'none', borderRadius: 8, padding: '10px 24px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: "'Inter',sans-serif", letterSpacing: '-0.02em', boxShadow: '0 2px 12px rgba(0,0,0,0.15)' }}>
          Explore build kits →
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   EMPTY STATE
───────────────────────────────────────────────────────────────────────────── */
function EmptyState({ query, t }) {
  return (
    <div style={{ borderRadius: 14, border: `1px dashed ${t.border}`, padding: 40, textAlign: 'center', color: t.muted }}>
      <div style={{ marginBottom: 10, display: 'flex', justifyContent: 'center' }}><SearchX size={32} color={t.muted} /></div>
      <div style={{ fontFamily: "'Manrope',sans-serif", fontSize: 14, fontWeight: 600, color: t.text, marginBottom: 6 }}>
        {query ? `No results for "${query}"` : 'No articles published yet'}
      </div>
      <Mono size={11} color={t.muted} t={t}>
        {query ? 'Try a different search or category' : 'Check back soon — creators are publishing'}
      </Mono>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   STICKY SEARCH BAR
───────────────────────────────────────────────────────────────────────────── */
function SearchBar({ value, onChange, t }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 90,
      background: t.isDark ? `${t.navBg}f0` : `${t.navBg}f8`,
      backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)',
      borderBottom: `1px solid ${t.border}`, padding: '10px 18px',
    }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <div style={{
          flex: 1, display: 'flex', alignItems: 'center', gap: 8,
          background: focused ? t.card : t.inputBg,
          borderRadius: 9, padding: '8px 12px',
          border: `1.5px solid ${focused ? t.purple : t.border}`,
          boxShadow: focused ? `0 0 0 3px ${t.purple}1a` : 'none',
          transition: 'all 0.15s',
        }}>
          <Search size={14} color={t.muted} />
          <input
            value={value} onChange={e => onChange(e.target.value)}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            placeholder="Search articles, courses, projects..."
            style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontSize: 13, color: t.text, fontFamily: "'Inter',sans-serif", fontWeight: 400 }}
          />
          {value && (
            <button onClick={() => onChange('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.muted, padding: 0, display: 'flex', alignItems: 'center' }}>
              <X size={13} color={t.muted} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   CHIP BAR — YouTube ytd-feed-filter-chip-bar-renderer style
───────────────────────────────────────────────────────────────────────────── */
const CHIP_LABEL = { 'Notes': 'Material' };
const CHIP_ICON = { 'Deep Bites': 'deep', 'Quick Bites': 'quick', 'Notes': 'material', 'Articles': 'articles' };
function ChipBar({ active, setActive, t }) {
  return (
    <div role="tablist" aria-label="Explore content types" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '6px 4px 12px', scrollPaddingInline: 16, boxSizing: 'border-box', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch', overscrollBehaviorX: 'contain' }}>
      {CHIPS.map(chip => {
        const isActive = active === chip;
        return (
          <button key={chip} role="tab" aria-selected={isActive} onClick={() => setActive(chip)}
            style={{
              flexShrink: 0, whiteSpace: 'nowrap', cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44,
              fontFamily: "'Manrope',sans-serif", fontSize: 15.5, fontWeight: isActive ? 800 : 600,
              padding: '9px 20px', borderRadius: 999,
              color: t.text,
              border: '1.5px solid transparent',
              background: isActive
                ? `linear-gradient(${t.isDark ? '#0B0F14' : '#ffffff'}, ${t.isDark ? '#0B0F14' : '#ffffff'}) padding-box, linear-gradient(90deg,#FF3DA6,#8B3DFF,#22C3EE) border-box`
                : 'transparent',
              transition: 'background-color 0.15s ease, color 0.15s ease',
            }}>
            <OfficialTypeIcon type={CHIP_ICON[chip]} size={28} />
            {CHIP_LABEL[chip] || chip}
          </button>
        );
      })}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   LOAD MORE TRIGGER (Intersection Observer)
───────────────────────────────────────────────────────────────────────────── */
function LoadMoreTrigger({ onVisible, loading }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !loading) onVisible();
    }, { threshold: 0.1 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [onVisible, loading]);
  return <div ref={ref} style={{ height: 40 }} />;
}

/* ─────────────────────────────────────────────────────────────────────────────
   MAIN EXPLORE PAGE
───────────────────────────────────────────────────────────────────────────── */
export default function Explore() {
  const navigate  = useNavigate();
  const { user, loading: authLoading, authStatus } = useAuth(); // null for guests — page still works
  const t         = useT();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // YouTube-style responsive grid: columns + API page limit follow screen width
  const [winW, setWinW] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1024));
  useEffect(() => {
    const h = () => setWinW(window.innerWidth);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);
  const contentW = contentWidthFor(winW);
  const wideCols = columnsFor(contentW, 'wide');       // Deep Bites / Material / Articles
  const wideLimit = pageLimitFor(contentW, 'wide');    // cols x 4 rows per API call
  const shortLimit = pageLimitFor(contentW, 'short');  // Quick Bites cols x 3 rows

  // ── Auth prompt modal state ──
  // reason: null | 'like' | 'save' | 'comment' | 'try'
  const [authPrompt, setAuthPrompt] = useState(null);

  // ── Search & filter state ──
  const [query,      setQuery]     = useState('');
  const [activeChip, setActiveChip] = useState(() => exploreTabFromSearch(typeof window !== 'undefined' ? window.location.search : '') || 'Deep Bites');
  const debouncedQuery = useDebounce(query, 350);

  // ── URL Query Sync ──
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const urlQuery = searchParams.get('q') || '';
  const tryFocusGram = searchParams.get('try') === 'focusgram';
  const tryPopupShownRef = useRef(false);

  // Landing "Try FocusGram" goes straight to this original Explore page.
  // Guests get the default login popup once auth has settled; signed-in
  // users land on Explore with no popup. Closing it does not reopen it.
  useEffect(() => {
    if (!tryFocusGram || tryPopupShownRef.current || authLoading || user) return;
    if (authStatus !== 'unauthenticated') return;
    tryPopupShownRef.current = true;
    setAuthPrompt('try');
  }, [tryFocusGram, authLoading, authStatus, user]);

  const urlTab = exploreTabFromSearch(location.search);
  useEffect(() => {
    if (urlTab && urlTab !== activeChip) setActiveChip(urlTab);
  }, [urlTab]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (urlQuery !== query) {
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  useEffect(() => {
    const currentParams = new URLSearchParams(location.search);
    if (debouncedQuery.length >= 2) {
      if (currentParams.get('q') !== debouncedQuery) {
        currentParams.set('q', debouncedQuery);
        navigate(`${location.pathname}?${currentParams.toString()}`, { replace: true });
      }
    } else if (currentParams.has('q')) {
      currentParams.delete('q');
      const qs = currentParams.toString();
      navigate(qs ? `${location.pathname}?${qs}` : location.pathname, { replace: true });
    }
  }, [debouncedQuery, location.pathname, navigate]);

  // ── Elasticsearch Search State ──
  const [searchResults, setSearchResults] = useState({ topProfileCard: null, sections: [] });
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [searchTab, setSearchTab] = useState('All');
  const [searchSectionItems, setSearchSectionItems] = useState([]);
  const [searchSectionOffset, setSearchSectionOffset] = useState(0);
  const [searchSectionHasMore, setSearchSectionHasMore] = useState(false);
  const [searchSectionLoading, setSearchSectionLoading] = useState(false);
  const searchReqIdRef = useRef(0);

  const fetchSearchSection = useCallback(async (tabName, offsetVal = 0) => {
    if (offsetVal === 0) {
      setSearchSectionLoading(true);
      setSearchSectionItems([]);
    }
    try {
      const type = tabName.toLowerCase();
      let items = [];
      let hasMoreVal = false;

      try {
        const secRes = await getGraphQLSearchSection({
          query: debouncedQuery,
          type,
          offset: offsetVal,
          limit: wideLimit,
        });
        items = secRes?.items || [];
        hasMoreVal = secRes?.hasMore || false;
      } catch (gqlErr) {
        console.warn('[Search Section GraphQL] Falling back to REST:', gqlErr?.message);
        const res = await api.get('/search/section', {
          params: { q: debouncedQuery, type, offset: offsetVal, limit: wideLimit },
        });
        items = res.data.items || [];
        hasMoreVal = res.data.hasMore || false;
      }
      
      if (offsetVal === 0) {
        setSearchSectionItems(items);
      } else {
        setSearchSectionItems(prev => [...prev, ...items]);
      }
      setSearchSectionOffset(offsetVal);
      setSearchSectionHasMore(hasMoreVal);
    } catch (err) {
      console.error('[Search Section Fetch] failed:', err);
    } finally {
      setSearchSectionLoading(false);
    }
  }, [debouncedQuery, wideLimit]);

  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      const reqId = ++searchReqIdRef.current;
      const fetchAll = async () => {
        setLoadingSearch(true);
        try {
          let data;
          try {
            data = await getGraphQLSearch({ query: debouncedQuery, limit: 12 });
          } catch (gqlErr) {
            console.warn('[Explore Search GraphQL] Falling back to REST:', gqlErr?.message);
            const res = await api.get('/search', { params: { q: debouncedQuery, limit: 12 } });
            data = res.data;
          }
          if (searchReqIdRef.current === reqId) {
            setSearchResults(data || { topProfileCard: null, sections: [] });
          }
        } catch (err) {
          if (searchReqIdRef.current === reqId) {
            console.error('[Search Fetch All] failed:', err);
          }
        } finally {
          if (searchReqIdRef.current === reqId) {
            setLoadingSearch(false);
          }
        }
      };
      fetchAll();

      if (searchTab !== 'All') {
        fetchSearchSection(searchTab, 0);
      }
    } else {
      searchReqIdRef.current++;
      setSearchResults({ topProfileCard: null, sections: [] });
    }
  }, [debouncedQuery, searchTab, fetchSearchSection]);

  // ── Articles state ──
  const [articles,    setArticles]    = useState([]);
  const [notesTab,    setNotesTab]    = useState([]);
  const [notesLoading,setNotesLoading]= useState(true);
  const [notesLoaded, setNotesLoaded] = useState(false);
  const [loadingA,    setLoadingA]    = useState(true);
  const [page,        setPage]        = useState(1);
  const [hasMore,     setHasMore]     = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // ── Trending posts ──
  const [trending,    setTrending]    = useState([]);
  const [loadingT,    setLoadingT]    = useState(true);

  // ── Top developers cache ──
  const [topDevs,     setTopDevs]     = useState([]);

  // Navigate helpers
  const goArticle = (a) => { const path = articlePath(a); if (path) navigate(path); };
  const goPost    = (p) => navigate(`/posts/${p.id}`);

  // Called by cards when a guest tries to interact
  const handleAuthRequired = useCallback((reason) => {
    setAuthPrompt(reason);
  }, []);

  /* ── Fetch articles (Optimized single-query GraphQL + graceful REST fallback) ── */
  const notesLimitRef = useRef(0);
  useEffect(() => {
    if (activeChip !== 'Notes' || notesLimitRef.current >= wideLimit) return;
    notesLimitRef.current = wideLimit;
    let cancelled = false;
    setNotesLoading(true);
    api.get('/notes/recent', { params: { limit: wideLimit } })
      .then(res => { if (!cancelled) setNotesTab(res.data?.notes || res.data?.items || res.data?.data || []); })
      .catch(() => { if (!cancelled) setNotesTab([]); })
      .finally(() => { if (!cancelled) { setNotesLoading(false); setNotesLoaded(true); } });
    return () => { cancelled = true; };
  }, [activeChip, wideLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchArticles = useCallback(async (pageNum = 1, reset = false) => {
    if (pageNum === 1) setLoadingA(true);
    else setLoadingMore(true);

    try {
      let merged = [];
      let creators = topDevs;

      // 1. Fetch creators if not in cache (Single GraphQL Query)
      if (creators.length === 0) {
        try {
          creators = await getGraphQLSearchCreators({ limit: 12 });
          setTopDevs(creators);
        } catch (e) {
          try {
            const uRes = await api.get('/users/search', { params: { limit: 12 } });
            creators = uRes.data.users || [];
            setTopDevs(creators);
          } catch (restErr) {
            creators = [];
          }
        }
      }

      // 2. Fetch published articles in ONE operation (Eliminates 12+ separate HTTP requests)
      try {
        const secRes = await getGraphQLSearchSection({
          query: debouncedQuery || '',
          type: 'articles',
          limit: Math.max(50, wideLimit * 3),
          offset: 0,
        });
        const rawArticles = secRes?.items || [];
        if (rawArticles.length > 0 && rawArticles.some(a => !articleExcerpt(a))) {
          const usernames = [...new Set(rawArticles.map(a => a.creator_username || a.creatorUsername).filter(Boolean))].slice(0, 12);
          const byId = new Map();
          await Promise.allSettled(usernames.map(async (username) => {
            const r = await api.get(`/articles/by/${username}`);
            (r.data.articles || []).forEach(a => byId.set(a.id, a));
          }));
          for (let i = 0; i < rawArticles.length; i++) {
            const full = byId.get(rawArticles[i].id);
            if (full) rawArticles[i] = { ...rawArticles[i], meta: full.meta || rawArticles[i].meta, description: articleExcerpt(full) || rawArticles[i].description, excerpt: articleExcerpt(full), tags: articleTags(full).length ? articleTags(full) : rawArticles[i].tags, og_image_url: rawArticles[i].og_image_url || full.og_image_url || full.meta?.ogImage, read_time_mins: rawArticles[i].read_time_mins || full.read_time_mins, slug: rawArticles[i].slug || full.slug };
          }
        }
        if (rawArticles.length > 0) {
          merged = rawArticles.map(a => {
            const creator = creators.find(u => u.username === (a.creator_username || a.creatorUsername));
            return {
              ...a,
              creator_avatar_url: a.creator_avatar_url || a.creator_avatar || creator?.avatar_url || creator?.avatar,
              creator_display_name: a.creator_display_name || a.creator_name || creator?.display_name || creator?.name || a.creator_username,
              creator_verified: a.creator_verified !== undefined ? a.creator_verified : (creator?.verified || a.creator_username === 'cpaadmin'),
            };
          });
        }
      } catch (gqlSecErr) {
        console.warn('[Explore Articles GraphQL] Falling back to REST waterfall:', gqlSecErr?.message);
        if (creators.length > 0) {
          const perCreator = await Promise.allSettled(
            creators.slice(0, 12).map(u => api.get(`/articles/by/${u.username}`))
          );
          perCreator.forEach(r => {
            if (r.status === 'fulfilled') {
              const list = r.value.data.articles || [];
              const enriched = list.map(a => {
                const creator = creators.find(u => u.username === a.creator_username);
                return {
                  ...a,
                  creator_avatar_url: a.creator_avatar_url || a.creator_avatar || creator?.avatar_url || creator?.avatar,
                  creator_display_name: a.creator_display_name || a.creator_name || creator?.display_name || creator?.name || a.creator_username,
                  creator_verified: a.creator_verified !== undefined ? a.creator_verified : (creator?.verified || a.creator_username === 'cpaadmin'),
                };
              });
              merged = merged.concat(enriched);
            }
          });
        }
      }

      // Fallback to creator-by-creator REST if GraphQL returned empty
      if (merged.length === 0 && creators.length > 0) {
        const perCreator = await Promise.allSettled(
          creators.slice(0, 12).map(u => api.get(`/articles/by/${u.username}`))
        );
        perCreator.forEach(r => {
          if (r.status === 'fulfilled') {
            const list = r.value.data.articles || [];
            const enriched = list.map(a => {
              const creator = creators.find(u => u.username === a.creator_username);
              return {
                ...a,
                creator_avatar_url: a.creator_avatar_url || a.creator_avatar || creator?.avatar_url || creator?.avatar,
                creator_display_name: a.creator_display_name || creator?.display_name || creator?.name || a.creator_username,
                creator_verified: a.creator_verified !== undefined ? a.creator_verified : (creator?.verified || a.creator_username === 'cpaadmin'),
              };
            });
            merged = merged.concat(enriched);
          }
        });
      }

      // Deduplicate
      const seen = new Set();
      merged = merged.filter(a => {
        const key = a.id || a.slug;
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      // Filter by chip
      const chipFilter = CHIP_MAP[activeChip];
      if (chipFilter === 'trending') {
        merged = merged.sort((a, b) => ((b.clap_count || 0) + (b.view_count || 0) * 0.2) - ((a.clap_count || 0) + (a.view_count || 0) * 0.2));
      } else if (chipFilter) {
        merged = merged.filter(a =>
          a.page_type === chipFilter ||
          articleTags(a).some(tag => tag.toLowerCase().includes(chipFilter.replace('-', ' ')))
        );
      }

      // Filter by search
      if (debouncedQuery.length >= 2) {
        const q = debouncedQuery.toLowerCase();
        merged = merged.filter(a =>
          a.title?.toLowerCase().includes(q) ||
          a.creator_username?.toLowerCase().includes(q) ||
          articleTags(a).some(tg => tg.toLowerCase().includes(q)) ||
          articleExcerpt(a).toLowerCase().includes(q)
        );
      }

      // Sort: preserve backend personalized recommendation ranking for explore queries.
      // Only sort chronologically if items came from unranked fallback or explicit query search.
      const hasRankedItems = merged.some(a => a._ranking);
      const isExploreQuery = !debouncedQuery;
      if (chipFilter !== 'trending' && !hasRankedItems && !isExploreQuery) {
        merged = merged.sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at));
      }

      // Paginate
      const PAGE_SIZE = wideLimit;
      const startIdx = (pageNum - 1) * PAGE_SIZE;
      const slice = merged.slice(startIdx, startIdx + PAGE_SIZE);
      setHasMore(startIdx + PAGE_SIZE < merged.length);

      if (reset || pageNum === 1) setArticles(slice);
      else setArticles(prev => [...prev, ...slice]);

      // Set trending list if not yet loaded
      if (merged.length > 0) {
        const topTrending = [...merged]
          .sort((a, b) => ((b.clap_count || 0) + (b.view_count || 0) * 0.2) - ((a.clap_count || 0) + (a.view_count || 0) * 0.2))
          .slice(0, 6);
        setTrending(topTrending);
        setLoadingT(false);
      } else {
        setLoadingT(false);
      }

    } catch (err) {
      console.error('[Explore] fetchArticles:', err);
    } finally {
      setLoadingA(false);
      setLoadingMore(false);
    }
  }, [activeChip, debouncedQuery, topDevs, wideLimit]);

  useEffect(() => {
    setPage(1);
    setHasMore(true);
    fetchArticles(1, true);
  }, [activeChip, debouncedQuery, wideLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    const next = page + 1;
    setPage(next);
    fetchArticles(next);
  }, [loadingMore, hasMore, page, fetchArticles]);



  /* ─────────────────────────────────────────────────────────────────────────
     BREAKPOINT — JS hook for responsive layout
  ───────────────────────────────────────────────────────────────────────── */
  const isDesktop = winW >= 1024;
  const isWide    = winW >= 1400; // extra breakpoint for very wide screens

  const handleLoadMoreSearch = () => {
    if (searchSectionLoading || !searchSectionHasMore) return;
    fetchSearchSection(searchTab, searchSectionOffset + wideLimit);
  };

  const ExploreNoteCard = ({ note, t }) => {
    const cover = honestCover(note.thumbnail_url || note.cover_url || note.cover_image_url || note.image_url);
    const badgeLabel = note.type === 'question_paper' ? 'PYQ' : 'Material';
    const author = note.uploader_name || note.creator_name || note.author_name || 'FocusGram';
    const username = note.uploader_username || note.creator_username || note.author_username;
    const avatar = note.uploader_avatar_url || note.creator_avatar_url || note.author_avatar_url;
    const share = (e) => { e.stopPropagation(); const url = `${window.location.origin}/notes/resource/${note.slug || note.id}`; if (navigator.share) navigator.share({ title: note.title, url }).catch(() => {}); else navigator.clipboard?.writeText(url); };
    return (
      <article onClick={() => navigate(`/notes/resource/${note.slug || note.id}`)}
        style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: 18, overflow: 'hidden', cursor: 'pointer', minWidth: 0, height: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', minWidth: 0 }}>
          {avatar
            ? <img src={avatar} alt="" loading="lazy" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
            : <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: '50%', background: '#0891B2', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>{author.slice(0, 1).toUpperCase()}</span>}
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: t.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{author}</span>
            {username && <span style={{ display: 'block', fontSize: 12.5, color: t.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>@{username}</span>}
          </span>
          <OfficialTypeIcon type="material" size={26} />
        </div>
        <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden', background: coverGradient(note.id || note.slug || note.title), flexShrink: 0 }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#fff', padding: 16, textAlign: 'center' }}><OfficialTypeIcon type="material" size={44} /><span style={{ fontWeight: 700, fontSize: 14, letterSpacing: '0.04em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{subjectOf(note) || fileMeta(note)[0] || badgeLabel}</span>{fileMeta(note).length > 1 && <span style={{ fontSize: 11.5, opacity: 0.9 }}>{fileMeta(note).slice(1).join(' • ')}</span>}</div>
          {cover && <img src={cover} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
          <span style={{ position: 'absolute', top: 8, left: 8, fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', color: '#fff', background: 'rgba(0,0,0,0.62)', padding: '4px 9px', borderRadius: 999 }}>{badgeLabel}</span>
        </div>
        <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
          <h4 style={{ fontSize: 16, fontWeight: 600, letterSpacing: '0.005em', wordSpacing: '0.08em', fontFamily: "'Manrope','Inter',sans-serif", margin: '0 0 6px', color: t.text, lineHeight: 1.3, minHeight: '2.6em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', wordBreak: 'break-word' }}>{note.title}</h4>
          <div title={[note.view_count !== undefined ? plural(note.view_count, 'view', 'views') : '', note.download_count !== undefined ? plural(note.download_count, 'download', 'downloads') : '', ...fileMeta(note), note.created_at ? timeAgo(note.created_at) : ''].filter(Boolean).join(' • ')} style={{ fontSize: 12.5, color: t.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {[note.view_count !== undefined ? plural(note.view_count, 'view', 'views') : '', note.download_count !== undefined ? plural(note.download_count, 'download', 'downloads') : '', ...fileMeta(note), note.created_at ? timeAgo(note.created_at) : ''].filter(Boolean).join(' • ')}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto', paddingTop: 12, color: t.sub, fontSize: 13, flexWrap: 'nowrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', color: t.isDark ? '#CBD5E1' : '#334155', opacity: 1 }}><ClapIcon size={26} width={24} height={26} color="currentColor" />{fmtCount(note.clap_count || note.upvote_count || 0)}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}><CommentIcon size={20} />{fmtCount(note.comments_count || 0)}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}><Bookmark size={20} strokeWidth={2} />Save</span>
            <button onClick={share} aria-label="Share material" style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.muted, display: 'inline-flex', alignItems: 'center', gap: 5, padding: 0, whiteSpace: 'nowrap', fontSize: 13 }}><ShareIcon size={20} />Share</button>
          </div>
        </div>
      </article>
    );
  };

  const SearchTabBar = ({ activeTab, setActiveTab, t }) => {
    const tabs = ['All', 'Videos', 'Shorts', 'Notes', 'People', 'Articles'];
    return (
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '8px 0', borderBottom: `1px solid ${t.border}`, marginBottom: 16, scrollbarWidth: 'none' }}>
        {tabs.map(tab => { const tabLabel = tab === 'Notes' ? 'Material' : tab;
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                background: active ? t.purple : 'transparent',
                color: active ? '#fff' : t.sub,
                border: `1.5px solid ${active ? t.purple : t.border}`,
                borderRadius: 20,
                padding: '6px 16px',
                fontSize: 12,
                fontWeight: 700,
                fontFamily: "'Geist',sans-serif",
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s',
              }}
            >
              {{ Videos: 'Deep Bites', Shorts: 'Quick Bites' }[tab] || tab}
            </button>
          );
        })}
      </div>
    );
  };

  const renderSearchContent = () => {
    if (searchTab === 'All') {
      const videos = searchResults.sections?.find(s => s.type === 'videos')?.items || [];
      const shorts = searchResults.sections?.find(s => s.type === 'shorts')?.items || [];
      const notesList = searchResults.sections?.find(s => s.type === 'notes')?.items || [];
      const articlesList = searchResults.sections?.find(s => s.type === 'articles')?.items || [];
      const peopleList = searchResults.sections?.find(s => s.type === 'people')?.items || [];

      const hasResults = searchResults.topProfileCard || searchResults.sections?.length > 0;

      if (!hasResults) {
        return <EmptyState query={debouncedQuery} t={t} />;
      }

      return (
        <div>
          {searchResults.topProfileCard && (
            <TopProfileCard profile={searchResults.topProfileCard} onAuthRequired={handleAuthRequired} />
          )}

          {(videos.length > 0 || shorts.length > 0) && (
            <VideoDiscoveryBlock videos={videos} shorts={shorts} query={debouncedQuery} loading={false} />
          )}

          {notesList.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <SectionLabel color="#0EA5E9">Material</SectionLabel>
              <div style={gridStyle(contentW, 'wide')}>
                {honestItems(notesList).map(n => (
                  <ExploreNoteCard key={n.id} note={n} t={t} />
                ))}
              </div>
            </div>
          )}

          {articlesList.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <SectionLabel color="#0891B2">Articles & Projects</SectionLabel>
              <div style={gridStyle(contentW, 'wide')}>
                {honestItems(articlesList).map(a => (
                  <ArticleCard key={a.id} article={a} t={t} onNavigate={goArticle} onAuthRequired={handleAuthRequired} horizontal={isDesktop} />
                ))}
              </div>
            </div>
          )}

          {peopleList.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <SectionLabel color="#10B981">People</SectionLabel>
              <div style={gridStyle(contentW, 'wide')}>
                {peopleList.map(p => (
                  <PeopleCard key={p.id} person={p} onAuthRequired={handleAuthRequired} />
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (searchSectionItems.length === 0 && !searchSectionLoading) {
      return <EmptyState query={debouncedQuery} t={t} />;
    }

    return (
      <div>
        {searchTab === 'Videos' && (
          <div style={{ ...gridStyle(contentW, 'wide'), marginBottom: 20 }}>
            {searchSectionItems.map(v => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        )}

        {searchTab === 'Shorts' && (
          <div style={{ ...gridStyle(contentW, 'short'), marginBottom: 20 }}>
            {searchSectionItems.map((v, i) => (
              <ShortCard
                fluid
                key={v.id}
                v={v}
                i={i}
                onClick={(item) => {
                  const idx = searchSectionItems.findIndex(s => s.id === item.id);
                  navigate(`/shorts/${item.id}`, {
                    state: {
                      shorts: searchSectionItems,
                      startIndex: idx >= 0 ? idx : 0,
                      query: debouncedQuery
                    }
                  });
                }}
              />
            ))}
          </div>
        )}

        {searchTab === 'Notes' && (
          <div style={{ ...gridStyle(contentW, 'wide'), marginBottom: 20 }}>
            {honestItems(searchSectionItems).map(n => (
              <ExploreNoteCard key={n.id} note={n} t={t} />
            ))}
          </div>
        )}

        {searchTab === 'Articles' && (
          <div style={{ ...gridStyle(contentW, 'wide'), marginBottom: 20 }}>
            {honestItems(searchSectionItems).map(a => (
              <ArticleCard key={a.id} article={a} t={t} onNavigate={goArticle} onAuthRequired={handleAuthRequired} />
            ))}
          </div>
        )}

        {searchTab === 'People' && (
          <div style={{ ...gridStyle(contentW, 'wide'), marginBottom: 20 }}>
            {searchSectionItems.map(p => (
              <PeopleCard key={p.id} person={p} onAuthRequired={handleAuthRequired} />
            ))}
          </div>
        )}

        {searchSectionHasMore && (
          <LoadMoreTrigger onVisible={handleLoadMoreSearch} loading={searchSectionLoading} />
        )}
        {searchSectionLoading && (
          <div style={{ padding: '16px 0', textAlign: 'center' }}>
            <Mono size={10} color={t.muted} t={t}>loading more…</Mono>
          </div>
        )}
      </div>
    );
  };

  /* ─── Mobile feed (single column, original behaviour) ─── */
  const renderMobileFeed = () => {
    if (loadingA) return [...Array(4)].map((_, i) => <ArticleCardSkeleton key={i} t={t} />);
    if (articles.length === 0) return <EmptyState query={debouncedQuery} t={t} />;
    const nodes = [];
    nodes.push(<TrendingArticlesBanner key="trending-banner" articles={honestItems(articles)} t={t} onNavigate={goArticle} />);
    nodes.push(<VideoShortsRow key="video-shorts" limit={8} />);
    honestItems(articles).forEach((a, i) => {
      nodes.push(<ArticleCard key={a.id} article={a} t={t} onNavigate={goArticle} onAuthRequired={handleAuthRequired} />);
      if (i === articles.length - 1) nodes.push(<BuildCTA key="cta" t={t} />);
    });
    return nodes;
  };

  /* ─── Trending page view ─── */
  const renderTrendingPage = () => {
    return (
      <div style={{
        width: '100%',
        maxWidth: 720,
        margin: '0 auto',
        padding: isDesktop ? '20px 24px 0' : '14px 18px 0',
        boxSizing: 'border-box',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'rgb(249, 115, 22)', boxShadow: '0 0 6px rgb(249, 115, 22)', flexShrink: 0 }} />
          <span style={{ fontFamily: 'Manrope, sans-serif', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgb(249, 115, 22)' }}>Trending</span>
          <div style={{ flex: 1, height: 1, background: 'rgb(249, 115, 22)', opacity: 0.18 }} />
        </div>
        
        {/* Trending Live section */}
        <TrendingSection posts={honestItems(trending)} loading={loadingT} t={t} onPostClick={goArticle} />
        
        {/* Curated Resources section */}
        <div style={{ marginTop: 24 }}>
          <ResourceGrid articles={honestItems(articles)} t={t} onNavigate={goArticle} />
        </div>
      </div>
    );
  };

  /* ─── Desktop Layout ─── */
  const renderDesktopLayout = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32, width: '100%', maxWidth: 'none', margin: '0 auto', padding: isWide ? '20px 48px 0' : '20px 24px 0', boxSizing: 'border-box' }}>
      
      {/* ── ROW 1: Deep Bites (Full Width) — Quick Bites fakt tyachya tab madhe ── */}
      <div style={{ width: '100%' }}>
        <SectionLabel color="#7A00FF">Deep Bites</SectionLabel>
        <VideoShortsRow limit={wideLimit} variant="long" />
      </div>

      {/* ── ROW 3: Articles (Full Width) ── */}
      <div style={{ width: '100%' }}>
        <SectionLabel color="#0891B2">Articles</SectionLabel>
        {loadingA
          ? (
            /* Skeleton grid — same columns as live grid */
            <div style={gridStyle(contentW, 'wide')}>
              {Array.from({ length: wideCols * 2 }).map((_, i) => <ArticleCardSkeleton key={i} t={t} />)}
            </div>
          )
          : articles.length === 0
            ? <EmptyState query={debouncedQuery} t={t} />
            : <>
                {/* Horizontal Trending Carousel Banner */}
                <TrendingArticlesBanner articles={honestItems(articles)} t={t} onNavigate={goArticle} />

                {/* Feed articles — responsive YouTube-style grid */}
                <div style={{ ...gridStyle(contentW, 'wide'), marginBottom: 24 }}>
                  {honestItems(articles).map((a) => (
                    <ArticleCard key={a.id} article={a} t={t} onNavigate={goArticle} onAuthRequired={handleAuthRequired} horizontal={false} />
                  ))}
                </div>

                <BuildCTA t={t} />
              </>
        }
        {!loadingA && hasMore && <LoadMoreTrigger onVisible={handleLoadMore} loading={loadingMore} />}
        {loadingMore && <div style={{ padding: '16px 0', textAlign: 'center' }}><Mono size={10} color={t.muted} t={t}>loading more…</Mono></div>}
        {!hasMore && articles.length > 0 && <div style={{ padding: '16px 0', textAlign: 'center' }}><Mono size={10} color={t.muted} t={t}>// end of feed</Mono></div>}
        <div style={{ height: isDesktop ? 32 : 'calc(112px + env(safe-area-inset-bottom))' }} />
      </div>
    </div>
  );

  if (!mounted) {
    return <div style={{ minHeight: '100vh', background: '#0B0F14' }} />;
  }

  return (
    <>
      <Helmet><title>Explore — FocusGram</title></Helmet>

      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(122,0,255,0.2); border-radius: 4px; }
        input::placeholder { color: #94A3B8; font-family: 'Inter',sans-serif; font-size: 13px; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes slideUp { from{transform:translateY(100%);opacity:0} to{transform:translateY(0);opacity:1} }
        .explore-right-col::-webkit-scrollbar { display: none; }
      `}</style>

      {authPrompt && (
        <LoginPromptModal reason={authPrompt} onClose={() => setAuthPrompt(null)} t={t} />
      )}

      <div style={{
        minHeight: '100vh', background: t.bg,
        display: 'flex', flexDirection: 'column',
        fontFamily: "'Inter',sans-serif",
        transition: 'background 0.3s ease',
      }}>
        {debouncedQuery.length < 2 && (
          <div style={{
            position: 'sticky',
            // 1px overlap under the fixed header (zIndex 110) so no
            // see-through seam opens between header and tab strip.
            top: 'calc(var(--fg-header-h, 94px) - 1px)',
            // Above card badges (VideoCard play/duration badges are z-10 and
            // later in DOM, so equal zIndex let them poke through the strip),
            // below sidebar rail (105) and header (110).
            zIndex: 60,
            isolation: 'isolate',
            opacity: 1,
            background: t.bg,
            backgroundColor: t.bg,
            backdropFilter: 'none', WebkitBackdropFilter: 'none',
            overflow: 'clip',
            borderBottom: `1px solid ${t.border}`,
            boxShadow: `0 -1px 0 ${t.bg}`,
            padding: isDesktop ? '8px 24px 0' : '8px 16px 0',
            boxSizing: 'border-box',
          }}>
            <ChipBar active={activeChip} setActive={chip => { setActiveChip(chip); setQuery(''); navigate(withExploreTab(location.pathname, location.search, chip), { replace: true }); }} t={t} />
          </div>
        )}

        {debouncedQuery.length >= 2 ? (
          <div style={{
            flex: 1,
            width: '100%',
            maxWidth: isDesktop ? 'none' : 1100,
            margin: '0 auto',
            padding: isDesktop ? '20px 24px 0' : '14px 18px 0',
            boxSizing: 'border-box',
          }}>
            <SearchTabBar activeTab={searchTab} setActiveTab={setSearchTab} t={t} />
            {loadingSearch ? (
              <LottieSearchLoader label="Searching articles, posts & users..." />
            ) : (
              renderSearchContent()
            )}
            <div style={{ height: isDesktop ? 32 : 'calc(112px + env(safe-area-inset-bottom))' }} />
          </div>
        ) : (
          /* ── Mobile-app Explore tabs, responsive ── */
          <div role="tabpanel" aria-label={CHIP_LABEL[activeChip] || activeChip} style={{
            flex: 1, padding: isDesktop ? '18px 24px 0' : '14px 16px 0',
            maxWidth: isDesktop ? 'none' : 560, width: '100%', margin: '0 auto',
            boxSizing: 'border-box', overflowX: 'hidden',
          }}>
            {activeChip === 'Deep Bites' && (<>
              {/* Founder correction: Deep Bites tab madhe fakt Deep Bites, Quick Bites fakt tyachya tab madhe */}
              <VideoShortsRow limit={wideLimit} variant="long" />
            </>)}
            {activeChip === 'Quick Bites' && (<><VideoShortsRow limit={shortLimit} variant="short" /></>)}
            {activeChip === 'Notes' && (<>
              {notesLoading || !notesLoaded
                ? <div style={gridStyle(contentW, 'wide')} aria-label="Loading material">{Array.from({ length: wideCols * 2 }).map((_, i) => <MaterialCardSkeleton key={i} t={t} />)}</div>
                : honestItems(notesTab).length === 0
                  ? <EmptyState query="" t={t} />
                  : <div style={gridStyle(contentW, 'wide')}>
                      {honestItems(notesTab).map(n => <ExploreNoteCard key={n.id} note={n} t={t} />)}
                    </div>}
            </>)}
            {activeChip === 'Articles' && (<>
              {loadingA
                ? <div style={gridStyle(contentW, 'wide')} aria-label="Loading articles">{Array.from({ length: wideCols * 2 }).map((_, i) => <ArticleCardSkeleton key={i} t={t} />)}</div>
                : honestItems(articles).length === 0
                  ? <EmptyState query={debouncedQuery} t={t} />
                  : <div style={gridStyle(contentW, 'wide')}>
                      {honestItems(articles).map(a => <ArticleCard key={a.id} article={a} t={t} onNavigate={goArticle} onAuthRequired={handleAuthRequired} />)}
                    </div>}
              {!loadingA && hasMore && <LoadMoreTrigger onVisible={handleLoadMore} loading={loadingMore} />}
            </>)}
            <div style={{ height: isDesktop ? 32 : 'calc(112px + env(safe-area-inset-bottom))' }} />
          </div>
        )}
      </div>

      <MobileBottomNav />
    </>
  );
}

/* ─── Section label helper ─────────────────────────────────────────────────── */
const SECTION_ICON = { 'Deep Bites': 'deep', 'Quick Bites': 'quick', 'Material': 'material', 'Articles': 'articles', 'Articles & Projects': 'articles' };
function SectionLabel({ children }) {
  const iconType = SECTION_ICON[String(children).trim()];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '4px 0 14px', minWidth: 0 }}>
      {iconType
        ? <OfficialTypeIcon type={iconType} size={36} />
        : <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 12, background: 'linear-gradient(135deg,#FF3DA6,#8B3DFF 55%,#22C3EE)', flexShrink: 0 }} />}
      <span style={{ fontFamily: "'Manrope',sans-serif", fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{children}</span>
    </div>
  );
}
