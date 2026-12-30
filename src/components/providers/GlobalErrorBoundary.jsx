'use client';

import React from 'react';

function isChunkLoadError(error) {
  const msg = error?.message || error?.name || String(error || '');
  return (
    msg.includes('ChunkLoadError') ||
    msg.includes('Loading chunk') ||
    msg.includes('Failed to fetch dynamically imported module') ||
    (msg.includes('MIME type') && (msg.includes('script') || msg.includes('module')))
  );
}

export class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[GlobalErrorBoundary] Render error caught:', error, errorInfo);

    const msg = error?.message || error?.name || String(error || '');

    // ── Ignore removeChild errors from external DOM mutations ──
    // Browser extensions / ad blockers remove injected scripts (e.g. Cloudflare beacon)
    // which causes React's DOM reconciler to fail. This is harmless — reset and move on.
    const isExternalDomError =
      msg.includes('removeChild') ||
      msg.includes('insertBefore') ||
      msg.includes('is not a child of this node');

    if (isExternalDomError) {
      console.warn('[GlobalErrorBoundary] Suppressed external DOM mutation error (likely ad blocker)');
      this.setState({ hasError: false, error: null });
      return;
    }

    const isChunkError = isChunkLoadError(error);

    if (isChunkError && typeof window !== 'undefined') {
      const reloadedAt = sessionStorage.getItem('cpa_eb_chunk_reloaded_at');
      const now = Date.now();
      // If we haven't reloaded in the last 10 seconds, force a hard cache-busting reload
      if (!reloadedAt || now - parseInt(reloadedAt, 10) > 10000) {
        sessionStorage.setItem('cpa_eb_chunk_reloaded_at', String(now));
        const url = new URL(window.location.href);
        url.searchParams.set('_v', String(now));
        window.location.href = url.toString();
      }
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('cpa_eb_chunk_reloaded_at');
      sessionStorage.removeItem('cpa_chunk_reloaded');
      const url = new URL(window.location.href);
      url.searchParams.set('_v', String(Date.now()));
      window.location.href = url.toString();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg, #090d16)',
            color: 'var(--text, #f8fafc)',
            padding: 24,
            textAlign: 'center',
            fontFamily: "'Geist', 'Inter', sans-serif",
          }}
        >
          <div
            style={{
              maxWidth: 460,
              width: '100%',
              background: 'var(--surface, #0f172a)',
              border: '1px solid var(--border, #1e293b)',
              borderRadius: 24,
              padding: 36,
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'rgba(168, 85, 247, 0.12)',
                color: '#a855f7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
                fontSize: 28,
              }}
            >
              ⚡
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 10px' }}>
              {isChunkLoadError(this.state.error) ? 'Application Updated' : 'Something went wrong'}
            </h2>
            <p style={{ fontSize: 14, color: '#94a3b8', margin: '0 0 24px', lineHeight: 1.6 }}>
              {isChunkLoadError(this.state.error)
                ? 'A new version of FocusGram has been deployed. Click below to load the latest release.'
                : 'This page hit an unexpected error. Try again; if it keeps happening, please report it.'}
            </p>
            <button
              onClick={isChunkLoadError(this.state.error) ? this.handleReload : this.handleRetry}
              style={{
                width: '100%',
                padding: '12px 24px',
                borderRadius: 99,
                background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
                boxShadow: '0 4px 20px rgba(124, 58, 237, 0.4)',
                transition: 'transform 0.15s ease',
              }}
              onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.98)')}
              onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            >
              {isChunkLoadError(this.state.error) ? 'Reload Latest Build' : 'Try Again'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
