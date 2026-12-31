'use client';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  LayoutGrid, Layers, FolderGit2, GraduationCap, CircleUserRound,
  MapPin, CalendarDays, BadgeCheck, Settings, Share2, Check, Play,
  Eye, Heart, FileText, Newspaper, ShieldCheck, ChevronRight, FolderOpen,
  Star, GitFork, ExternalLink, Briefcase, Search, SlidersHorizontal,
  ArrowLeft, X, Download, Bookmark, Link2, Code2, Sparkles, Plus,
} from 'lucide-react';
import api from '../../api/axios';
import { contentPath } from '../../lib/contentLinks';
import { OfficialTypeIcon } from '../icons/OfficialIcons';
import { useAuth } from '../../context/AuthContext';
import ContentActionMenu from '../ui/ContentActionMenu';
import ContentEditSheet from './ContentEditSheet';
import { MENU_CONTENT_TYPE, deleteEndpointFor } from '../../lib/contentEdit';
import { LINK_PLATFORMS, validatePlatformLink } from '../../lib/inputLimits';
import BrandIcon, { BRAND_LABELS } from './BrandIcon';
import { linksSheetCss } from '../../lib/linksSheetLayout';
// Offloaded chunks: Snippet Highlights sit below the identity block and
// the lock/drawer only render on demand, so none of them should block
// first paint of the profile header (founder 2026-12-26).
const ProfileSnippets = lazy(() => import('./ProfileSnippets'));
const PrivateProfileLock = lazy(() => import('./PrivateProfileLock'));
const SettingsDrawer = lazy(() => import('./SettingsDrawer'));

// Unified responsive profile — mirrors the mobile app profile structure
// (cover, avatar + stats cards, identity, link/skill chips, Snippet
// Highlights, icon tabs) and widens gracefully on desktop.
// One component for all widths; replaces the Desktop/Mobile split.

const GRADIENT = 'linear-gradient(90deg,#22C3EE,#3B5BFF,#8B3DFF,#FF3DA6)';
const VERIFIED_TYPES = ['professional', 'creator', 'admin', 'mentor'];

const TABS = [
  { key: 'Posts', label: 'Posts', icon: LayoutGrid },
  // Content tab = sagla content (Quick Bites, Deep Bites, Notes,
  // Articles) sections madhe — fakt Deep Bites nahi (founder 2026-12-24).
  { key: 'Content', label: 'Content', icon: Layers },
  { key: 'Projects', label: 'Projects', icon: FolderGit2 },
  { key: 'Education', label: 'Education', icon: GraduationCap },
  { key: 'About', label: 'About', icon: CircleUserRound },
];

function socialLinks(user) {
  // Canonical per-platform checking (founder 2026-12-31): stored handles or
  // URLs normalize to the platform's own https URL; anything that does not
  // validate for its platform (wrong domain, dangerous scheme) is dropped,
  // never rendered as a link.
  const links = user.social_links || {};
  const values = {
    website: user.website_url,
    github: user.github_username,
    linkedin: links.linkedin,
    twitter: links.twitter,
    youtube: links.youtube,
    instagram: links.instagram,
  };
  return LINK_PLATFORMS
    .map(meta => ({ meta, check: validatePlatformLink(meta.key, values[meta.key] || '') }))
    .filter(({ check }) => check.ok && check.value)
    .map(({ meta, check }) => ({
      platform: meta.key,
      name: BRAND_LABELS[meta.key],
      label: check.label,
      url: check.value,
    }));
}

function postPath(p) {
  if (p.type === 'short' || p.item_kind === 'short') return contentPath('short', p);
  if (p.item_kind === 'studio_video' || p.type === 'video') return contentPath('video', p);
  if (p.type === 'article' || p.type === 'tutorial') return contentPath('article', p);
  if (p.type === 'resource' || p.type === 'notes') return contentPath('resource', p);
  return contentPath('post', p);
}

function fmtCount(n) {
  const v = Number(n) || 0;
  return v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(v);
}

function fmtDuration(p) {
  const s = Number(p.duration_seconds || p.duration || 0);
  if (!s) return '';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const d = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (d < 1) return 'today';
  if (d < 30) return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)} mo ago`;
  return `${Math.floor(d / 365)} yr ago`;
}

function formatDisplayName(name) {
  const raw = String(name || '').trim();
  // Stored names sometimes arrive camel-cased without a space ("AtharvaKapse").
  return raw && !raw.includes(' ') ? raw.replace(/([a-z])([A-Z])/g, '$1 $2') : raw;
}

// Separate "View all" window — mirrors mobile ProfileContentListScreen:
// debounced search scoped to this user, corner filter button (sort /
// date range / category / owner-only status), active-filter badge,
// Reset, cursor load-more. Server-backed via the same
// /api/v1/users/:id/content API the app uses; local items are the
// fallback if the request fails.
const SORT_OPTIONS = [
  ['latest', 'Latest'], ['most_played', 'Most Played'],
  ['most_liked', 'Most Liked'], ['most_saved', 'Most Saved'],
];
const DATE_OPTIONS = [
  ['all', 'All time'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['1y', 'This year'],
];
const STATUS_OPTIONS = [
  ['all', 'All'], ['published', 'Published'], ['draft', 'Draft'], ['private', 'Private / Unlisted'],
];

function ContentWindow({ cw, user, isOwnProfile, C, isDark, onClose, navigate, overrides, deletedIds, onEditItem, onDeleteItem }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('latest');
  const [dateRange, setDateRange] = useState('all');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [items, setItems] = useState(cw.localItems);
  const [loading, setLoading] = useState(!!cw.apiType);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const activeFilters = (sort !== 'latest' ? 1 : 0) + (dateRange !== 'all' ? 1 : 0)
    + (category.trim() ? 1 : 0) + (status !== 'all' ? 1 : 0);

  const normalize = (it) => {
    const local = cw.localItems.find(l => String(l.id) === String(it.id));
    return {
      ...local, id: it.id, title: it.title,
      thumbnail_url: it.thumbnail_url || local?.thumbnail_url,
      view_count: it.plays_count, clap_count: it.likes_count,
      saved_count: it.saved_count, duration_seconds: it.duration_sec,
      created_at: it.created_at,
      type: cw.key === 'quick' ? 'short' : cw.key === 'deep' ? 'video'
        : cw.key === 'notes' ? 'notes' : 'article',
      slug: local?.slug || it.id,
    };
  };

  const localFiltered = () => {
    let out = [...cw.localItems];
    const needle = q.trim().toLowerCase();
    if (needle) out = out.filter(p => `${p.title || ''} ${p.description || ''}`.toLowerCase().includes(needle));
    if (category.trim()) out = out.filter(p => `${p.category || ''} ${(p.tags || []).join(' ')}`.toLowerCase().includes(category.trim().toLowerCase()));
    if (dateRange !== 'all') {
      const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 365;
      out = out.filter(p => p.created_at && Date.now() - new Date(p.created_at).getTime() <= days * 86400000);
    }
    const by = {
      latest: (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
      most_played: (a, b) => (b.view_count || 0) - (a.view_count || 0),
      most_liked: (a, b) => (b.clap_count || 0) - (a.clap_count || 0),
      most_saved: (a, b) => (b.saved_count || 0) - (a.saved_count || 0),
    }[sort];
    return out.sort(by);
  };

  const fetchPage = async (cursor) => {
    if (!cw.apiType || !user.id) { setItems(localFiltered()); setLoading(false); return; }
    setLoading(true);
    try {
      const params = { type: cw.apiType, sort, date_range: dateRange, status, limit: 20 };
      if (q.trim()) params.q = q.trim();
      if (category.trim()) params.category = category.trim();
      if (cursor) params.cursor = cursor;
      const res = await api.get(`/v1/users/${encodeURIComponent(user.id)}/content`, { params });
      const data = res.data || {};
      const page = (data.items || []).map(normalize);
      setItems(prev => (cursor ? [...prev, ...page] : page));
      setNextCursor(data.next_cursor || null);
      setHasMore(!!data.has_more);
    } catch {
      if (!cursor) setItems(localFiltered());
      setHasMore(false);
    } finally { setLoading(false); }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchPage(null), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, sort, dateRange, category, status]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const displayItems = items.filter(p => !deletedIds?.has(String(p.id)))
    .map(p => (overrides?.[String(p.id)] ? { ...p, ...overrides[String(p.id)] } : p));
  const reset = () => { setQ(''); setSort('latest'); setDateRange('all'); setCategory(''); setStatus('all'); };
  const chipBtn = (active) => ({
    padding: '7px 14px', borderRadius: 999, fontSize: 13, fontWeight: 700, cursor: 'pointer',
    fontFamily: 'inherit', whiteSpace: 'nowrap',
    border: `1px solid ${active ? '#8B3DFF' : C.border}`,
    background: active ? '#8B3DFF' : C.surface, color: active ? '#fff' : C.text,
  });
  const rowThumb = (p) => (
    <div style={{ position: 'relative', aspectRatio: '16/9', width: '100%', height: '100%', background: cw.key === 'notes' ? 'rgba(16,185,129,0.12)' : '#EEF2FF', overflow: 'hidden' }}>
      {p.thumbnail_url
        ? <img src={p.thumbnail_url} alt={p.title} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {cw.key === 'notes' ? <FileText size={34} color="#10B981" />
              : cw.key === 'articles' ? <Newspaper size={34} color="#8B3DFF" />
              : <Play size={34} color="#8B3DFF" />}
          </div>}
      {cw.key === 'deep' && fmtDuration(p) && (
        <span style={{ position: 'absolute', right: 6, bottom: 6, background: 'rgba(0,0,0,.75)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 999 }}>{fmtDuration(p)}</span>
      )}
    </div>
  );

  const itemMenu = (p, overlay = true) => (
    <span onClick={e => e.stopPropagation()} style={overlay ? { position: 'absolute', top: 6, right: 6, zIndex: 3, background: 'rgba(0,0,0,0.45)', borderRadius: '50%', display: 'flex' } : { flexShrink: 0, display: 'flex' }}>
      <ContentActionMenu contentAuthorId={user.id} creatorUsername={user.username}
        contentType={MENU_CONTENT_TYPE[cw.key] || 'post'} contentId={p.id} title={p.title}
        contentUrl={typeof window !== 'undefined' ? `${window.location.origin}${postPath(p)}` : undefined}
        onEdit={isOwnProfile ? () => onEditItem(cw.key, p) : undefined}
        onDelete={isOwnProfile ? () => onDeleteItem(cw.key, p) : undefined}
        triggerStyle={{ color: overlay ? '#fff' : C.text, padding: 6 }} />
    </span>
  );
  return (
    <div role="dialog" aria-label={`${cw.title} by ${user.name || user.username}`}
      style={{ position: 'fixed', inset: 0, zIndex: 1200, background: C.bg, overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '0 16px calc(40px + env(safe-area-inset-bottom))', boxSizing: 'border-box' }}>
        <div style={{ position: 'sticky', top: 0, background: C.bg, zIndex: 2, paddingTop: 'calc(12px + env(safe-area-inset-top))', paddingBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" aria-label="Back" onClick={onClose}
              style={{ width: 40, height: 40, borderRadius: '50%', border: `1px solid ${C.border}`, background: C.surface, color: C.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <ArrowLeft size={20} />
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 19, fontWeight: 900, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cw.title}</div>
              <div style={{ fontSize: 12.5, color: C.textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>@{user.username}</div>
            </div>
            <button type="button" aria-label="Filter" onClick={() => setFilterOpen(v => !v)}
              style={{ position: 'relative', width: 40, height: 40, borderRadius: '50%', border: `1px solid ${C.border}`, background: C.surface, color: C.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <SlidersHorizontal size={19} />
              {activeFilters > 0 && (
                <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 999, background: '#8B3DFF', color: '#fff', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px' }}>{activeFilters}</span>
              )}
            </button>
          </div>
          <div style={{ position: 'relative', marginTop: 12 }}>
            <Search size={18} color={C.textMuted} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
            <input value={q} onChange={e => setQ(e.target.value)} type="search"
              placeholder={`Search ${cw.title.toLowerCase()}...`} aria-label={`Search ${cw.title}`}
              style={{ width: '100%', boxSizing: 'border-box', padding: '12px 42px 12px 42px', borderRadius: 14, border: 'none', background: isDark ? 'rgba(139,61,255,0.14)' : '#F3F0FA', color: C.text, fontSize: 15, fontFamily: 'inherit', outline: 'none' }} />
            {q && (
              <button type="button" aria-label="Clear search" onClick={() => setQ('')}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', width: 30, height: 30, borderRadius: '50%', border: 'none', background: 'none', color: C.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={17} />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 2 }}>
            {(activeFilters > 0 || q) && <button type="button" style={chipBtn(false)} onClick={reset}>Reset</button>}
            {SORT_OPTIONS.map(([v, label]) => (
              <button key={v} type="button" style={chipBtn(sort === v)} onClick={() => setSort(v)}>{label}</button>
            ))}
          </div>
          {filterOpen && (
            <div style={{ marginTop: 10, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 18, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: C.text, fontSize: 16 }}>Filter Content</strong>
                <button type="button" onClick={reset} style={{ background: 'none', border: 'none', color: '#8B3DFF', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>Reset</button>
              </div>
              <div style={{ fontWeight: 700, color: C.text, margin: '14px 0 8px', fontSize: 14 }}>Date Range</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {DATE_OPTIONS.map(([v, label]) => (
                  <button key={v} type="button" style={chipBtn(dateRange === v)} onClick={() => setDateRange(v)}>{label}</button>
                ))}
              </div>
              <div style={{ fontWeight: 700, color: C.text, margin: '14px 0 8px', fontSize: 14 }}>Category / Subject / Tag</div>
              <input value={category} onChange={e => setCategory(e.target.value)}
                placeholder="e.g. cs, notes, pdf, tutorial" aria-label="Category, subject or tag"
                style={{ width: '100%', boxSizing: 'border-box', padding: '11px 14px', borderRadius: 12, border: 'none', background: isDark ? 'rgba(139,61,255,0.14)' : '#F3F0FA', color: C.text, fontSize: 14.5, fontFamily: 'inherit', outline: 'none' }} />
              {isOwnProfile && (
                <>
                  <div style={{ fontWeight: 700, color: C.text, margin: '14px 0 8px', fontSize: 14 }}>Status / Visibility</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {STATUS_OPTIONS.map(([v, label]) => (
                      <button key={v} type="button" style={chipBtn(status === v)} onClick={() => setStatus(v)}>{label}</button>
                    ))}
                  </div>
                </>
              )}
              <button type="button" onClick={() => setFilterOpen(false)}
                style={{ width: '100%', height: 48, marginTop: 18, borderRadius: 14, border: 'none', background: '#8B3DFF', color: '#fff', fontSize: 15, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
                Apply Filters
              </button>
            </div>
          )}
        </div>

        {loading && displayItems.length === 0 ? (
          <div style={{ textAlign: 'center', color: C.textMuted, padding: '48px 0', fontSize: 14.5 }}>Loading…</div>
        ) : displayItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 16px' }}>
            <Search size={40} color={C.textMuted} />
            <div style={{ fontWeight: 800, color: C.text, marginTop: 12 }}>No {cw.title.toLowerCase()} found</div>
            {(activeFilters > 0 || q) && (
              <button type="button" onClick={reset}
                style={{ marginTop: 14, padding: '10px 20px', borderRadius: 999, border: 'none', background: '#8B3DFF', color: '#fff', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
                Reset filters
              </button>
            )}
          </div>
        ) : cw.key === 'quick' || cw.key === 'posts' ? (
          <div style={{ display: 'grid', gridTemplateColumns: cw.key === 'quick' ? 'repeat(auto-fill,minmax(min(150px,100%),1fr))' : 'repeat(3,minmax(0,1fr))', gap: cw.key === 'quick' ? 12 : 4 }}>
            {displayItems.map(p => (
              <div key={p.id || p.slug} style={{ position: 'relative', minWidth: 0 }}>
              <button type="button" onClick={() => { const path = postPath(p); if (path) navigate(path); }}
                style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', borderRadius: cw.key === 'quick' ? 16 : 8, overflow: 'hidden', position: 'relative', textAlign: 'left', width: '100%', minWidth: 0, display: 'block' }}>
                <div style={{ aspectRatio: cw.key === 'quick' ? '9/16' : '1/1', background: p.gradient || '#EEF2FF', overflow: 'hidden' }}>
                  {p.thumbnail_url
                    ? <img src={p.thumbnail_url} alt={p.title} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    : <div style={{ padding: 12, fontWeight: 800, fontSize: 13, color: '#1E1B4B', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' }}>{p.title}</div>}
                </div>
                {cw.key === 'quick' && (
                  <span style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 10, background: 'linear-gradient(transparent 55%, rgba(0,0,0,.65))', color: '#fff' }}>
                    <span style={{ fontWeight: 800, fontSize: 13, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.title}</span>
                    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', fontSize: 12, marginTop: 4 }}><Play size={13} /> {fmtCount(p.view_count)}</span>
                  </span>
                )}
              </button>
              {itemMenu(p)}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {displayItems.map(p => (
              <div key={p.id || p.slug} style={{ display: 'flex', alignItems: 'flex-start', width: '100%', minWidth: 0 }}>
              <button type="button" onClick={() => { const path = postPath(p); if (path) navigate(path); }}
                style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flex: 1, minWidth: 0, padding: '4px 0', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', background: 'none', border: 'none', borderRadius: 14 }}>
                <div style={{ flex: '0 0 42%', maxWidth: 230, minWidth: 0, borderRadius: 12, overflow: 'hidden' }}>{rowThumb(p)}</div>
                <div style={{ minWidth: 0, flex: 1, paddingTop: 2 }}>
                  <div title={p.title} style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.28, color: C.text, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>{p.title}</div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 13, color: C.textMuted, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      {cw.key === 'notes' ? <Download size={15} /> : cw.key === 'articles' ? <Eye size={15} /> : <Play size={15} />}
                      {fmtCount(p.view_count)}
                    </span>
                    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Heart size={15} /> {fmtCount(p.clap_count)}</span>
                    {p.saved_count != null && <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Bookmark size={15} /> {fmtCount(p.saved_count)}</span>}
                    {p.created_at && <span>{timeAgo(p.created_at)}</span>}
                  </div>
                </div>
              </button>
              {itemMenu(p, false)}
              </div>
            ))}
          </div>
        )}
        {hasMore && (
          <button type="button" disabled={loading} onClick={() => fetchPage(nextCursor)}
            style={{ width: '100%', marginTop: 20, padding: '13px 20px', borderRadius: 999, border: `1px solid ${C.border}`, background: C.surface, color: C.text, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', opacity: loading ? 0.6 : 1 }}>
            {loading ? 'Loading…' : 'Load more'}
          </button>
        )}
      </div>
    </div>
  );
}

// Links sheet (founder 2026-12-24, desktop fix 2026-12-31):
// mobile = bottom sheet (drag handle, slide-up); desktop >=768px =
// centered popup modal (max 520px), NOT a near-fullscreen sheet —
// founder screenshot showed the mobile sheet covering the desktop.
// Layout CSS lives in lib/linksSheetLayout (tested).
function LinksSheet({ links, user, C, isDark, onClose }) {
  const [shown, setShown] = useState(false);
  const sheetRef = useRef(null);
  const close = () => { setShown(false); setTimeout(onClose, 260); };
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const previouslyFocused = document.activeElement;
    sheetRef.current?.querySelector('[data-links-close]')?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab' || !sheetRef.current) return;
      const focusables = sheetRef.current.querySelectorAll('a[href], button:not([disabled])');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      if (previouslyFocused?.focus) previouslyFocused.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Portal to body: a transformed/contained page ancestor would make
  // position:fixed anchor to the PAGE (sheet after the footer, user
  // scrolls down to see links — founder 2026-12-31). Body portal keeps
  // the overlay fixed to the viewport on mobile and desktop.
  if (typeof document === 'undefined') return null;
  return createPortal((
    <div role="dialog" aria-modal="true" aria-label={`Links by ${user.name || user.username}`}
      className="fg-links-overlay"
      onClick={close}
      style={{
        position: 'fixed', inset: 0, zIndex: 1300,
        background: shown ? 'rgba(11,8,48,0.55)' : 'rgba(11,8,48,0)',
        transition: 'background 260ms ease',
      }}>
      <style>{linksSheetCss()}</style>
      <div ref={sheetRef} className="fg-links-sheet" data-shown={shown ? 'true' : 'false'}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.bg, display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 80px rgba(11,8,48,0.35)',
          boxSizing: 'border-box',
        }}>
        <div style={{ maxWidth: 640, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, boxSizing: 'border-box' }}>
          <div className="fg-links-header" style={{ padding: '12px 20px 14px' }}>
            <div className="fg-links-handle" style={{ width: 52, height: 5, borderRadius: 999, background: isDark ? 'rgba(255,255,255,0.25)' : '#D8DCE6', margin: '0 auto 18px' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 26, fontWeight: 900, color: C.text }}>Links</span>
                  <span style={{ background: '#2C7BE5', color: '#fff', fontSize: 14, fontWeight: 800, borderRadius: 999, padding: '3px 12px' }}>{links.length}</span>
                </div>
                <div style={{ fontSize: 13, color: C.textMuted, marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  @{user.username}
                </div>
              </div>
              <button type="button" data-links-close aria-label="Close links" onClick={close}
                style={{ width: 40, height: 40, borderRadius: '50%', border: `1px solid ${C.border}`, background: C.surface, color: C.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <X size={20} />
              </button>
            </div>
          </div>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '0 20px calc(28px + env(safe-area-inset-bottom))' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {links.map(l => (
                <a key={l.platform} href={l.url} target="_blank" rel="noopener noreferrer"
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '16px 2px',
                    borderBottom: `1px solid ${C.border}`,
                    color: C.text, textDecoration: 'none', boxSizing: 'border-box', minWidth: 0,
                  }}>
                  <span style={{
                    width: 46, height: 46, borderRadius: '50%', flexShrink: 0,
                    background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <BrandIcon platform={l.platform} size={24} isDark={isDark} />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: 800, fontSize: 15 }}>{l.name}</span>
                    <span title={l.url} style={{ display: 'block', fontSize: 13.5, color: C.textMuted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.label}</span>
                  </span>
                  <ChevronRight size={18} color={C.textMuted} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  ), document.body);
}

export default function ProfileRedesign({
  user, userPosts, userEducation, userCerts, userSkills, projects = [],
  isDark, C, activeTab, setActiveTab, isFollowing, hasRequested, onFollowToggle, isSelf = false,
}) {
  const navigate = useNavigate();
  const { user: currentUser, loading: authLoading, authStatus } = useAuth();
  const [followLoading, setFollowLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [linksSheetOpen, setLinksSheetOpen] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [cw, setCw] = useState(null); // content window {key,title,apiType,localItems}
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Own-profile content ⋯ menu + edit (founder 2026-12-31): edited/deleted
  // items update in place without refetching the whole profile.
  const [editTarget, setEditTarget] = useState(null); // {kind, item}
  const [contentOverrides, setContentOverrides] = useState({});
  const [deletedIds, setDeletedIds] = useState(() => new Set());
  const [contentNotice, setContentNotice] = useState('');
  const handleEditItem = (kind, item) => setEditTarget({ kind, item });
  const handleDeleteItem = async (kind, item) => {
    await api.delete(deleteEndpointFor(kind, item.id));
    setDeletedIds(prev => new Set(prev).add(String(item.id)));
    setContentNotice('Content deleted.');
  };
  const handleSavedItem = (updated) => {
    setContentOverrides(prev => ({ ...prev, [String(updated.id)]: updated }));
    setEditTarget(null);
    setContentNotice('Changes saved successfully!');
  };
  const toggleExpanded = (key) => setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  // Minimum content first; "View all" expands the section (lazy feel,
  // images already loading="lazy" so off-screen thumbs are not fetched).
  const visible = (key, items, min) => (expanded[key] ? items : items.slice(0, min));
  const CONTENT_WINDOWS = {
    posts: { title: 'Posts', apiType: null },
    quick: { title: 'Quick Bites', apiType: 'quick_bite' },
    deep: { title: 'Deep Bites', apiType: 'video' },
    notes: { title: 'Material / Notes', apiType: 'note' },
    articles: { title: 'Articles', apiType: 'article' },
  };
  const openContentWindow = (key, items) => setCw({ key, ...CONTENT_WINDOWS[key], localItems: items });
  const viewAllBtn = (key, total, min, items) => total > min ? (
    <button type="button" onClick={() => (CONTENT_WINDOWS[key] && items ? openContentWindow(key, items) : toggleExpanded(key))}
      style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0, fontSize: 13.5, fontWeight: 700, color: '#8B3DFF', whiteSpace: 'nowrap' }}>
      {CONTENT_WINDOWS[key] && items ? `View all (${total}) →` : expanded[key] ? 'Show less ↑' : `View all (${total}) →`}
    </button>
  ) : null;

  const normUsername = (v) => String(v || '').trim().replace(/^@/, '').toLowerCase();
  // Cached auth user (localStorage `cpa_user`) may carry older field shapes
  // (user_id / user_name / handle) depending on which login flow wrote it,
  // so check every known alias before deciding this is someone else.
  const currentUserId = currentUser?.id || currentUser?.user_id || currentUser?._id || null;
  const currentUsername = normUsername(
    currentUser?.username || currentUser?.user_name || currentUser?.handle || ''
  );
  const isOwnProfile = !!(
    isSelf || user.is_self || user.isSelf ||
    (currentUserId && user.id && String(currentUserId) === String(user.id)) ||
    (currentUsername && currentUsername === normUsername(user.username))
  );
  // While auth is still resolving we do not know yet whether this is the
  // viewer's own profile — never flash Following/Message in that window.
  const authResolving = !isOwnProfile && !currentUser &&
    (authLoading || authStatus === 'loading');
  const isVerified = !!(user.is_verified || VERIFIED_TYPES.includes(user.account_type));
  const isOnline = !!(user.is_online || user.online_status === 'online');
  const isPrivateLocked = user.is_private && !isFollowing && !isOwnProfile;
  const links = socialLinks(user);
  const joined = user.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : '';

  const livePosts = userPosts
    .filter(p => !deletedIds.has(String(p.id)))
    .map(p => (contentOverrides[String(p.id)] ? { ...p, ...contentOverrides[String(p.id)] } : p));
  const feedPosts = livePosts.filter(p => !['video', 'short', 'article', 'tutorial', 'resource', 'notes', 'project'].includes(p.type));
  const quickBites = livePosts.filter(p => p.type === 'short' || p.item_kind === 'short');
  const deepBites = livePosts.filter(p => (p.type === 'video' || p.item_kind === 'studio_video') && p.type !== 'short');
  const notes = livePosts.filter(p => p.type === 'resource' || p.type === 'notes');
  const articles = livePosts.filter(p => p.type === 'article' || p.type === 'tutorial');
  const projectPosts = livePosts.filter(p => p.type === 'project');

  // Own-profile GitHub showcase (founder 2026-12-26): connect GitHub,
  // add public repositories normally, they appear below as public
  // projects for everyone. Backend: /api/github/showcase/* (flag ON).
  const [ghConn, setGhConn] = useState(null); // null=loading
  const [ghRepos, setGhRepos] = useState([]);
  const [ghBusy, setGhBusy] = useState('');
  const [ghMsg, setGhMsg] = useState('');
  const [addedProjects, setAddedProjects] = useState([]);
  const allProjects = [...addedProjects, ...projects.filter(pr => !addedProjects.some(a => a.repo_full_name === pr.repo_full_name))];
  useEffect(() => {
    if (!isOwnProfile || activeTab !== 'Projects') return;
    let alive = true;
    (async () => {
      try {
        // GitHub App install callback lands back here with installation_id.
        const params = new URLSearchParams(window.location.search);
        const instId = params.get('installation_id');
        if (instId) {
          await api.post('/github/showcase/connection', { installation_id: Number(instId) }).catch(() => {});
          params.delete('installation_id'); params.delete('setup_action');
          window.history.replaceState({}, '', `${window.location.pathname}?${params}`);
        }
        const res = await api.get('/github/showcase/connection');
        if (!alive) return;
        setGhConn(res.data || { connected: false });
        if (res.data?.connected) {
          const r = await api.get('/github/showcase/repos');
          if (alive) setGhRepos(r.data?.repos || []);
        }
      } catch { if (alive) setGhConn({ connected: false, unavailable: true }); }
    })();
    return () => { alive = false; };
  }, [isOwnProfile, activeTab]);
  const addRepo = async (repo) => {
    setGhBusy(repo.full_name); setGhMsg('');
    try {
      const res = await api.post('/github/showcase/projects', {
        repo_full_name: repo.full_name, title: repo.name,
        description: repo.description || undefined,
        homepage_url: repo.homepage || undefined,
      });
      if (res.data?.project) setAddedProjects(prev => [res.data.project, ...prev]);
      setGhMsg(`${repo.name} added — it is now a public project on your profile.`);
    } catch (e) {
      setGhMsg(e?.response?.data?.error === 'REPOSITORY_ALREADY_ADDED'
        ? 'That repository is already on your profile.'
        : 'Could not add that repository. Try again.');
    } finally { setGhBusy(''); }
  };

  const card = {
    background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 16, boxSizing: 'border-box',
  };
  const chip = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '6px 12px', borderRadius: 999, fontSize: 12.5, fontWeight: 600,
    background: isDark ? 'rgba(139,61,255,0.14)' : '#EEF2FF',
    color: C.text, border: `1px solid ${C.border}`,
    textDecoration: 'none', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box',
  };

  const shareProfile = async () => {
    const url = `${window.location.origin}/u/${user.username}`;
    try {
      if (navigator.share) { await navigator.share({ title: user.name || user.username, url }); return; }
      throw new Error('no-share');
    } catch {
      try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
    }
  };

  const thumb = (p, ratio, kind) => (
    <div style={{ position: 'relative', aspectRatio: ratio, background: p.gradient || (kind === 'notes' ? 'rgba(16,185,129,0.12)' : '#EEF2FF'), overflow: 'hidden', width: '100%', height: '100%' }}>
      {p.thumbnail_url
        ? <img src={p.thumbnail_url} alt={p.title} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : kind === 'notes'
          ? <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><FileText size={34} color="#10B981" /></div>
          : kind === 'articles'
            ? <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Newspaper size={34} color="#8B3DFF" /></div>
            : kind === 'deep'
              ? <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Play size={34} color="#8B3DFF" /></div>
              : <div style={{ padding: 12, fontWeight: 800, fontSize: 13, color: '#1E1B4B', lineHeight: 1.35, overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' }}>{p.title}</div>}
      {kind === 'deep' && fmtDuration(p) && (
        <span style={{ position: 'absolute', right: 6, bottom: 6, background: 'rgba(0,0,0,.75)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 999 }}>{fmtDuration(p)}</span>
      )}
    </div>
  );

  // Video-card arrangement (mobile ProfileVideoRowCard): left 16:9
  // thumbnail, right title + stats. Notes/Articles use the same layout —
  // their preview/thumbnail when available, default icon tile otherwise.
  const cardMenu = (p, kind, overlay = true) => (
    <span onClick={e => e.stopPropagation()} style={overlay
      ? { position: 'absolute', top: 6, right: 6, zIndex: 3, background: 'rgba(0,0,0,0.45)', borderRadius: '50%', display: 'flex' }
      : { flexShrink: 0, display: 'flex' }}>
      <ContentActionMenu contentAuthorId={user.id} creatorUsername={user.username}
        contentType={MENU_CONTENT_TYPE[kind] || 'post'} contentId={p.id} title={p.title}
        contentUrl={typeof window !== 'undefined' ? `${window.location.origin}${postPath(p)}` : undefined}
        onEdit={isOwnProfile ? () => handleEditItem(kind, p) : undefined}
        onDelete={isOwnProfile ? () => handleDeleteItem(kind, p) : undefined}
        triggerStyle={{ color: overlay ? '#fff' : C.text, padding: 6 }} />
    </span>
  );

  const listRow = (p, kind = 'deep') => (
    <div key={p.id || p.slug} style={{ display: 'flex', alignItems: 'flex-start', width: '100%', minWidth: 0 }}>
    <button type="button" onClick={() => { const path = postPath(p); if (path) navigate(path); }}
      style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flex: 1, maxWidth: '100%', minWidth: 0, padding: '4px 0', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', background: 'none', border: 'none', borderRadius: 14 }}>
      <div className="fg-list-thumb" style={{ flex: '0 0 42%', maxWidth: 230, minWidth: 0, borderRadius: 12, overflow: 'hidden' }}>{thumb(p, '16/9', kind)}</div>
      <div style={{ minWidth: 0, flex: 1, paddingTop: 2 }}>
        <div title={p.title} style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.28, color: C.text, overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>{p.title}</div>
        <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 13, color: C.textMuted, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
            {kind === 'notes' ? <Download size={15} /> : kind === 'articles' ? <Eye size={15} /> : <Play size={15} />}
            {fmtCount(p.view_count ?? p.plays_count ?? p.downloads_count)}
          </span>
          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Heart size={15} /> {fmtCount(p.clap_count ?? p.likes_count)}</span>
          {(p.saved_count != null) && <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Bookmark size={15} /> {fmtCount(p.saved_count)}</span>}
          {p.created_at && <span>{timeAgo(p.created_at)}</span>}
        </div>
      </div>
    </button>
    {cardMenu(p, kind, false)}
    </div>
  );

  // Official founder-supplied icons (PR #148 assets) beside each
  // content-section heading; keys map to OfficialTypeIcon types.
  const SECTION_ICON = { quick: 'quick', deep: 'deep', notes: 'material', articles: 'articles' };
  const sectionHead = (title, key, total, min, items) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minWidth: 0, margin: '14px 0 8px' }}>
      <h2 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: C.text, display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        {SECTION_ICON[key] && <OfficialTypeIcon type={SECTION_ICON[key]} size={26} />}
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
      </h2>
      {key && viewAllBtn(key, total, min, items)}
    </div>
  );

  const empty = (title, sub, Icon = FolderOpen) => (
    <div style={{ ...card, padding: '20px 16px', textAlign: 'center' }}>
      <div style={{ width: 56, height: 56, margin: '0 auto 10px', borderRadius: 16, background: isDark ? 'rgba(139,61,255,0.14)' : '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={32} color="#8B3DFF" />
      </div>
      <div style={{ fontWeight: 900, fontSize: 17, color: C.text }}>{title}</div>
      {sub && <div style={{ fontSize: 13.5, color: C.textMuted, marginTop: 6 }}>{sub}</div>}
    </div>
  );

  return (
    <div className="fg-profile">
      <style>{`
        .fg-profile{width:100%;max-width:920px;margin:0 auto;padding:0 16px calc(48px + env(safe-area-inset-bottom));box-sizing:border-box;overflow-x:clip}
        .fg-profile *,.fg-profile *::before,.fg-profile *::after{box-sizing:border-box}
        .fg-profile img{max-width:100%}
        .fg-head{display:flex;gap:16px;align-items:flex-end;min-width:0;position:relative;z-index:1}
        .fg-avatar{width:104px;height:104px;margin-top:-44px;flex:0 0 auto}
        .fg-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;flex:0 1 480px;margin-left:auto;min-width:0}
        .fg-stat{border-radius:14px;padding:8px 6px;text-align:center;min-width:0;overflow:hidden}
        .fg-actions{display:flex;gap:8px;min-width:0;justify-content:flex-end}
        .fg-actions .fg-main{font-size:14px!important;padding:8px 16px!important}
        .fg-actions .fg-main{flex:0 1 auto;min-width:140px;min-height:40px}
        .fg-actions .fg-icon-btn{flex:0 0 40px;width:40px;height:40px;min-height:40px;padding:0}
        .fg-tab-content{content-visibility:auto;contain-intrinsic-size:auto 320px}
        .fg-tabs{display:flex;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;max-width:100%;-webkit-overflow-scrolling:touch}
        .fg-tabs::-webkit-scrollbar{display:none}
        .fg-tab{flex:1 1 0;min-width:0}
        .fg-tab-label{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .fg-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
        .fg-quick{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,100%),1fr));gap:12px}
        .fg-projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));gap:14px;min-width:0}
        .fg-about{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
        @media(min-width:900px){.fg-about{grid-template-columns:repeat(2,minmax(0,1fr))}.fg-grid{gap:6px}}
        @media(max-width:640px){
          /* Mobile-only scale: desktop sizes above stay untouched.
             The action row fills the width (no dead space on the left),
             Edit/Follow flexes, icon buttons keep a 44px touch target. */
          .fg-profile{padding:0 12px calc(124px + env(safe-area-inset-bottom))}
          .fg-head{gap:10px}.fg-avatar{width:84px;height:84px;margin-top:-36px}
          .fg-stats{gap:8px;flex:1;margin-left:0}.fg-stat{padding:8px 4px;border-radius:14px}
          .fg-stat-num{font-size:17px!important}.fg-stat-label{font-size:12px!important}
          .fg-name{font-size:20px!important}.fg-username{font-size:13.5px!important}
          .fg-meta{font-size:13px!important;gap:12px!important;margin-top:9px!important}
          .fg-bio{font-size:14px!important;line-height:1.42!important}
          .fg-link-chip{padding:6px 12px!important;font-size:12.5px!important}
          .fg-actions{width:100%;gap:8px;justify-content:stretch}
          .fg-actions .fg-main{flex:1 1 auto;min-width:0;min-height:44px;padding:0 16px!important;font-size:14px!important}
          .fg-actions .fg-icon-btn{flex:0 0 44px;width:44px;height:44px;min-height:44px}
          .fg-section-title{font-size:15px!important}
          .fg-quick{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
          .fg-projects{grid-template-columns:minmax(0,1fr)}
          .fg-list-thumb{flex-basis:42%!important}
          .fg-tab{padding-left:2px!important;padding-right:2px!important;font-size:11px!important}
          .fg-tab svg{width:20px;height:20px}
        }
      `}</style>

      {/* ── Header: avatar + stats cards (mobile app structure) ── */}
      <div className="fg-head">
        <div className="fg-avatar" style={{ position: 'relative' }}>
          <div style={{
            width: '100%', height: '100%', borderRadius: '50%', padding: 3,
            background: GRADIENT, boxSizing: 'border-box',
          }}>
            {(user.avatar_url || user.avatar)
              ? <img src={user.avatar_url || user.avatar} alt={user.name || user.username} fetchPriority="high" decoding="async"
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', border: `3px solid ${C.bg}`, boxSizing: 'border-box' }} />
              : <img src="/default-profile.svg" alt={user.name || user.username}
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', background: '#fff', border: `3px solid ${C.bg}`, boxSizing: 'border-box' }} />}
          </div>
          {isOnline && (
            <span aria-label="Active now" title="Active now" style={{
              position: 'absolute', right: 4, bottom: 6, width: 16, height: 16, borderRadius: '50%',
              background: '#22C55E', border: `3px solid ${C.bg}`,
            }} />
          )}
          {isOwnProfile && (
            <button type="button" aria-label="Change profile photo" onClick={() => navigate('/profile/edit')}
              style={{ position: 'absolute', right: -2, bottom: -2, width: 30, height: 30, borderRadius: '50%', border: `3px solid ${C.bg}`, background: '#8B3DFF', color: '#fff', cursor: 'pointer', fontSize: 15, lineHeight: 1 }}>
              +
            </button>
          )}
        </div>

        <div className="fg-stats">
          {[
            { label: 'Posts', value: feedPosts.length, path: null },
            { label: 'Followers', value: user.followers_count || 0, path: `/u/${user.username}/followers` },
            { label: 'Following', value: user.following_count || 0, path: `/u/${user.username}/following` },
          ].map(s => (
            <button key={s.label} type="button" className="fg-stat"
              onClick={() => s.path && navigate(s.path)}
              style={{ ...card, cursor: s.path ? 'pointer' : 'default', fontFamily: 'inherit' }}>
              <div className="fg-stat-num" style={{ fontSize: 18, fontWeight: 900, color: C.text, lineHeight: 1.1 }}>{fmtCount(s.value)}</div>
              <div className="fg-stat-label" style={{ fontSize: 12.5, color: C.textMuted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* ── Identity ── */}
      <div style={{ marginTop: 8 }}>
        <h1 className="fg-name" style={{ margin: 0, fontSize: 'clamp(20px, 4vw, 22px)', lineHeight: 1.15, fontWeight: 900, color: C.text, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', overflowWrap: 'anywhere', minWidth: 0 }}>
          {formatDisplayName(user.name || user.username)}
          {isVerified && <BadgeCheck size={22} color="#3B5BFF" aria-label="Verified" />}
        </h1>
        <div className="fg-username" style={{ fontSize: 14, color: C.textMuted, marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>@{user.username}</div>
        {user.account_type && (
          <div style={{ marginTop: 6 }}>
            <span style={{ ...chip, color: '#8B3DFF', fontWeight: 800, padding: '3px 10px' }}>
              #{user.account_type === 'professional' ? 'professional' : user.account_type}
            </span>
          </div>
        )}
        {(user.location || joined) && (
          <div className="fg-meta" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 9, fontSize: 13.5, color: C.textSec }}>
            {user.location && <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><MapPin size={16} /> {user.location}</span>}
            {joined && <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><CalendarDays size={16} /> Joined {joined}</span>}
          </div>
        )}
        {user.bio && (
          <>
            <p className="fg-bio" style={{ margin: '7px 0 0', fontSize: 14.5, lineHeight: 1.42, color: C.text, whiteSpace: 'pre-line', maxWidth: 640, overflowWrap: 'anywhere', wordBreak: 'break-word', ...(bioExpanded ? {} : { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }) }}>{user.bio}</p>
            {(String(user.bio).length > 180 || String(user.bio).split('\n').length > 3) && (
              <button type="button" onClick={() => setBioExpanded(v => !v)} aria-expanded={bioExpanded}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '2px 0', fontSize: 13, fontWeight: 700, color: '#8B3DFF' }}>
                {bioExpanded ? 'See less' : 'See more'}
              </button>
            )}
          </>
        )}

        {links.length > 0 && (
          <div style={{ marginTop: 8, maxWidth: 'min(480px, 100%)', minWidth: 0 }}>
            {/* Fakt 2 links aadhi — khup links mule space jau naye
                (founder 2026-12-24). Bakichya saglya links More
                bottom sheet madhe, user ne attach kelelya saglya. */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {links.slice(0, 2).map(l => (
                <a key={l.platform} className="fg-link-chip" href={l.url} target="_blank" rel="noopener noreferrer" title={l.url} aria-label={`${l.name}: ${l.label}`} style={{ ...chip, maxWidth: '100%', minWidth: 0, overflow: 'hidden' }}>
                  <BrandIcon platform={l.platform} size={16} isDark={isDark} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{l.label}</span>
                </a>
              ))}
            </div>
            {links.length > 2 && (
              <button type="button" aria-haspopup="dialog"
                onClick={() => setLinksSheetOpen(true)}
                style={{ ...chip, marginTop: 8, justifyContent: 'center', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 800, color: '#8B3DFF' }}>
                {`More (${links.length - 2}) ↓`}
              </button>
            )}
          </div>
        )}

        {userSkills.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
            {userSkills.map((s, i) => (
              <span key={s.name + i} style={{
                padding: '6px 13px', borderRadius: 999, fontSize: 13, fontWeight: 700, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                background: i === 0 ? '#8B3DFF' : (isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE'),
                color: i === 0 ? '#fff' : '#7C3AED',
              }}>{s.name}</span>
            ))}
          </div>
        )}

        {/* ── Actions ── */}
        <div className="fg-actions" style={{ marginTop: 10 }}>
          {isOwnProfile ? (
            <>
              <button type="button" className="fg-main" onClick={() => navigate('/profile/edit')}
                style={{ padding: '10px 18px', borderRadius: 999, border: 'none', background: '#8B3DFF', color: '#fff', fontSize: 14.5, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                Edit Profile
              </button>
              <button type="button" aria-label="Settings" onClick={() => setSettingsOpen(true)}
                className="fg-icon-btn" style={{ ...card, width: 42, minHeight: 42, borderRadius: 999, cursor: 'pointer', color: C.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Settings size={19} />
              </button>
              <button type="button" aria-label="Share profile" onClick={shareProfile}
                className="fg-icon-btn" style={{ ...card, width: 42, minHeight: 42, borderRadius: 999, cursor: 'pointer', color: C.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {copied ? <Check size={19} color="#22C55E" /> : <Share2 size={19} />}
              </button>
            </>
          ) : authResolving ? (
            <div aria-hidden="true" className="fg-main"
              style={{ padding: '15px 20px', borderRadius: 999, background: C.surface, border: `1px solid ${C.border}`, minHeight: 42 }} />
          ) : currentUser ? (
            <>
              <button type="button" className="fg-main" disabled={followLoading}
                onClick={async () => { setFollowLoading(true); try { await onFollowToggle?.(); } finally { setFollowLoading(false); } }}
                style={{
                  padding: '10px 18px', borderRadius: 999, fontSize: 14.5, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  border: (isFollowing || hasRequested) ? `1px solid ${C.border}` : 'none',
                  background: (isFollowing || hasRequested) ? C.surface : '#8B3DFF',
                  color: (isFollowing || hasRequested) ? C.text : '#fff',
                  opacity: followLoading ? 0.6 : 1,
                }}>
                {hasRequested ? 'Requested' : isFollowing ? <><Check size={16} strokeWidth={3} /> Following</> : 'Follow'}
              </button>
              <button type="button" className="fg-main" onClick={() => navigate(`/network?dm=${user.username}`)}
                style={{ ...card, padding: '10px 18px', borderRadius: 999, fontSize: 14.5, fontWeight: 800, cursor: 'pointer', color: C.text, fontFamily: 'inherit', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                Message
              </button>
              <button type="button" aria-label="Share profile" onClick={shareProfile}
                className="fg-icon-btn" style={{ ...card, width: 42, minHeight: 42, borderRadius: 999, cursor: 'pointer', color: C.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {copied ? <Check size={19} color="#22C55E" /> : <Share2 size={19} />}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {isPrivateLocked ? (
        <div style={{ marginTop: 28 }}>
          <Suspense fallback={null}>
            <PrivateProfileLock user={user} isDark={isDark} hasRequested={hasRequested}
              onFollowToggle={onFollowToggle} followLoading={followLoading} C={C} />
          </Suspense>
        </div>
      ) : (
        <>
          {/* ── Snippet Highlights ── */}
          <div style={{ marginTop: 10 }}>
            <h2 className="fg-section-title" style={{ margin: '0 0 2px', fontSize: 15, fontWeight: 900, color: C.text }}>Snippet Highlights</h2>
            <Suspense fallback={<div style={{ height: 96 }} aria-hidden="true" />}><ProfileSnippets username={user.username} isOwnProfile={isOwnProfile} /></Suspense>
          </div>

          {/* ── Tabs ── */}
          <div className="fg-tabs" role="tablist" style={{ borderBottom: `1px solid ${C.border}`, marginTop: 4 }}>
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button key={key} type="button" role="tab" aria-selected={active} className="fg-tab"
                  onClick={() => setActiveTab(key)}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                    padding: '8px 4px 7px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                    color: active ? C.text : C.textMuted, fontSize: 12.5, fontWeight: active ? 900 : 600,
                    borderBottom: active ? '3px solid #8B3DFF' : '3px solid transparent', marginBottom: -1,
                  }}>
                  <Icon size={24} strokeWidth={active ? 2.4 : 1.8} />
                  <span className="fg-tab-label">{label}</span>
                </button>
              );
            })}
          </div>

          {contentNotice && (
            <div role="status" style={{ marginTop: 10, padding: '11px 16px', borderRadius: 14, background: 'rgba(34,197,94,0.14)', color: isDark ? '#4ADE80' : '#15803D', fontSize: 14, fontWeight: 700, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span>{contentNotice}</span>
              <button type="button" aria-label="Dismiss" onClick={() => setContentNotice('')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontFamily: 'inherit', fontWeight: 800 }}>✕</button>
            </div>
          )}
          <div className="fg-tab-content" style={{ paddingTop: 4 }}>
            {activeTab === 'Posts' && (
              feedPosts.length ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                    <h2 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: C.text }}>Posts</h2>
                    {viewAllBtn('posts', feedPosts.length, 9, feedPosts)}
                  </div>
                  <div className="fg-grid">
                    {visible('posts', feedPosts, 9).map(p => (
                      <div key={p.id || p.slug} style={{ position: 'relative', minWidth: 0 }}>
                        <button type="button" onClick={() => { const path = postPath(p); if (path) navigate(path); }}
                          style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', borderRadius: 8, overflow: 'hidden', position: 'relative', width: '100%', minWidth: 0, display: 'block' }}>
                          {thumb(p, '1/1')}
                          <span style={{ position: 'absolute', left: 8, bottom: 8, display: 'inline-flex', gap: 4, alignItems: 'center', color: '#fff', fontSize: 12, fontWeight: 800, textShadow: '0 1px 6px rgba(0,0,0,.7)' }}>
                            <Eye size={14} /> {fmtCount(p.view_count)}
                          </span>
                        </button>
                        {cardMenu(p, 'post')}
                      </div>
                    ))}
                  </div>
                </>
              ) : empty('No posts yet', isOwnProfile ? 'Your posts will appear here.' : 'Posts will appear here.', LayoutGrid)
            )}

            {(activeTab === 'Content' || activeTab === 'Videos') && (
              <>
                {quickBites.length > 0 && (
                  <>
                    {sectionHead('Quick Bites', 'quick', quickBites.length, 6, quickBites)}
                    <div className="fg-quick">
                      {visible('quick', quickBites, 6).map(p => (
                        <div key={p.id || p.slug} style={{ position: 'relative', minWidth: 0 }}>
                        <button type="button" onClick={() => { const path = postPath(p); if (path) navigate(path); }}
                          style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', borderRadius: 16, overflow: 'hidden', position: 'relative', textAlign: 'left', width: '100%', minWidth: 0, display: 'block' }}>
                          {thumb(p, '9/16')}
                          <span style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 10, background: 'linear-gradient(transparent 55%, rgba(0,0,0,.65))', color: '#fff' }}>
                            <span style={{ fontWeight: 800, fontSize: 13, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' }}>{p.title}</span>
                            <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', fontSize: 12, marginTop: 4 }}>
                              <Play size={13} /> {fmtCount(p.view_count)}{fmtDuration(p) ? ` · ${fmtDuration(p)}` : ''}
                            </span>
                          </span>
                        </button>
                        {cardMenu(p, 'quick')}
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {deepBites.length > 0 && (
                  <>
                    {sectionHead('Deep Bites', 'deep', deepBites.length, 4, deepBites)}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {visible('deep', deepBites, 4).map(p => listRow(p, 'deep'))}
                    </div>
                  </>
                )}
                {notes.length > 0 && (
                  <>
                    {sectionHead('Material / Notes', 'notes', notes.length, 4, notes)}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {visible('notes', notes, 4).map(p => listRow(p, 'notes'))}
                    </div>
                  </>
                )}
                {articles.length > 0 && (
                  <>
                    {sectionHead('Articles', 'articles', articles.length, 4, articles)}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {visible('articles', articles, 4).map(p => listRow(p, 'articles'))}
                    </div>
                  </>
                )}
                {!quickBites.length && !deepBites.length && !notes.length && !articles.length &&
                  empty('No content yet', 'Quick Bites, Deep Bites, notes and articles will appear here.', Layers)}
              </>
            )}

            {activeTab === 'Projects' && (<>
              {isOwnProfile && ghConn && !ghConn.connected && (
                <div style={{ ...card, padding: '22px 20px', marginBottom: 16, textAlign: 'center' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: 1, padding: '5px 12px', borderRadius: 999, background: '#EDE9FE', color: '#7C3AED' }}>● GITHUB</span>
                    <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: 1, padding: '5px 12px', borderRadius: 999, background: '#EDE9FE', color: '#7C3AED' }}>NOT LINKED</span>
                  </div>
                  <div style={{ width: 92, height: 92, margin: '18px auto 6px', borderRadius: '50%', border: '2px solid #DDD6FE', background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <BrandIcon platform="github" size={46} isDark={isDark} />
                  </div>
                  <h3 style={{ margin: '10px 0 8px', fontSize: 24, fontWeight: 900, color: C.text }}>Connect Your GitHub Account</h3>
                  <p style={{ margin: '0 auto', maxWidth: 460, fontSize: 14.5, lineHeight: 1.55, color: C.textSec }}>
                    Bring your repositories to FocusGram. Import projects, preview documentation, and build a portfolio that shows the work behind your ideas.
                  </p>
                  {ghConn.app_slug ? (
                    <a href={`https://github.com/apps/${ghConn.app_slug}/installations/new`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 18, padding: '14px 28px', borderRadius: 999, background: '#7C3AED', color: '#fff', fontWeight: 800, fontSize: 15, textDecoration: 'none' }}>
                      <Link2 size={18} /> Connect GitHub App
                    </a>
                  ) : (
                    <p style={{ marginTop: 16, fontSize: 13.5, color: C.textMuted }}>GitHub connection is not configured yet — public projects below still show for everyone.</p>
                  )}
                  <div style={{ textAlign: 'left', marginTop: 22 }}>
                    <div style={{ fontWeight: 900, fontSize: 17, color: C.text, marginBottom: 10 }}>What you’ll get</div>
                    {[
                      [Code2, 'Import Repositories', 'Choose projects from your authorized GitHub account.'],
                      [FileText, 'Preview READMEs', 'Let visitors explore your project documentation.'],
                      [Sparkles, 'Showcase Your Work', 'Present project details, tools, and repository activity.'],
                    ].map(([Icon, t, d]) => (
                      <div key={t} style={{ display: 'flex', gap: 14, padding: '12px 0', borderTop: `1px solid ${C.border}` }}>
                        <span style={{ width: 44, height: 44, flex: '0 0 auto', borderRadius: 14, background: '#EDE9FE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon size={20} color="#7C3AED" /></span>
                        <span><span style={{ display: 'block', fontWeight: 800, fontSize: 15, color: C.text }}>{t}</span>
                        <span style={{ display: 'block', fontSize: 13.5, color: C.textSec, marginTop: 2 }}>{d}</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {isOwnProfile && ghConn?.connected && (
                <div style={{ ...card, padding: 20, marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: C.text }}>Add a public project</h3>
                    <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: 1, padding: '5px 12px', borderRadius: 999, background: '#DCFCE7', color: '#15803D' }}>LINKED{ghConn.github_login ? ` · @${ghConn.github_login}` : ''}</span>
                  </div>
                  <p style={{ fontSize: 13.5, color: C.textSec, margin: '8px 0 0' }}>Pick a public repository — it appears below and on your public profile for everyone.</p>
                  {ghMsg && <p style={{ fontSize: 13.5, fontWeight: 700, color: '#7C3AED', margin: '10px 0 0' }}>{ghMsg}</p>}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
                    {ghRepos.filter(r => !r.private).map(r => {
                      const already = allProjects.some(pr => pr.repo_full_name === r.full_name);
                      return (
                        <div key={r.id} style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0, padding: '12px 14px', border: `1px solid ${C.border}`, borderRadius: 16 }}>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ display: 'block', fontWeight: 800, fontSize: 14.5, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.full_name}</span>
                            {r.description && <span style={{ display: 'block', fontSize: 13, color: C.textSec, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.description}</span>}
                          </span>
                          <button type="button" disabled={already || ghBusy === r.full_name} onClick={() => addRepo(r)}
                            style={{ flex: '0 0 auto', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 999, border: 'none', cursor: already ? 'default' : 'pointer', fontFamily: 'inherit', fontWeight: 800, fontSize: 13.5, background: already ? '#E5E7EB' : '#7C3AED', color: already ? '#6B7280' : '#fff' }}>
                            {already ? <><Check size={15} /> Added</> : ghBusy === r.full_name ? 'Adding…' : <><Plus size={15} /> Add</>}
                          </button>
                        </div>
                      );
                    })}
                    {!ghRepos.some(r => !r.private) && <p style={{ fontSize: 13.5, color: C.textMuted, margin: 0 }}>No public repositories found on the linked GitHub account.</p>}
                  </div>
                </div>
              )}
              {allProjects.length ? (
                <>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>{viewAllBtn('projects', allProjects.length, 4)}</div>
                <div className="fg-projects">
                  {visible('projects', allProjects, 4).map(pr => (
                    <div key={pr.short_id || pr.repo_full_name} style={{ ...card, overflow: 'hidden', minWidth: 0, maxWidth: '100%' }}>
                      {pr.cover_image_url && (
                        <img src={pr.cover_image_url} alt={pr.title || pr.repo_full_name} loading="lazy"
                          style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
                      )}
                      <div style={{ padding: 16, minWidth: 0 }}>
                        <div title={pr.title || pr.repo_full_name} style={{ fontWeight: 900, fontSize: 16, color: C.text, overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{pr.title || pr.repo_full_name}</div>
                        {pr.repo_full_name && <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pr.repo_full_name}</div>}
                        {pr.description && <p style={{ fontSize: 13.5, color: C.textSec, lineHeight: 1.5, margin: '8px 0 0', overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' }}>{pr.description}</p>}
                        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 12, fontSize: 12.5, color: C.textMuted }}>
                          {pr.repo_language && <span>{pr.repo_language}</span>}
                          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Star size={14} /> {fmtCount(pr.stars_count)}</span>
                          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><GitFork size={14} /> {fmtCount(pr.forks_count)}</span>
                        </div>
                        {Array.isArray(pr.topics) && pr.topics.length > 0 && (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                            {pr.topics.slice(0, 5).map(t => (
                              <span key={t} style={{ fontSize: 11.5, fontWeight: 700, padding: '3px 10px', borderRadius: 999, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', color: '#7C3AED' }}>{t}</span>
                            ))}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap', minWidth: 0 }}>
                          {pr.repo_full_name && (
                            <a href={`https://github.com/${pr.repo_full_name}`} target="_blank" rel="noopener noreferrer" style={chip}>
                              GitHub <ExternalLink size={13} />
                            </a>
                          )}
                          {pr.homepage_url && (
                            <a href={pr.homepage_url} target="_blank" rel="noopener noreferrer" style={chip}>
                              Live <ExternalLink size={13} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                </>
              ) : projectPosts.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {visible('projects', projectPosts, 4).map(p => listRow(p, 'deep'))}
                </div>
              ) : empty('No public projects yet', isOwnProfile ? 'Connect GitHub above and add a public repository — it will appear here for everyone.' : 'Projects this creator chooses to share publicly will appear here.')}
            </>)}

            {activeTab === 'Education' && (
              <>
                {userEducation.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {userEducation.map((edu, i) => (
                      <div key={i} style={{ ...card, padding: 20 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: C.text }}>Education</h3>
                          <span style={{ fontSize: 12, fontWeight: 800, padding: '5px 12px', borderRadius: 999, background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', color: '#7C3AED' }}>Academic</span>
                        </div>
                        <div style={{ display: 'flex', gap: 16, marginTop: 16, minWidth: 0 }}>
                          <div style={{ width: 56, height: 56, borderRadius: 16, flexShrink: 0, background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <GraduationCap size={28} color="#8B3DFF" />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 900, fontSize: 17, color: C.text, overflowWrap: 'anywhere' }}>{edu.degree}</div>
                            {edu.school && <div style={{ fontSize: 14.5, color: C.textSec, marginTop: 4, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{edu.school}</div>}
                            {edu.specialization && (
                              <span style={{ display: 'inline-block', marginTop: 10, fontSize: 13, fontWeight: 800, padding: '6px 14px', borderRadius: 999, background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', color: '#7C3AED' }}>
                                {edu.specialization}
                              </span>
                            )}
                            {edu.period && <div style={{ fontSize: 13.5, color: C.textMuted, marginTop: 10 }}>{edu.period}</div>}
                            {edu.grade && <div style={{ fontSize: 13.5, color: C.textMuted, marginTop: 4 }}>{edu.grade}</div>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : empty('No education details yet', 'Academic history will appear here.', GraduationCap)}

                {userCerts.length > 0 && (
                  <>
                    {sectionHead('Certifications', 'certs', userCerts.length, 4)}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {visible('certs', userCerts, 4).map((cert, i) => (
                        <div key={i} style={{ ...card, padding: 16, display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', minWidth: 0 }}>
                          <div>
                            <div style={{ fontWeight: 800, color: C.text, overflowWrap: 'anywhere' }}>{cert.title}</div>
                            <div style={{ fontSize: 13, color: C.textMuted, marginTop: 3 }}>
                              {[cert.issuer, cert.date].filter(Boolean).join(' · ')}
                            </div>
                          </div>
                          {cert.url && (
                            <a href={cert.url} target="_blank" rel="noopener noreferrer" style={chip}>Verify <ExternalLink size={13} /></a>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {activeTab === 'About' && (
              <div className="fg-about">
                <div style={{ ...card, padding: 20 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 900, color: C.text, borderLeft: '4px solid #8B3DFF', paddingLeft: 10 }}>Bio</h3>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: C.textSec, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                    {user.bio || 'No bio provided.'}
                  </p>
                </div>
                <div style={{ ...card, padding: 20 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 900, color: C.text, borderLeft: '4px solid #8B3DFF', paddingLeft: 10 }}>Details</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14.5, color: C.textSec }}>
                    {user.location && <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><MapPin size={16} /> {user.location}</span>}
                    {joined && <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><CalendarDays size={16} /> Joined {joined}</span>}
                    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <Briefcase size={16} /> {user.account_type === 'professional' ? 'Professional Account' : 'Personal Account'}
                    </span>
                  </div>
                </div>
                <div style={{ ...card, padding: 20 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 900, color: C.text, borderLeft: '4px solid #8B3DFF', paddingLeft: 10 }}>Skills</h3>
                  {userSkills.length ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {userSkills.map((s, i) => (
                        <span key={s.name + i} style={{ padding: '7px 16px', borderRadius: 999, fontSize: 13.5, fontWeight: 700, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', color: '#7C3AED' }}>{s.name}</span>
                      ))}
                    </div>
                  ) : <span style={{ fontSize: 14, color: C.textMuted }}>No skills listed yet.</span>}
                </div>
                <div style={{ ...card, padding: 20 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 900, color: C.text, borderLeft: '4px solid #8B3DFF', paddingLeft: 10 }}>Connect</h3>
                  {links.length ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {links.slice(0, 2).map(l => (
                        <a key={l.platform} href={l.url} target="_blank" rel="noopener noreferrer" title={l.url} aria-label={`${l.name}: ${l.label}`}
                          style={{ ...chip, justifyContent: 'space-between', padding: '12px 16px', borderRadius: 14, minWidth: 0, overflow: 'hidden' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                            <BrandIcon platform={l.platform} size={18} isDark={isDark} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{l.label}</span>
                          </span>
                          <ChevronRight size={16} />
                        </a>
                      ))}
                      {links.length > 2 && (
                        <button type="button" aria-haspopup="dialog" onClick={() => setLinksSheetOpen(true)}
                          style={{ ...chip, justifyContent: 'center', padding: '10px 16px', borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 800, color: '#8B3DFF', width: '100%' }}>
                          {`More (${links.length - 2}) ↓`}
                        </button>
                      )}
                    </div>
                  ) : <span style={{ fontSize: 14, color: C.textMuted }}>No links added yet.</span>}
                </div>
                {isOwnProfile && (
                  <button type="button" onClick={() => navigate('/settings?section=security')}
                    style={{ ...card, padding: 20, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', display: 'flex', gap: 14, alignItems: 'center', width: '100%' }}>
                    <span style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, background: isDark ? 'rgba(34,197,94,0.14)' : '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ShieldCheck size={24} color="#16A34A" />
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 900, fontSize: 15.5, color: C.text, overflowWrap: 'anywhere' }}>Two-factor authentication (2FA)</span>
                      <span style={{ display: 'block', fontSize: 13, color: C.textMuted, marginTop: 3 }}>
                        Manage TOTP, recovery codes and security events in Settings.
                      </span>
                    </span>
                    <ChevronRight size={18} color={C.textMuted} />
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)}
            user={user} postsCount={feedPosts.length} isVerified={isVerified} navigate={navigate} />
        </Suspense>
      )}
      {cw && (
        <ContentWindow cw={cw} user={user} isOwnProfile={isOwnProfile} C={C} isDark={isDark}
          overrides={contentOverrides} deletedIds={deletedIds}
          onEditItem={handleEditItem} onDeleteItem={handleDeleteItem}
          onClose={() => setCw(null)} navigate={navigate} />
      )}
      {editTarget && (
        <ContentEditSheet kind={editTarget.kind} item={editTarget.item} C={C} isDark={isDark}
          onClose={() => setEditTarget(null)} onSaved={handleSavedItem} />
      )}
      {linksSheetOpen && (
        <LinksSheet links={links} user={user} C={C} isDark={isDark}
          onClose={() => setLinksSheetOpen(false)} />
      )}
    </div>
  );
}
