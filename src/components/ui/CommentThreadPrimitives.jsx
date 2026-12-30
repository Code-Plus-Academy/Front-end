'use client';

import React, { useState, useEffect, useRef } from 'react';

export const DEFAULT_COMMENT_CAPABILITIES = Object.freeze({
  supportsSortTop: false,
  supportsDislike: false,
  supportsTranslate: false,
  supportsCreatorHeart: false,
});

export function formatCompactCommentCount(count) {
  const safe = Number.isFinite(Number(count)) ? Math.max(0, Math.floor(Number(count))) : 0;
  if (safe < 1000) return String(safe);
  if (safe < 1000000) {
    const val = safe / 1000;
    const str = val >= 10 ? val.toFixed(0) : val.toFixed(1);
    return `${str.endsWith('.0') ? str.slice(0, -2) : str}k`;
  }
  const val = safe / 1000000;
  const str = val >= 10 ? val.toFixed(0) : val.toFixed(1);
  return `${str.endsWith('.0') ? str.slice(0, -2) : str}m`;
}

export function formatCommentAge(date) {
  if (!date) return '';
  const ts = new Date(date).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffMs = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

export function normalizeCommentAuthor(comment) {
  const nested = comment?.user && typeof comment.user === 'object' ? comment.user : null;
  if (nested) {
    return {
      id: nested.id ?? comment.user_id ?? null,
      name: nested.name || comment.author_name || nested.username || 'Anonymous',
      username: nested.username || comment.author_username || 'anonymous',
      avatar_url: nested.avatar_url || comment.author_avatar_url || comment.author_avatar || null,
    };
  }
  return {
    id: comment?.user_id ?? null,
    name: comment?.author_name || comment?.author_username || 'Anonymous',
    username: comment?.author_username || comment?.author_name || 'anonymous',
    avatar_url: comment?.author_avatar_url || comment?.author_avatar || null,
  };
}

export function formatCommentHandle(author) {
  const raw = String(author?.username || author?.name || 'user').trim();
  if (!raw) return '@user';
  return raw.startsWith('@') ? raw : `@${raw.replace(/\s+/g, '')}`;
}

export function CommentThreadSkeleton() {
  return (
    <div style={{ padding: '12px 16px' }} aria-busy="true" aria-label="Loading comments">
      {[0, 1, 2, 3, 4].map((index) => (
        <div
          key={index}
          className="motion-safe:animate-pulse"
          style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 18 }}
        >
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--s3, var(--border))', flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ height: 11, width: '34%', borderRadius: 6, background: 'var(--s3, var(--border))' }} />
            <div style={{ height: 12, width: index % 2 === 0 ? '86%' : '64%', borderRadius: 6, background: 'var(--s3, var(--border))' }} />
            <div style={{ display: 'flex', gap: 16 }}>
              <div style={{ height: 10, width: 42, borderRadius: 5, background: 'var(--s3, var(--border))' }} />
              <div style={{ height: 10, width: 28, borderRadius: 5, background: 'var(--s3, var(--border))' }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Curved elbow gutter for a single reply or toggle row.
 * Uses pure CSS borders so hairlines stay crisp across DPIs and container sizes
 * with zero dangling tail on the final child (`continuesBelow === false`).
 */
export function ThreadElbowGutter({
  gutterWidth = 32,
  elbowY = 14,
  continuesBelow = false,
  elbowEndX,
}) {
  const stemX = gutterWidth / 2;
  const targetEnd = elbowEndX ?? gutterWidth;
  const width = Math.max(8, targetEnd - stemX);
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'relative',
        width: gutterWidth,
        flexShrink: 0,
        alignSelf: 'stretch',
      }}
    >
      {/* Curved L elbow from top edge to elbowY */}
      <div
        style={{
          position: 'absolute',
          left: stemX,
          top: 0,
          width,
          height: elbowY,
          borderLeft: '1.25px solid var(--border-bright, var(--border))',
          borderBottom: '1.25px solid var(--border-bright, var(--border))',
          borderBottomLeftRadius: 11,
          boxSizing: 'border-box',
        }}
      />
      {/* Vertical continuation when another sibling/toggle follows */}
      {continuesBelow && (
        <div
          style={{
            position: 'absolute',
            left: stemX,
            top: Math.max(0, elbowY - 11),
            bottom: 0,
            width: 0,
            borderLeft: '1.25px solid var(--border-bright, var(--border))',
          }}
        />
      )}
    </div>
  );
}

export function CommentBodyText({ text, isDeleted = false, fontSize = '0.875rem' }) {
  const [expanded, setExpanded] = useState(false);
  const content = String(text || '');
  if (!content) return null;
  const shouldClamp = !isDeleted && (content.length > 260 || content.split('\n').length > 5);

  return (
    <div style={{ marginTop: 2 }}>
      <p
        style={{
          margin: 0,
          fontSize,
          lineHeight: 1.42,
          color: isDeleted ? 'var(--sub)' : 'var(--text)',
          fontStyle: isDeleted ? 'italic' : 'normal',
          overflowWrap: 'anywhere',
          whiteSpace: 'pre-wrap',
          ...(shouldClamp && !expanded
            ? {
                display: '-webkit-box',
                WebkitLineClamp: 5,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }
            : null),
        }}
      >
        {content}
      </p>
      {shouldClamp && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{
            background: 'none',
            border: 'none',
            padding: '4px 0',
            minHeight: 32,
            cursor: 'pointer',
            color: 'var(--sub)',
            fontSize: '0.8125rem',
            fontWeight: 600,
          }}
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

export function CommentMediaLightbox({ attachment, onClose }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    const prevFocus = document.activeElement;
    closeBtnRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    };
  }, [onClose]);

  if (!attachment?.url) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Attachment preview"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10020,
        background: 'rgba(0, 0, 0, 0.92)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <button
        ref={closeBtnRef}
        type="button"
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        aria-label="Close preview"
        style={{
          position: 'fixed',
          top: 'max(12px, env(safe-area-inset-top))',
          right: 'max(12px, env(safe-area-inset-right))',
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: 'none',
          background: 'rgba(255, 255, 255, 0.14)',
          color: '#FFFFFF',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
      <img
        src={attachment.url}
        alt={attachment.alt_text || `${attachment.kind || 'image'} attachment`}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '94vw',
          maxHeight: '88dvh',
          borderRadius: 12,
          objectFit: 'contain',
        }}
      />
    </div>
  );
}

export function CommentMediaAttachments({ attachments = [], isReply = false }) {
  const [lightboxItem, setLightboxItem] = useState(null);
  const [failedMap, setFailedMap] = useState({});

  if (!Array.isArray(attachments) || attachments.length === 0) return null;

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        {attachments.map((attachment, index) => {
          const url = attachment?.url;
          if (!url) return null;
          const kind = String(attachment.kind || 'image').toLowerCase();
          const isSticker = kind === 'sticker';
          const isGif = kind === 'gif';
          const w = Number(attachment.width);
          const h = Number(attachment.height);
          const hasRatio = Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0;
          const isPortrait = hasRatio && w / h < 0.95;
          const failed = Boolean(failedMap[url]);

          if (failed) {
            return (
              <button
                key={`${url}-${index}`}
                type="button"
                onClick={() => setFailedMap((prev) => ({ ...prev, [url]: false }))}
                style={{
                  width: 148,
                  height: 84,
                  borderRadius: 12,
                  border: '1px solid var(--border-bright, var(--border))',
                  background: 'var(--s2)',
                  color: 'var(--sub)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Image failed · Retry
              </button>
            );
          }

          return (
            <button
              key={`${url}-${index}`}
              type="button"
              onClick={() => setLightboxItem(attachment)}
              aria-label={attachment.alt_text || `Open ${kind} preview`}
              style={{
                position: 'relative',
                padding: 0,
                border: isSticker ? 'none' : '1px solid var(--border-bright, var(--border))',
                borderRadius: isSticker ? 0 : 12,
                overflow: 'hidden',
                background: isSticker ? 'transparent' : 'var(--s2)',
                cursor: 'zoom-in',
                alignSelf: 'flex-start',
                maxWidth: isSticker ? (isReply ? 112 : 128) : (isPortrait ? 'min(62%, 250px)' : 'min(92%, 340px)'),
              }}
            >
              <img
                src={url}
                alt={attachment.alt_text || ''}
                loading="lazy"
                onError={() => setFailedMap((prev) => ({ ...prev, [url]: true }))}
                style={{
                  display: 'block',
                  width: '100%',
                  maxHeight: isSticker ? (isReply ? 112 : 128) : (isReply ? (isPortrait ? 200 : 175) : (isPortrait ? 240 : 210)),
                  objectFit: isSticker ? 'contain' : 'cover',
                  aspectRatio: hasRatio ? `${w} / ${h}` : undefined,
                }}
              />
              {isGif && (
                <span
                  style={{
                    position: 'absolute',
                    left: 6,
                    bottom: 6,
                    padding: '2px 6px',
                    borderRadius: 6,
                    background: 'rgba(0, 0, 0, 0.72)',
                    color: '#FFFFFF',
                    fontSize: '0.625rem',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  }}
                >
                  GIF
                </span>
              )}
            </button>
          );
        })}
      </div>
      {lightboxItem && (
        <CommentMediaLightbox attachment={lightboxItem} onClose={() => setLightboxItem(null)} />
      )}
    </>
  );
}

export function CreatorHeartBadge({ avatarUrl }) {
  return (
    <span
      aria-label="Loved by creator"
      title="Loved by creator"
      style={{
        position: 'relative',
        display: 'inline-flex',
        width: 24,
        height: 22,
        alignItems: 'center',
        flexShrink: 0,
      }}
    >
      <img
        src={avatarUrl || '/default-profile.svg'}
        alt=""
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          objectFit: 'cover',
          background: 'var(--s2)',
        }}
      />
      <span
        style={{
          position: 'absolute',
          right: 0,
          bottom: 0,
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="8.5" height="8.5" viewBox="0 0 24 24" fill="var(--danger, #EF4444)" aria-hidden="true">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      </span>
    </span>
  );
}
