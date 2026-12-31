'use client';

// Shared confirmation / result dialog (founder screenshot 2026-12-31:
// "Success" title was white-on-white, body low contrast, oversized OK
// button, huge empty padding). One component for success / error / info
// results and destructive confirmations so contrast and spacing are
// fixed once, at component level, in light and dark themes.
import { useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';

const VARIANTS = {
  success: { Icon: CheckCircle2, iconColor: '#059669', iconBg: 'rgba(5,150,105,0.12)', buttonBg: '#059669' },
  error: { Icon: AlertCircle, iconColor: '#DC2626', iconBg: 'rgba(220,38,38,0.12)', buttonBg: '#DC2626' },
  info: { Icon: Info, iconColor: '#7C3AED', iconBg: 'rgba(124,58,237,0.12)', buttonBg: '#7C3AED' },
  danger: { Icon: AlertTriangle, iconColor: '#DC2626', iconBg: 'rgba(220,38,38,0.12)', buttonBg: '#DC2626' },
};

export default function ConfirmationDialog({
  open,
  variant = 'success',
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel = null, // pass a label to render a two-button confirmation
  onConfirm,
  onCancel,
  isDark = false,
  busy = false,
}) {
  const confirmRef = useRef(null);
  const previouslyFocused = useRef(null);
  const v = VARIANTS[variant] || VARIANTS.info;
  const { Icon } = v;

  // Theme tokens: title/body always contrast with the surface behind
  // them (the bug was a white title on a white dialog).
  const surface = isDark ? '#17141F' : '#FFFFFF';
  const titleColor = isDark ? '#F5F3FF' : '#111827';
  const bodyColor = isDark ? '#C9C4D6' : '#374151';
  const border = isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB';

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocused.current = document.activeElement;
    confirmRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) (onCancel || onConfirm)?.();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused.current?.focus?.();
    };
  }, [open, busy, onCancel, onConfirm]);

  if (!open) return null;

  return (
    <div
      onClick={() => { if (!busy) (onCancel || onConfirm)?.(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 10000,
        background: 'rgba(10,8,20,0.55)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16, boxSizing: 'border-box',
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="fg-confirm-title"
        aria-describedby={message ? 'fg-confirm-message' : undefined}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 380, boxSizing: 'border-box',
          background: surface, border: `1px solid ${border}`,
          borderRadius: 20, padding: '22px 22px 18px',
          boxShadow: '0 24px 64px rgba(0,0,0,0.35)',
          fontFamily: 'inherit', textAlign: 'center',
        }}
      >
        <div style={{
          width: 52, height: 52, margin: '0 auto 12px', borderRadius: '50%',
          background: v.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={28} color={v.iconColor} strokeWidth={2.2} aria-hidden="true" />
        </div>
        <h2 id="fg-confirm-title" style={{
          margin: 0, fontSize: 19, fontWeight: 800, lineHeight: 1.25, color: titleColor,
        }}>
          {title}
        </h2>
        {message && (
          <p id="fg-confirm-message" style={{
            margin: '8px 0 0', fontSize: 14.5, lineHeight: 1.5, color: bodyColor,
          }}>
            {message}
          </p>
        )}
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          {cancelLabel && (
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              style={{
                flex: 1, minHeight: 44, borderRadius: 12, cursor: busy ? 'default' : 'pointer',
                border: `1px solid ${border}`, background: 'transparent',
                color: titleColor, fontSize: 15, fontWeight: 700, fontFamily: 'inherit',
                opacity: busy ? 0.6 : 1,
              }}
            >
              {cancelLabel}
            </button>
          )}
          <button
            ref={confirmRef}
            type="button"
            disabled={busy}
            onClick={onConfirm}
            style={{
              flex: 1, minHeight: 44, borderRadius: 12, cursor: busy ? 'default' : 'pointer',
              border: 'none', background: v.buttonBg,
              color: '#FFFFFF', fontSize: 15, fontWeight: 800, fontFamily: 'inherit',
              opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
