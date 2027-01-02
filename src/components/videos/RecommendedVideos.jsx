// frontend/src/components/videos/RecommendedVideos.jsx
// Conditionally renders Vertical List for Long Videos and Horizontal Scroll Row for Shorts.

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { DARK as D, LIGHT as L } from '../../styles/tokens';
import VideoCard from './VideoCard';
import api from '../../api/axios';
import { getGraphQLRecommendedVideos, getGraphQLShorts } from '../../api/graphql';

function useT() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const base = isDark ? D : L;
  return {
    isDark,
    bg:     isDark ? D.card       : L.surface,
    s2:     isDark ? '#141720'    : '#ECEEF2',
    border: isDark ? D.cardBorder : 'rgba(0,0,0,0.08)',
    text:   base.txt,
    sub:    base.txt2,
    muted:  base.txt3,
    purple: base.accent,
  };
}

export default function RecommendedVideos({ currentVideoId, category, isMobile = false, variant = 'rail' }) {
  const isGrid = variant === 'grid';
  const quickRailRef = useRef(null);
  const scrollQuick = (dir) => {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    quickRailRef.current?.scrollBy({ left: dir * 360, behavior: reduce ? 'auto' : 'smooth' });
  };
  const t = useT();
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        const [recList, shortsResult] = await Promise.all([
          getGraphQLRecommendedVideos({ videoId: currentVideoId, category, limit: 12 }),
          getGraphQLShorts({ first: 8 }),
        ]);
        if (cancelled) return;
        setVideos(recList || []);
        setShorts(shortsResult.videos || []);
      } catch (err) {
        if (cancelled) return;
        console.warn('[RecommendedVideos GraphQL] Falling back to REST:', err?.message);
        const params = { limit: 12 };
        if (currentVideoId) params.videoId = currentVideoId;
        if (category)       params.category = category;

        Promise.allSettled([
          api.get('/videos/recommended', { params }),
          api.get('/videos/shorts', { params: { limit: 8 } }),
        ]).then(([recRes, shortsRes]) => {
          if (cancelled) return;
          if (recRes.status === 'fulfilled') {
            setVideos(recRes.value.data?.videos || []);
          }
          if (shortsRes.status === 'fulfilled') {
            setShorts(shortsRes.value.data?.videos || []);
          }
        }).finally(() => {
          if (!cancelled) setLoading(false);
        });
        return;
      }
      if (!cancelled) setLoading(false);
    };

    loadData();
    return () => { cancelled = true; };
  }, [currentVideoId, category]);

  const longVideos = videos.filter(v => (v.content_type !== 'short' && !v.is_short && v.type !== 'short' && v.id !== currentVideoId));
  const shortVideos = [
    ...videos.filter(v => (v.content_type === 'short' || v.is_short || v.type === 'short')),
    ...shorts
  ].filter((v, idx, arr) => arr.findIndex(x => x.id === v.id) === idx && v.id !== currentVideoId);

  if (!loading && !longVideos.length && !shortVideos.length) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
      {isGrid && <style>{`.vd-rec-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.vd-quick-card:focus-visible,.vd-quick-arrow:focus-visible,.vd-quick-rail:focus-visible{outline:2px solid currentColor;outline-offset:2px}@media(max-width:768px){.vd-rec-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.vd-quick-card{width:128px!important}.vd-quick-thumb{width:128px!important;height:192px!important}}@media(prefers-reduced-motion:reduce){.vd-quick-rail{scroll-behavior:auto!important}}`}</style>}
      {/* ── 1. Recommended grid (first in DOM + visual order) (Vertical List: video.type === 'long') ── */}
      {(loading || longVideos.length > 0) && (
        <div style={{
          
          background: isGrid || isMobile ? 'transparent' : t.bg,
          border: isGrid || isMobile ? 'none' : `1px solid ${t.border}`,
          borderRadius: 16,
          overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{
            padding: isGrid ? '8px 0 10px' : isMobile ? '8px 0 10px' : '14px 16px 10px',
            borderBottom: isGrid || isMobile ? 'none' : `1px solid ${t.border}`,
          }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Clash Display',sans-serif", letterSpacing: '-0.01em' }}>
              {isGrid ? 'Recommended' : 'Up Next'}
            </span>
          </div>

          {/* Vertical List: Each card is full-width with horizontal thumbnail on left, title/author on right */}
          <div className={isGrid ? 'vd-rec-grid' : undefined} style={isGrid ? { width: '100%' } : {
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            padding: isMobile ? 0 : '8px 12px',
            width: '100%',
          }}>
            {loading && !longVideos.length
              ? Array.from({ length: isGrid ? 6 : 4 }).map((_, i) => isGrid ? (
                  <div key={i}><div className="skeleton" style={{ width: '100%', aspectRatio: '16/9', borderRadius: 12 }} /><div className="skeleton" style={{ height: 12, width: '85%', marginTop: 8 }} /><div className="skeleton" style={{ height: 10, width: '55%', marginTop: 6 }} /></div>
                ) : (
                  <div key={i} style={{ padding: '8px 0', display: 'flex', gap: 12, width: '100%' }}>
                    <div className="skeleton" style={{ width: 140, height: 80, borderRadius: 10, flexShrink: 0 }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 4 }}>
                      <div className="skeleton" style={{ height: 12, width: '90%' }} />
                      <div className="skeleton" style={{ height: 10, width: '60%' }} />
                      <div className="skeleton" style={{ height: 9,  width: '40%' }} />
                    </div>
                  </div>
                ))
              : longVideos.map(v => (
                  <VideoCard key={v.id} video={v} horizontal={!isGrid} />
                ))
            }
          </div>
        </div>
      )}
      {/* ── 2. Quick Bites rail (after Recommended in DOM + visual order) (Horizontal Scrolling Row: video.type === 'short') ── */}
      {(loading || shortVideos.length > 0) && (
        <div style={{
          
          background: isGrid || isMobile ? 'transparent' : t.bg,
          border: isGrid || isMobile ? 'none' : `1px solid ${t.border}`,
          borderRadius: 16,
          padding: isGrid ? 0 : isMobile ? '4px 0 0' : '14px 16px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
            <span style={{ color: '#EF4444', fontSize: 16 }}>⚡</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Clash Display',sans-serif", letterSpacing: '-0.01em', flex: 1 }}>
              {isGrid ? 'Quick Bites' : 'Shorts'}
            </span>
            {isGrid && (<>
              <button type="button" className="vd-quick-arrow" aria-label="Scroll Quick Bites left" onClick={() => scrollQuick(-1)} style={{ width: 44, height: 44, borderRadius: 99, border: `1px solid ${t.border}`, background: t.bg, color: t.text, cursor: 'pointer' }}>‹</button>
              <button type="button" className="vd-quick-arrow" aria-label="Scroll Quick Bites right" onClick={() => scrollQuick(1)} style={{ width: 44, height: 44, borderRadius: 99, border: `1px solid ${t.border}`, background: t.bg, color: t.text, cursor: 'pointer' }}>›</button>
            </>)}
          </div>

          <div ref={quickRailRef} className={isGrid ? 'vd-quick-rail' : undefined} role={isGrid ? 'region' : undefined} aria-label={isGrid ? 'Quick Bites' : undefined} tabIndex={isGrid ? 0 : undefined} style={{
            display: 'flex',
            overflowX: 'auto',
            scrollSnapType: isGrid ? 'x mandatory' : undefined,
            gap: '1rem',
            paddingBottom: 10,
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch',
          }}>
            {loading && !shortVideos.length
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ flexShrink: 0, width: 160, height: 260, borderRadius: 12 }} />
                ))
              : shortVideos.map(v => (
                  <button
                    type="button"
                    key={v.id}
                    className={isGrid ? 'vd-quick-card' : undefined}
                    aria-label={v.title ? `Watch Quick Bite: ${v.title}` : 'Watch Quick Bite'}
                    onClick={() => navigate(`/shorts/${v.id}`)}
                    style={{
                      flexShrink: 0,
                      width: 160,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      scrollSnapAlign: isGrid ? 'start' : undefined,
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      margin: 0,
                      textAlign: 'left',
                      font: 'inherit',
                      color: 'inherit',
                      borderRadius: 12,
                    }}
                  >
                    {/* Vertical thumbnail container */}
                    <div className={isGrid ? 'vd-quick-thumb' : undefined} style={{
                      position: 'relative',
                      width: 160,
                      height: 240,
                      borderRadius: 12,
                      overflow: 'hidden',
                      background: '#0a0a0a',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                    }}>
                      <img
                        src={v.thumbnail_url}
                        alt=""
                        loading="lazy"
                        onError={(e) => { e.currentTarget.style.opacity = '0'; }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(transparent 50%, rgba(0,0,0,0.85) 100%)',
                      }} />
                      {v.duration_formatted && (
                        <span style={{
                          position: 'absolute', bottom: 8, right: 8,
                          background: 'rgba(0,0,0,0.8)', color: '#fff',
                          fontSize: 10, fontWeight: 700, padding: '2px 6px',
                          borderRadius: 4, fontFamily: "'JetBrains Mono',monospace",
                        }}>
                          {v.duration_formatted}
                        </span>
                      )}
                    </div>

                    {/* Title and views below thumbnail */}
                    <div style={{ padding: '0 2px' }}>
                      <div style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: t.text,
                        lineHeight: 1.35,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        fontFamily: "'Geist',sans-serif",
                        wordBreak: 'break-word',
                      }}>
                        {v.title}
                      </div>
                      <div style={{ fontSize: 11, color: t.muted, marginTop: 4, fontFamily: "'JetBrains Mono',monospace" }}>
                        {v.views_formatted || `${v.views || 0} views`}
                      </div>
                    </div>
                  </button>
                ))
            }
          </div>
        </div>
      )}

    </div>
  );
}
