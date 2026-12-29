'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import LoginPromptModal from '../ui/LoginPromptModal';
import useAnalytics from '../../hooks/useAnalytics';
import { toast } from 'react-hot-toast';

// Bug 15: this component never receives the source file URL. Preview is
// streamed inline from our same-origin proxy; the file can only be saved
// through the Download button (authenticated POST, attachment response).
export default function PdfViewer({ hasFile, fileType, title, downloadsCount, noteId }) {
  const { user } = useAuth();
  const { trackNotesEvent, GA_EVENTS } = useAnalytics();
  const [downloads, setDownloads] = useState(downloadsCount || 0);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const frameRef = useRef(null);

  const previewUrl = noteId ? `/api/notes/${noteId}/preview` : null;
  const isImage = ['image', 'jpg', 'jpeg', 'png', 'webp', 'gif'].includes(String(fileType || '').toLowerCase());
  const isLink = fileType === 'link';

  useEffect(() => {
    if (noteId) trackNotesEvent(GA_EVENTS.NOTES_PREVIEW, { id: noteId, title, fileFormat: fileType });
  }, [noteId, title, fileType, trackNotesEvent, GA_EVENTS]);

  const executeDownload = async () => {
    if (!noteId || downloading) return;
    setDownloading(true);
    try {
      const res = await fetch(`/api/download/${noteId}`, { method: 'POST' });
      if (res.status === 401) { setLoginModalOpen(true); return; }
      if (!res.ok) { toast.error('Download unavailable for this resource'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title || 'Document'}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setDownloads((p) => p + 1);
      trackNotesEvent(GA_EVENTS.NOTES_DOWNLOAD, { id: noteId, title, fileFormat: fileType });
    } catch { toast.error('Download failed. Try again.'); }
    finally { setDownloading(false); }
  };

  const handleDownload = () => { if (!user) setLoginModalOpen(true); else executeDownload(); };

  return (
    <>
      <style>{`
        .pdf-viewer-container{background:#111;border:1px solid var(--border-bright);border-radius:var(--r-md);overflow:hidden;display:flex;flex-direction:column;margin-bottom:24px;max-width:100%;box-sizing:border-box}
        .pdf-toolbar{background:#18181b;border-bottom:1px solid var(--border);padding:10px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px;box-sizing:border-box}
        .pdf-title-label{color:#fff;font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
        .pdf-frame-wrap{position:relative}
        .pdf-frame{border:none;width:100%;height:clamp(520px,78dvh,880px);background:#1f1f23;display:block;overscroll-behavior:contain}
        .pdf-loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#d4d4d8;background:#1f1f23;font-size:14px;z-index:1}
        .pdf-image-wrapper{width:100%;display:flex;justify-content:center;align-items:center;background:#1f1f23;padding:16px;box-sizing:border-box}
        .pdf-image{max-width:100%;max-height:70dvh;height:auto;object-fit:contain;border-radius:var(--r-sm)}
        .link-placeholder{min-height:320px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px;background:#161618;box-sizing:border-box}
        @media (max-width:768px){.pdf-frame{height:70dvh}}
      `}</style>
      <div className="pdf-viewer-container">
        <div className="pdf-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span className="material-symbols-rounded" aria-hidden="true" style={{ color: 'var(--green)', fontSize: 20 }}>
              {isLink ? 'link' : isImage ? 'image' : 'picture_as_pdf'}
            </span>
            <span className="pdf-title-label">{title}</span>
            <span style={{ color: '#a1a1aa', fontSize: 12, flexShrink: 0 }}>{downloads} downloads</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button type="button" aria-label="Fullscreen preview" onClick={() => frameRef.current?.requestFullscreen?.()}
              style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 8, color: '#fff', padding: '6px 10px', cursor: 'pointer' }}>
              <span className="material-symbols-rounded" aria-hidden="true" style={{ fontSize: 16 }}>fullscreen</span>
            </button>
            <button type="button" onClick={handleDownload} disabled={downloading} className="btn-primary"
              style={{ padding: '6px 14px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: downloading ? 'wait' : 'pointer' }}>
              <span className="material-symbols-rounded" aria-hidden="true" style={{ fontSize: 16 }}>download</span>
              <span>{downloading ? 'Preparing…' : 'Download'}</span>
            </button>
          </div>
        </div>
        {!hasFile || !previewUrl ? (
          <div className="pdf-image-wrapper"><img src="/notes-default-thumbnail.jpg" className="pdf-image" alt={title || 'Resource Preview'} /></div>
        ) : isLink ? (
          <div className="link-placeholder">
            <h3 style={{ color: '#fff', fontSize: 18, fontWeight: 700, marginBottom: 8 }}>External Resource</h3>
            <p style={{ color: 'var(--sub)', fontSize: 13, maxWidth: 380, marginBottom: 16 }}>
              This resource is hosted on an external platform. It opens through FocusGram so the source link stays protected.
            </p>
            <button type="button" onClick={handleDownload} className="btn-primary" style={{ padding: '10px 24px' }}>Open via FocusGram</button>
          </div>
        ) : isImage ? (
          <div className="pdf-image-wrapper">
            <img src={imageError ? '/notes-default-thumbnail.jpg' : previewUrl} className="pdf-image" alt={title} onError={() => setImageError(true)} />
          </div>
        ) : (
          <div className="pdf-frame-wrap" ref={frameRef}>
            {!loaded && <div className="pdf-loading" role="status" aria-busy="true">Loading preview…</div>}
            <iframe src={`${previewUrl}#toolbar=0&navpanes=0`} className="pdf-frame" title={title} onLoad={() => setLoaded(true)} />
          </div>
        )}
      </div>
      <LoginPromptModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} actionType="download" onLoginSuccess={executeDownload} />
    </>
  );
}
