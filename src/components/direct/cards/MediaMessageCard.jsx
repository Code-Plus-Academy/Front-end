'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Play, X, ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { normalizeMediaItems, collageLayout, formatDuration } from '../../../lib/chatMediaLayout';

// Chat media bubble: collage 1/2/3/4/5+ (+N overlay), video thumb+play+
// duration, HD badge, caption inside bubble, lightbox index nav.
// Reference: founder WhatsApp screenshots 2026-12-31, layout only.
// See docs/chat-media-rendering.md.
const badge = { background: 'rgba(0,0,0,0.62)', color: '#fff', fontSize: 10.5, fontWeight: 700, padding: '1px 5px', borderRadius: 4, lineHeight: 1.5 };

export default function MediaMessageCard({ attachment, isMine }) {
  const items = normalizeMediaItems(attachment);
  const [lightbox, setLightbox] = useState(-1);
  const [errors, setErrors] = useState({});
  const caption = attachment?.caption;
  const step = useCallback((d) => setLightbox((i) => (i < 0 ? i : (i + d + items.length) % items.length)), [items.length]);
  useEffect(() => {
    if (lightbox < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(-1);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, step]);
  if (!items.length) return null;
  const layout = collageLayout(items.length);
  const single = items.length === 1 ? items[0] : null;
  const aspect = layout.aspect || (single?.width && single?.height ? `${single.width} / ${single.height}` : '4 / 3');
  const current = lightbox >= 0 ? items[lightbox] : null;

  return (
    <>
      <div style={{ maxWidth: 360, width: '100%', borderRadius: 16, overflow: 'hidden', padding: 3, boxSizing: 'border-box', backgroundColor: isMine ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ display: 'grid', gap: 2, borderRadius: 13, overflow: 'hidden', gridTemplateColumns: `repeat(${layout.columns || 2},1fr)`, gridTemplateRows: `repeat(${layout.rows || 2},1fr)`, aspectRatio: aspect, maxHeight: 380 }}>
          {layout.cells.map(({ index, span, overlay }) => {
            const item = items[index]; const dur = formatDuration(item.duration);
            return (
              <button key={index} type="button" onClick={() => setLightbox(index)}
                aria-label={item.type === 'video' ? `Play video ${index + 1}` : `Open photo ${index + 1} of ${items.length}`}
                style={{ position: 'relative', padding: 0, border: 'none', cursor: 'pointer', overflow: 'hidden', background: 'rgba(15,23,42,0.55)', minHeight: 0, ...(span ? { gridArea: span } : {}) }}>
                {errors[index] ? (
                  <span style={{ display: 'flex', width: '100%', height: '100%', minHeight: 90, alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}><ImageOff size={22} /></span>
                ) : item.type === 'video' && !item.thumbnail ? (
                  <video src={item.url} preload="metadata" playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                ) : (
                  <img src={item.thumbnail || item.url} alt={caption || 'Photo'} loading="lazy"
                    onError={() => setErrors((e) => ({ ...e, [index]: true }))}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                )}
                {item.type === 'video' && (
                  <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.22)' }}>
                    <span style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(0,0,0,0.62)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Play size={19} fill="#fff" color="#fff" style={{ marginLeft: 2 }} />
                    </span>
                  </span>
                )}
                {(dur || item.hd) && (
                  <span style={{ position: 'absolute', left: 6, bottom: 6, display: 'flex', gap: 4 }}>
                    {item.hd && <span style={badge}>HD</span>}{dur && <span style={badge}>{dur}</span>}
                  </span>
                )}
                {overlay && <span style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.48)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 700 }}>{overlay}</span>}
              </button>
            );
          })}
        </div>
        {caption && <div style={{ padding: '7px 8px 4px', fontSize: 13.5, lineHeight: 1.5, color: isMine ? '#fff' : '#e2e8f0', wordBreak: 'break-word' }}>{caption}</div>}
      </div>
      {current && (
        <div role="dialog" aria-modal="true" aria-label="Media viewer" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md" onClick={() => setLightbox(-1)}>
          <button type="button" aria-label="Close" onClick={() => setLightbox(-1)} className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"><X size={20} /></button>
          {items.length > 1 && (<>
            <button type="button" aria-label="Previous" onClick={(e) => { e.stopPropagation(); step(-1); }} className="absolute left-3 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"><ChevronLeft size={22} /></button>
            <button type="button" aria-label="Next" onClick={(e) => { e.stopPropagation(); step(1); }} className="absolute right-3 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"><ChevronRight size={22} /></button>
            <span className="absolute top-5 left-5 text-white/85 text-sm">{lightbox + 1} / {items.length}</span>
          </>)}
          {current.type === 'video'
            ? <video key={current.url} src={current.url} controls autoPlay playsInline className="max-h-[90vh] max-w-[92vw] rounded-2xl" onClick={(e) => e.stopPropagation()} />
            : <img src={current.url} alt={caption || 'Enlarged photo'} className="max-h-[90vh] max-w-[92vw] object-contain rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()} />}
          {caption && <p className="absolute bottom-5 left-0 right-0 text-center text-white/90 text-sm px-6">{caption}</p>}
        </div>
      )}
    </>
  );
}
