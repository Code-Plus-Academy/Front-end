import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let id = 0;

// Contrast-safe surfaces per type. The previous toast/toast-* class
// names had no CSS anywhere in the repo, so toasts rendered unstyled
// (founder confirmation-screen bug, 2026-12-31).
const TOAST_STYLES = {
  success: { Icon: CheckCircle2, background: '#065F46', color: '#FFFFFF' },
  error: { Icon: AlertCircle, background: '#991B1B', color: '#FFFFFF' },
  info: { Icon: Info, background: '#1F2937', color: '#FFFFFF' },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((toastId) => {
    setToasts(prev => prev.filter(t => t.id !== toastId));
  }, []);

  const addToast = useCallback((message, type = 'info') => {
    const toastId = ++id;
    setToasts(prev => [...prev, { id: toastId, message, type }]);
    setTimeout(() => dismiss(toastId), 4000);
  }, [dismiss]);

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error:   (msg) => addToast(msg, 'error'),
    info:    (msg) => addToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        style={{
          position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          zIndex: 10001, display: 'flex', flexDirection: 'column', alignItems: 'center',
          gap: 8, width: 'max-content', maxWidth: 'calc(100vw - 32px)', pointerEvents: 'none',
        }}
      >
        {toasts.map(t => {
          const s = TOAST_STYLES[t.type] || TOAST_STYLES.info;
          const { Icon } = s;
          return (
            <div
              key={t.id}
              role={t.type === 'error' ? 'alert' : 'status'}
              style={{
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '11px 14px', borderRadius: 12,
                background: s.background, color: s.color,
                fontSize: 14, fontWeight: 600, lineHeight: 1.35,
                boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
                pointerEvents: 'auto', maxWidth: '100%', boxSizing: 'border-box',
              }}
            >
              <Icon size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{t.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(t.id)}
                style={{
                  flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: 28, height: 28, borderRadius: 8, border: 'none', cursor: 'pointer',
                  background: 'rgba(255,255,255,0.16)', color: s.color, padding: 0,
                }}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
