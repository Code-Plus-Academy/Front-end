'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Check, Maximize2, X, ChevronLeft, ChevronRight, WrapText } from 'lucide-react';
import { detectLanguage } from './CodeSnippetCard';
import { tokenizeCodeLine } from '../../lib/codeSlides';

const MONO = "'JetBrains Mono','Fira Code',SFMono-Regular,Menlo,Consolas,monospace";
const COLORS = { comment: '#64748b', string: '#34d399', number: '#f59e0b', keyword: '#38bdf8', plain: '#e2e8f0' };

function useCopy(code, onCopy, language) {
  const [copied, setCopied] = useState(false);
  const copy = async (e) => {
    e?.stopPropagation();
    try { await navigator.clipboard?.writeText(code); } catch (_) {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    try { onCopy?.({ language, lineCount: code.split('\n').length }); } catch (_) {}
  };
  return [copied, copy];
}

function CodeLines({ code, fontSize = 12, wrap = false, maxLines = null }) {
  const lines = useMemo(() => code.split('\n'), [code]);
  const shown = maxLines ? lines.slice(0, maxLines) : lines;
  const tokenized = useMemo(() => shown.map(tokenizeCodeLine), [shown]);
  return (
    <div style={{ display: 'flex', fontFamily: MONO, fontSize, lineHeight: 1.55 }}>
      <div aria-hidden="true" style={{ textAlign: 'right', padding: '12px 8px 12px 12px', color: '#475569', userSelect: 'none', flexShrink: 0 }}>
        {shown.map((_, i) => <div key={i}>{i + 1}</div>)}
      </div>
      <pre style={{ margin: 0, padding: '12px 14px 12px 4px', flex: 1, minWidth: 0, whiteSpace: wrap ? 'pre-wrap' : 'pre', wordBreak: wrap ? 'break-word' : 'normal', overflowX: wrap ? 'hidden' : 'visible' }}>
        <code>{tokenized.map((toks, i) => (
          <div key={i}>{toks.length ? toks.map((t, j) => <span key={j} style={{ color: COLORS[t.type], fontStyle: t.type === 'comment' ? 'italic' : 'normal' }}>{t.text}</span>) : ' '}</div>
        ))}</code>
      </pre>
    </div>
  );
}

const btn = { display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 32, padding: '4px 10px', borderRadius: 8, background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.14)', color: '#cbd5e1', fontSize: 11, fontWeight: 600, cursor: 'pointer', position: 'relative', zIndex: 45 };

export default function CodeSlide({ snippet, onExpand, onCopy }) {
  const code = snippet?.code || '';
  const language = snippet?.language || detectLanguage(code);
  const [copied, copy] = useCopy(code, onCopy, language);
  const lineCount = code ? code.split('\n').length : 0;
  if (!code.trim()) return <div style={{ color: '#94a3b8', padding: 24 }}>Code unavailable</div>;
  return (
    <div style={{ width: '100%', height: '100%', background: '#070c18', display: 'flex', flexDirection: 'column', overflow: 'hidden', textAlign: 'left' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '8px 12px', background: '#0b1324', borderBottom: '1px solid #1e293b', flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', minWidth: 0 }}>
          <span style={{ color: '#00dbe9', fontWeight: 800, fontSize: 12 }}>&gt;_</span>
          <span style={{ color: '#94a3b8', fontSize: 11, fontWeight: 700, textTransform: 'lowercase' }}>{language}</span>
          {snippet?.title && <span style={{ color: '#64748b', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>• {snippet.title}</span>}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" style={btn} onClick={copy} aria-label="Copy code">{copied ? <Check size={12} /> : <Copy size={12} />}{copied ? 'Copied' : 'Copy'}</button>
          <button type="button" style={btn} onClick={(e) => { e.stopPropagation(); onExpand?.(); }} aria-label="Open full screen code viewer"><Maximize2 size={12} />Expand</button>
        </div>
      </div>
      <div role="button" tabIndex={0} aria-label={`View full code, ${lineCount} lines`}
        onClick={(e) => { e.stopPropagation(); onExpand?.(); }}
        onKeyDown={(e) => { if (e.key === 'Enter') onExpand?.(); }}
        style={{ position: 'relative', flex: 1, overflow: 'hidden', cursor: 'pointer' }}>
        <CodeLines code={code} maxLines={22} />
        {lineCount > 22 && (
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '28px 14px 10px', background: 'linear-gradient(transparent,#070c18 70%)', color: '#94a3b8', fontSize: 11, fontWeight: 600 }}>
            {lineCount} lines · View full code
          </div>
        )}
      </div>
    </div>
  );
}

export function FullScreenCodeViewer({ snippet, onClose, onCopy, slideIndex = null, slideTotal = null, onPrev = null, onNext = null }) {
  const code = snippet?.code || '';
  const language = snippet?.language || detectLanguage(code);
  const [copied, copy] = useCopy(code, onCopy, language);
  const [wrap, setWrap] = useState(false);
  const [fontSize, setFontSize] = useState(13);
  const closeRef = useRef(null);
  const lineCount = code ? code.split('\n').length : 0;

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, [onClose]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Full screen code viewer"
      style={{ position: 'fixed', inset: 0, height: '100dvh', zIndex: 10000, background: '#070c18', color: '#e2e8f0', display: 'flex', flexDirection: 'column', paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      onClick={(e) => e.stopPropagation()}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: '#0b1324', borderBottom: '1px solid #1e293b', flexWrap: 'wrap' }}>
        <span style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '40vw' }}>{snippet?.title || `snippet.${language}`}</span>
        <span style={{ fontSize: 11, color: '#94a3b8', border: '1px solid #1e293b', borderRadius: 999, padding: '2px 8px' }}>{language}</span>
        <span style={{ fontSize: 11, color: '#64748b' }}>{lineCount} lines</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {onPrev && <button type="button" style={btn} onClick={onPrev} aria-label="Previous slide"><ChevronLeft size={14} /></button>}
          {onNext && <button type="button" style={btn} onClick={onNext} aria-label="Next slide"><ChevronRight size={14} /></button>}
          <button type="button" style={btn} onClick={() => setWrap(!wrap)} aria-pressed={wrap}><WrapText size={12} />Wrap {wrap ? 'on' : 'off'}</button>
          <button type="button" style={btn} onClick={() => setFontSize(Math.max(11, fontSize - 1))} aria-label="Decrease font size">A-</button>
          <button type="button" style={btn} onClick={() => setFontSize(Math.min(20, fontSize + 1))} aria-label="Increase font size">A+</button>
          <button type="button" style={btn} onClick={copy}>{copied ? <Check size={12} /> : <Copy size={12} />}{copied ? 'Copied' : 'Copy'}</button>
          <button ref={closeRef} type="button" style={btn} onClick={onClose} aria-label="Close code viewer"><X size={14} />Close</button>
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}>
        <CodeLines code={code} fontSize={fontSize} wrap={wrap} />
      </div>
      <div style={{ padding: '6px 12px', fontSize: 11, color: '#64748b', background: '#0b1324', borderTop: '1px solid #1e293b', display: 'flex', gap: 12 }}>
        <span>{language}</span><span>{lineCount} lines</span><span>Wrap {wrap ? 'on' : 'off'}</span>
        {slideTotal > 1 && <span style={{ marginLeft: 'auto' }}>{slideIndex + 1} / {slideTotal}</span>}
      </div>
    </div>,
    document.body
  );
}
