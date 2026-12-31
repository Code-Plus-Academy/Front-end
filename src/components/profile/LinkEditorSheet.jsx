'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Check } from 'lucide-react';
import BrandIcon, { BRAND_LABELS } from './BrandIcon';
import { INPUT_LIMITS, LINK_PLATFORMS, validatePlatformLink } from '../../lib/inputLimits';

// Full-screen link editor (founder 2026-12-31: "Use full screen to accept
// urls with proper url checking"). Mobile web: full screen. Desktop: large
// centered sheet. Replaces the small cramped edit dialog where the URL was
// cut off. Live per-platform validation + canonical preview; Save stays
// disabled until the link is valid (or cleared).
export default function LinkEditorSheet({ open, platform: initialPlatform, value: initialValue, isDark = false, onSave, onClose }) {
  const [platform, setPlatform] = useState(initialPlatform || 'github');
  const [value, setValue] = useState(initialValue || '');
  const [touched, setTouched] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setPlatform(initialPlatform || 'github');
    setValue(initialValue || '');
    setTouched(false);
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, initialPlatform, initialValue, onClose]);

  const result = useMemo(() => validatePlatformLink(platform, value), [platform, value]);
  const meta = LINK_PLATFORMS.find(p => p.key === platform) || LINK_PLATFORMS[0];
  const showError = touched && value.trim() && !result.ok;
  const canSave = result.ok; // empty value = clear the link, also allowed

  if (!open) return null;

  const C = isDark
    ? { bg: '#111218', surface: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.12)', text: '#f5f5f7', muted: '#9ca0ae', accent: '#8a2bff', danger: '#ff4560', success: '#00c896' }
    : { bg: '#ffffff', surface: '#f7f8fb', border: 'rgba(123,44,255,0.16)', text: '#141414', muted: '#5c5f72', accent: '#7b2cff', danger: '#e5193a', success: '#059669' };

  return (
    <div role="dialog" aria-modal="true" aria-label={`Edit ${BRAND_LABELS[platform]} link`}
      style={{ position: 'fixed', inset: 0, zIndex: 1200, background: 'rgba(5,5,20,0.55)', display: 'flex', alignItems: 'stretch', justifyContent: 'center' }}
      onClick={onClose}>
      <style>{`
        .fg-link-editor{width:100%;height:100dvh;display:flex;flex-direction:column;box-sizing:border-box}
        @media(min-width:720px){
          .fg-link-editor-wrap{align-items:center!important;padding:24px}
          .fg-link-editor{max-width:640px;height:auto;max-height:min(88dvh,760px);border-radius:24px}
        }
      `}</style>
      <div className="fg-link-editor-wrap" style={{ display: 'flex', width: '100%', justifyContent: 'center' }}>
        <div className="fg-link-editor" onClick={e => e.stopPropagation()} style={{ background: C.bg, color: C.text, boxShadow: '0 24px 80px rgba(0,0,0,0.4)', overflow: 'hidden' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 'calc(16px + env(safe-area-inset-top)) 20px 14px', borderBottom: `1px solid ${C.border}` }}>
            <span style={{ width: 44, height: 44, borderRadius: 14, background: C.surface, border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <BrandIcon platform={platform} size={24} isDark={isDark} />
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1.15 }}>Edit {BRAND_LABELS[platform]} Link</div>
              <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>Username or full profile URL — we check and clean it.</div>
            </div>
            <button type="button" aria-label="Close link editor" onClick={onClose}
              style={{ width: 40, height: 40, borderRadius: '50%', border: `1px solid ${C.border}`, background: C.surface, color: C.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Platform selector */}
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: C.muted, marginBottom: 10, letterSpacing: '.04em' }}>PLATFORM</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(96px,1fr))', gap: 10 }} role="radiogroup" aria-label="Link platform">
                {LINK_PLATFORMS.map(p => {
                  const active = p.key === platform;
                  return (
                    <button key={p.key} type="button" role="radio" aria-checked={active}
                      onClick={() => { setPlatform(p.key); setTouched(false); inputRef.current?.focus(); }}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '14px 6px',
                        borderRadius: 16, cursor: 'pointer', fontFamily: 'inherit',
                        background: active ? (isDark ? 'rgba(138,43,255,0.16)' : 'rgba(123,44,255,0.08)') : C.surface,
                        border: `1.5px solid ${active ? C.accent : C.border}`,
                        color: C.text, fontSize: 12.5, fontWeight: 700, minHeight: 44,
                      }}>
                      <BrandIcon platform={p.key} size={26} isDark={isDark} />
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* URL field — large, never truncated */}
            <div>
              <label htmlFor="fg-link-url" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: C.muted, marginBottom: 8, letterSpacing: '.04em' }}>
                PROFILE URL OR USERNAME
              </label>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', minHeight: 56,
                borderRadius: 16, background: C.surface,
                border: `1.5px solid ${showError ? C.danger : result.ok && value.trim() ? C.success : C.border}`,
              }}>
                <BrandIcon platform={platform} size={20} isDark={isDark} />
                <input
                  id="fg-link-url"
                  ref={inputRef}
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={INPUT_LIMITS.websiteUrl}
                  value={value}
                  placeholder={meta.placeholder}
                  aria-invalid={showError || undefined}
                  aria-describedby="fg-link-feedback"
                  onChange={e => { setValue(e.target.value.slice(0, INPUT_LIMITS.websiteUrl)); setTouched(true); }}
                  onKeyDown={e => { if (e.key === 'Enter' && canSave) onSave?.(platform, result); }}
                  style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', color: C.text, fontSize: 16, fontFamily: 'inherit', padding: '14px 0' }}
                />
                {value && (
                  <button type="button" aria-label="Clear link" onClick={() => { setValue(''); setTouched(true); inputRef.current?.focus(); }}
                    style={{ width: 28, height: 28, borderRadius: '50%', border: 'none', background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.07)', color: C.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <X size={14} />
                  </button>
                )}
              </div>
              <div id="fg-link-feedback" aria-live="polite" style={{ marginTop: 10, fontSize: 13.5, minHeight: 20 }}>
                {showError
                  ? <span style={{ color: C.danger, fontWeight: 600 }}>{result.error}</span>
                  : result.ok && result.value
                    ? <span style={{ color: C.muted, display: 'inline-flex', gap: 6, alignItems: 'center', maxWidth: '100%' }}>
                        <Check size={15} color={C.success} style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={result.value}>
                          Will save as <strong style={{ color: C.text }}>{result.label}</strong>
                        </span>
                      </span>
                    : <span style={{ color: C.muted }}>Leave empty to remove this link.</span>}
              </div>
              <div style={{ fontSize: 12, color: C.muted, textAlign: 'right' }}>{value.length}/{INPUT_LIMITS.websiteUrl}</div>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 12, padding: '14px 20px calc(16px + env(safe-area-inset-bottom))', borderTop: `1px solid ${C.border}` }}>
            <button type="button" onClick={onClose}
              style={{ flex: '0 0 auto', minHeight: 52, padding: '0 26px', borderRadius: 999, border: `1px solid ${C.border}`, background: C.surface, color: C.text, fontWeight: 800, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit' }}>
              Cancel
            </button>
            <button type="button" disabled={!canSave} onClick={() => canSave && onSave?.(platform, result)}
              style={{
                flex: 1, minHeight: 52, borderRadius: 999, border: 'none', fontFamily: 'inherit',
                background: canSave ? C.accent : (isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'),
                color: canSave ? '#fff' : C.muted, fontWeight: 900, fontSize: 15.5,
                cursor: canSave ? 'pointer' : 'not-allowed',
              }}>
              Save Link
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
