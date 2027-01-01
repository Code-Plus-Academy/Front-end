// frontend/src/components/videos/VideoShortsRow.jsx
// Shorts → tap card → fullscreen vertical reel player (YT Shorts / Instagram style)
// Swipe up/down or arrow buttons to navigate between shorts.
// Long videos remain in the 16:9 grid below.

import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { DARK as D, LIGHT as L } from '../../styles/tokens';
import api from '../../api/axios';
import { getGraphQLShorts, getGraphQLVideos } from '../../api/graphql';
import VideoCard from './VideoCard';
import { columnsFor, gridStyle, contentWidthFor } from '../../utils/responsiveGrid';

function useT() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const base = isDark ? D : L;
  return { isDark, text: base.txt, sub: base.txt2, muted: base.txt3, purple: base.accent, border: isDark ? D.cardBorder : 'rgba(0,0,0,0.08)' };
}

const CARD_GRADS = [
  'linear-gradient(145deg,#1a0060,#0a0030)',
  'linear-gradient(145deg,#002a38,#001520)',
  'linear-gradient(145deg,#2a0018,#180008)',
  'linear-gradient(145deg,#0a1a4a,#1a0a4a)',
  'linear-gradient(145deg,#1a1060,#0a0830)',
  'linear-gradient(145deg,#3a0018,#180008)',
];

const CATEGORY_COLORS = {
  'AI & ML': '#8A2BFF', 'Web Dev': '#0891B2', 'Blockchain': '#F59E0B',
  'Cybersecurity': '#EF4444', 'System Design': '#10B981', 'GATE CS': '#3B82F6',
};
function catColor(cat) { return CATEGORY_COLORS[cat] || '#8A2BFF'; }

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}


// ── Short portrait card ────────────────────────────────────────────────────────
export function ShortCard({ v, i, onClick, fluid = false }) {
  const [hov, setHov] = useState(false);
  const color = catColor(v.category);
  return (
    <div
      className="short-card-item"
      onClick={() => onClick(v)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: v.thumbnail_url ? '#0a0a0a' : CARD_GRADS[i % CARD_GRADS.length],
        border: `1px solid ${hov ? color + '66' : 'rgba(255,255,255,0.06)'}`,
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
        padding: 14, cursor: 'pointer', position: 'relative', overflow: 'hidden',
        boxShadow: hov ? `0 8px 24px rgba(0,0,0,0.5), 0 0 20px ${color}30` : '0 4px 16px rgba(0,0,0,0.35)',
        transform: hov ? 'translateY(-4px) scale(1.02)' : 'none',
        ...(fluid ? { width: '100%', height: 'auto', aspectRatio: '9/16' } : {}),
        transition: 'all 0.22s ease',
      }}
    >
      {v.thumbnail_url && (
        <img src={v.thumbnail_url} alt={v.title}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      )}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '55%', background: 'linear-gradient(transparent, rgba(0,0,0,0.82))' }} />
      {/* Play icon on hover */}
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        opacity: hov ? 1 : 0, transition: 'opacity 0.18s', pointerEvents: 'none',
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          background: 'rgba(0,0,0,0.6)', border: `2px solid ${color}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 0 14px ${color}70`,
        }}>
          <span style={{ color: '#fff', fontSize: 13, marginLeft: 3 }}>▶</span>
        </div>
      </div>
      <div style={{ position: 'relative' }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', lineHeight: 1.25, marginBottom: 2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {v.title}
        </div>
      </div>
    </div>
  );
}

// ── Section header ─────────────────────────────────────────────────────────────
function SectionHeader({ emoji, icon, label, badge, onSeeAll, t }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontFamily: "'Clash Display',sans-serif", fontSize: 22, fontWeight: 800, color: t.text, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 8 }}>
          {icon ? (
            <img 
              src={icon} 
              alt="" 
              style={{ 
                width: 34, 
                height: 34, 
                objectFit: 'contain', 
                flexShrink: 0, 
                display: 'inline-block',
                filter: 'drop-shadow(0 2px 6px rgba(138, 43, 255, 0.22))'
              }} 
            />
          ) : emoji ? (
            <span>{emoji}</span>
          ) : null}
          <span>{label}</span>
        </span>
      </div>
      <span onClick={onSeeAll} style={{ fontSize: 11, color: t.purple, cursor: 'pointer', fontFamily: "'JetBrains Mono',monospace", fontWeight: 600 }}>
        •••
      </span>
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────
export default function VideoShortsRow({ limit = 8, variant = 'all' }) {
  const t = useT();
  const navigate = useNavigate();
  const scrollRef = useRef(null);
  const [shorts, setShorts]           = useState([]);
  const [longs, setLongs]             = useState([]);
  const [loading, setLoading]         = useState(true);
  // Infinite scroll (founder 2026-12-27): cursor pagination, dedupe by id
  const [cursor, setCursor]           = useState(null);
  const [hasMore, setHasMore]         = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);
  const sentinelRef = useRef(null);
  const [fetchError, setFetchError]   = useState(false);
  const [winW, setWinW] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1024));
  useEffect(() => {
    const h = () => setWinW(window.innerWidth);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);
  const contentW = contentWidthFor(winW);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError(false);

    let shortsErr = false;
    let longsErr  = false;

    const promises = [];
    if (variant === 'all' || variant === 'short') {
      promises.push(
        getGraphQLShorts({ first: limit })
          .then(res => ({ type: 'short', data: res.videos || [], cursor: res.cursor || null, hasMore: !!res.hasMore }))
          .catch(err => {
            console.warn('[VideoShortsRow GraphQL] Shorts falling back to REST:', err?.message);
            return api.get('/videos/shorts', { params: { limit, offset: 0 } })
              .then(res => ({ type: 'short', data: res.data.videos || [] }))
              .catch(() => { shortsErr = true; return { type: 'short', data: [] }; });
          })
      );
    }
    if (variant === 'all' || variant === 'long') {
      promises.push(
        getGraphQLVideos({ filter: { contentType: 'long' }, first: limit })
          .then(res => ({ type: 'long', data: res.videos || [], cursor: res.cursor || null, hasMore: !!res.hasMore }))
          .catch(err => {
            console.warn('[VideoShortsRow GraphQL] Longs falling back to REST:', err?.message);
            return api.get('/videos', { params: { limit, offset: 0, content_type: 'long' } })
              .then(res => ({ type: 'long', data: res.data.videos || [] }))
              .catch(() => { longsErr = true; return { type: 'long', data: [] }; });
          })
      );
    }

    Promise.all(promises).then((results) => {
      if (!cancelled) {
        results.forEach(res => {
          if (res.type === 'short') setShorts(res.data || []);
          if (res.type === 'long') setLongs(res.data || []);
          if ((variant === 'long' && res.type === 'long') || (variant === 'short' && res.type === 'short')) {
            setCursor(res.cursor || null); setHasMore(!!res.hasMore);
          }
        });
        // Only fall back to mock if BOTH calls errored (if all), or the specific one errored
        if (variant === 'all') setFetchError(shortsErr && longsErr);
        else if (variant === 'short') setFetchError(shortsErr);
        else if (variant === 'long') setFetchError(longsErr);
      }
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [limit, variant]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore || !cursor) return;
    if (variant !== 'long' && variant !== 'short') return;
    loadingMoreRef.current = true; setLoadingMore(true);
    try {
      const res = variant === 'long'
        ? await getGraphQLVideos({ filter: { contentType: 'long' }, first: limit, after: cursor })
        : await getGraphQLShorts({ first: limit, after: cursor });
      const next = res.videos || [];
      const append = prev => { const seen = new Set(prev.map(v => String(v.id))); return [...prev, ...next.filter(v => !seen.has(String(v.id)))]; };
      if (variant === 'long') setLongs(append); else setShorts(append);
      setCursor(res.cursor || null); setHasMore(!!res.hasMore && next.length > 0);
    } catch { setHasMore(false); }
    finally { loadingMoreRef.current = false; setLoadingMore(false); }
  }, [cursor, hasMore, limit, variant]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const obs = new IntersectionObserver(e => { if (e[0].isIntersecting) loadMore(); }, { rootMargin: '600px' });
    obs.observe(el); return () => obs.disconnect();
  }, [loadMore, hasMore]);

  const finalShorts = shorts;
  const finalLongs  = longs;

  const handleShortClick = (v) => {
    if (!String(v.id).startsWith('m')) {
      const targetIndex = finalShorts.findIndex(item => String(item.id) === String(v.id));
      navigate(`/shorts/${v.id}`, {
        state: {
          shorts: finalShorts,
          startIndex: targetIndex >= 0 ? targetIndex : 0,
        }
      });
    }
  };

  return (
    <div style={{ marginBottom: 8 }}>
      <style>{`
        .shorts-row-container {
          display: flex;
          gap: 10px;
          overflow-x: auto;
        }
        .short-card-item {
          flex-shrink: 0;
          width: 210px;
          height: 373px;
          border-radius: 20px;
        }
        .shorts-grid-container .short-card-item {
          width: 100%;
          height: auto;
          aspect-ratio: 9/16;
          flex-shrink: 1;
        }
        @media (max-width: 768px) {
          .shorts-row-container {
            display: grid !important;
            grid-template-columns: 1fr 1fr;
            overflow-x: hidden !important;
            margin-left: 0 !important;
            margin-right: 0 !important;
            padding-left: 0 !important;
            padding-right: 0 !important;
            gap: 12px !important;
          }
          .short-card-item {
            width: 100% !important;
            height: auto !important;
            aspect-ratio: 9/16;
            flex-shrink: 1;
          }
          .shorts-row-container.is-row .short-card-item:nth-child(n+5) {
            display: none !important;
          }
        }
      `}</style>

      {/* ── LONG VIDEOS: Traditional 16:9 grid ──────────────────────────── */}
      {(variant === 'all' || variant === 'long') && (loading || finalLongs.length > 0) && (
        <div style={{ marginBottom: variant === 'long' ? 0 : 24 }}>

          {loading ? (
            <div style={gridStyle(contentW, 'wide')}>
              {Array.from({ length: columnsFor(contentW, 'wide') * 2 }).map((_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '16/9', borderRadius: 12 }} />)}
            </div>
          ) : (
            <>
            <div style={gridStyle(contentW, 'wide')}>
              {finalLongs.map(v => <VideoCard key={v.id} video={v} />)}
              {loadingMore && Array.from({ length: columnsFor(contentW, 'wide') }).map((_, i) => <div key={'sk'+i} className="skeleton" style={{ aspectRatio: '16/9', borderRadius: 12 }} />)}
            </div>
            {hasMore && <div ref={sentinelRef} style={{ height: 40 }} />}
            {!hasMore && finalLongs.length > 0 && <div style={{ padding: '20px 0', textAlign: 'center', color: t.muted, fontSize: 13 }}>सगळे Deep Bites पाहिले</div>}
            </>
          )}
        </div>
      )}

      {/* ── SHORT VIDEOS: Horizontal scroll portrait cards ───────────────── */}
      {(variant === 'all' || variant === 'short') && (loading || finalShorts.length > 0) && (
        <div style={{ marginBottom: 14 }}>
          {variant === 'all' && <SectionHeader icon="/assets/quick-bites-icon.webp" label="Quick Bites" onSeeAll={() => navigate('/shorts')} t={t} />}
          <div
            ref={scrollRef}
            className={variant === 'all' ? 'shorts-row-container is-row' : 'shorts-grid-container'}
            style={variant === 'all' ? {
              paddingBottom: 4,
              marginLeft: -18, marginRight: -18,
              paddingLeft: 18, paddingRight: 18,
              scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch',
            } : gridStyle(contentW, 'short')}
          >
            {loading
              ? Array.from({ length: variant === 'short' ? limit : 5 }).map((_, i) => (
                  <div key={i} className="skeleton short-card-item" />
                ))
              : finalShorts.map((v, i) => (
                  <ShortCard key={v.id} v={v} i={i} onClick={handleShortClick} />
                ))
            }
          </div>
        </div>
      )}
    </div>
  );
}
