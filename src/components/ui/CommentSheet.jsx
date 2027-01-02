/**
 * Universal CommentSheet — nested thread-tree UI
 *
 * Modes:
 *   - Responsive overlay (`inline = false`): bottom sheet `< 768px`, docked right side panel `>= 768px`
 *   - Inline panel (`inline = true`): fluid below-player thread column (caps readable width cleanly up to 21:9)
 *
 * Preserves: V2 typed targets, ULID idempotency, cursor pagination, edit/delete,
 * moderation badges, notification anchor highlight/autoReply, and legacy fallback.
 */
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  clearPendingCommentUlid,
  createComment,
  deleteComment,
  editComment,
  getPendingCommentUlid,
  getCommentCount,
  isCommentsV2Enabled,
  listCommentReplies,
  listComments,
  toggleCommentLike,
} from '../../api/comments';
import {
  CommentBodyText,
  CommentMediaAttachments,
  CommentThreadSkeleton,
  CreatorHeartBadge,
  DEFAULT_COMMENT_CAPABILITIES,
  ThreadElbowGutter,
  formatCommentAge,
  formatCommentHandle,
  formatCompactCommentCount,
  normalizeCommentAuthor,
} from './CommentThreadPrimitives';
import { INPUT_LIMITS, clampInput } from '../../lib/inputLimits';

const MAX_VISUAL_DEPTH = 3;

function CommentMenu({ comment, currentUser, entityType, entityId, parentId = null, onDelete, onEdit, onReply }) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');
  const menuRef = useRef(null);

  const author = normalizeCommentAuthor(comment);
  const isOwner = Boolean(
    currentUser && (
      (currentUser.id != null && author.id != null && String(currentUser.id) === String(author.id)) ||
      (currentUser.username && author.username && currentUser.username.toLowerCase() === author.username.toLowerCase())
    ),
  );
  const statusLower = String(comment.moderation_status || comment.status || '').toLowerCase();
  const isDeletedOrRemoved = statusLower === 'deleted' || statusLower === 'removed';

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(comment.text || comment.body || '');
    setOpen(false);
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await deleteComment({ contentType: entityType, contentId: entityId }, comment.id, { parentId });
      onDelete?.(comment.id, parentId);
    } catch (err) {
      console.error('Delete failed:', err);
      setActionError(err?.response?.status === 426
        ? 'Update the app to manage comments for this content.'
        : (err?.response?.data?.message || 'Could not delete your comment. Please try again.'));
    } finally {
      setDeleting(false);
      setOpen(false);
    }
  };

  if (isDeletedOrRemoved && !isOwner) return null;

  return (
    <div ref={menuRef} style={{ position: 'relative', flexShrink: 0 }}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setActionError(''); setOpen((v) => !v); }}
        aria-label="Comment options"
        aria-expanded={open}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--sub)',
          minWidth: 44,
          minHeight: 36,
          padding: 0,
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: -10,
        }}
        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 focus:opacity-100 hover:bg-[var(--s2)] motion-safe:transition-opacity"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>

      {actionError && (
        <p
          role="alert"
          style={{
            position: 'absolute',
            right: 0,
            top: '100%',
            zIndex: 201,
            width: 220,
            margin: '4px 0 0',
            padding: '8px 10px',
            borderRadius: 8,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            color: 'var(--danger, #EF4444)',
            fontSize: '0.75rem',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          {actionError}
        </p>
      )}

      {open && (
        <div
          role="menu"
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: 4,
            minWidth: 156,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            boxShadow: 'var(--shadow-md)',
            zIndex: 200,
            overflow: 'hidden',
          }}
        >
          {currentUser && !isDeletedOrRemoved && (
            <MenuItem
              icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 17 4 12 9 7" /><path d="M20 18v-2a4 4 0 0 0-4-4H4" /></svg>}
              label="Reply"
              onClick={() => { onReply?.(comment); setOpen(false); }}
            />
          )}
          {!isDeletedOrRemoved && (
            <MenuItem
              icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>}
              label="Copy text"
              onClick={handleCopy}
            />
          )}
          {isOwner && isCommentsV2Enabled() && !isDeletedOrRemoved && (
            <MenuItem
              icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>}
              label="Edit"
              onClick={() => { onEdit?.(comment, parentId); setOpen(false); }}
            />
          )}
          {isOwner && !isDeletedOrRemoved && (
            <MenuItem
              icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>}
              label={deleting ? 'Deleting…' : 'Delete'}
              onClick={handleDelete}
              danger
            />
          )}
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon, label, onClick, danger = false }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        minHeight: 44,
        padding: '10px 14px',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: danger ? 'var(--danger, #EF4444)' : 'var(--text)',
        fontSize: '0.8125rem',
        fontWeight: danger ? 600 : 500,
        textAlign: 'left',
      }}
      className="hover:bg-[var(--s2)]"
    >
      {icon}
      {label}
    </button>
  );
}

function CommentActionRow({
  comment,
  currentUser,
  entityType,
  entityId,
  parentId = null,
  capabilities,
  creatorAvatarUrl,
  onReply,
  onLikeUpdated,
}) {
  const [liking, setLiking] = useState(false);
  const [liked, setLiked] = useState(Boolean(comment.is_liked ?? comment.viewer_liked));
  const [likesCount, setLikesCount] = useState(Math.max(0, Number(comment.likes_count || 0)));

  useEffect(() => {
    setLiked(Boolean(comment.is_liked ?? comment.viewer_liked));
    setLikesCount(Math.max(0, Number(comment.likes_count || 0)));
  }, [comment.is_liked, comment.viewer_liked, comment.likes_count]);

  const handleLike = async () => {
    if (!currentUser || liking || !isCommentsV2Enabled()) return;
    const prevLiked = liked;
    const prevCount = likesCount;
    const nextLiked = !prevLiked;
    const nextCount = nextLiked ? prevCount + 1 : Math.max(0, prevCount - 1);
    setLiking(true);
    setLiked(nextLiked);
    setLikesCount(nextCount);
    try {
      const result = await toggleCommentLike(
        { contentType: entityType, contentId: entityId },
        comment.id,
        { parentId },
      );
      setLiked(result.liked);
      setLikesCount(result.likes_count);
      onLikeUpdated?.(comment.id, result.liked, result.likes_count, parentId);
    } catch (err) {
      console.error('Toggle comment like failed:', err);
      setLiked(prevLiked);
      setLikesCount(prevCount);
    } finally {
      setLiking(false);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginTop: 2, marginLeft: -10 }}>
      <button
        type="button"
        onClick={handleLike}
        disabled={!currentUser || !isCommentsV2Enabled()}
        aria-pressed={liked}
        aria-label={liked ? `Unlike comment, ${likesCount} likes` : `Like comment, ${likesCount} likes`}
        style={{
          background: 'none',
          border: 'none',
          cursor: currentUser && isCommentsV2Enabled() ? 'pointer' : 'default',
          color: liked ? 'var(--primary, #3B7CFF)' : 'var(--sub)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          minWidth: 44,
          minHeight: 40,
          padding: '0 10px',
          borderRadius: 999,
          fontSize: '0.78rem',
          fontWeight: 500,
          fontVariantNumeric: 'tabular-nums',
        }}
        className="hover:bg-[var(--s2)]"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill={liked ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M7 10v12" />
          <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
        </svg>
        {likesCount > 0 && <span>{formatCompactCommentCount(likesCount)}</span>}
      </button>

      {capabilities.supportsDislike && (
        <button
          type="button"
          aria-label="Dislike comment"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--sub)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 44,
            minHeight: 40,
            borderRadius: 999,
          }}
          className="hover:bg-[var(--s2)]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17 14V2" />
            <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" />
          </svg>
        </button>
      )}

      <button
        type="button"
        onClick={() => onReply?.(comment)}
        aria-label={`Reply to ${formatCommentHandle(normalizeCommentAuthor(comment))}`}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--sub)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 44,
          minHeight: 40,
          borderRadius: 999,
        }}
        className="hover:bg-[var(--s2)]"
      >
        <svg width="15.5" height="15.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>

      {capabilities.supportsCreatorHeart && comment.hearted_by_creator && (
        <span style={{ marginLeft: 4, display: 'inline-flex', alignItems: 'center' }}>
          <CreatorHeartBadge avatarUrl={comment.creator_heart_avatar_url || creatorAvatarUrl} />
        </span>
      )}
    </div>
  );
}

function CommentNode({
  comment,
  depth = 0,
  rootParent = null,
  currentUser,
  entityType,
  entityId,
  capabilities,
  creatorAvatarUrl,
  onDelete,
  onEdit,
  onReply,
  onLikeUpdated,
  highlightCommentId = null,
  autoOpenReplies = false,
}) {
  const author = normalizeCommentAuthor(comment);
  const statusLower = String(comment.moderation_status || comment.status || '').toLowerCase();
  const isUnderReview = statusLower === 'under_review';
  const isRemoved = statusLower === 'removed';
  const isDeleted = statusLower === 'deleted';
  const isRoot = depth === 0;
  const avatarSize = isRoot ? 32 : 24;
  const gutterWidth = isRoot ? 32 : 24;
  const clampIndent = depth >= MAX_VISUAL_DEPTH;

  const [replies, setReplies] = useState(Array.isArray(comment.replies) ? comment.replies : []);
  const [open, setOpen] = useState(autoOpenReplies);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);

  const replyCount = Math.max(Number(comment.reply_count || 0), replies.length);
  const hasReplyToggle = replyCount > 0 || replies.length > 0;
  const isHighlighted = highlightCommentId != null && String(comment.id) === String(highlightCommentId);
  const effectiveRoot = rootParent || comment;

  useEffect(() => {
    if (Array.isArray(comment.replies) && comment.replies.length > 0) {
      setReplies(comment.replies);
    }
  }, [comment.replies]);

  const loadReplies = useCallback(async () => {
    if (loadingReplies) return;
    if (!isCommentsV2Enabled() && Array.isArray(comment.replies) && comment.replies.length > 0) {
      setReplies(comment.replies);
      return;
    }
    setLoadingReplies(true);
    setReplyError('');
    try {
      const page = await listCommentReplies(
        { contentType: entityType, contentId: entityId },
        comment.id,
        { limit: 20 },
      );
      setReplies(page.comments);
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (err) {
      console.error('Load replies failed:', err);
      setReplyError(err?.response?.status === 426
        ? 'Update the app to view replies for this content.'
        : 'Could not load replies.');
    } finally {
      setLoadingReplies(false);
    }
  }, [comment.id, comment.replies, entityId, entityType, loadingReplies]);

  useEffect(() => {
    if (autoOpenReplies) {
      setOpen(true);
      if (replies.length === 0 && replyCount > 0) loadReplies();
    }
  }, [autoOpenReplies]);

  useEffect(() => {
    if (!highlightCommentId) return;
    const hit = replies.find((r) => String(r.id) === String(highlightCommentId));
    if (hit) {
      window.dispatchEvent(new CustomEvent('fg:anchored-reply', { detail: { reply: hit, root: comment } }));
    }
  }, [replies, highlightCommentId, comment]);

  const loadMoreReplies = async () => {
    if (!nextCursor || !hasMore || loadingReplies) return;
    setLoadingReplies(true);
    setReplyError('');
    try {
      const page = await listCommentReplies(
        { contentType: entityType, contentId: entityId },
        comment.id,
        { limit: 20, cursor: nextCursor },
      );
      setReplies((previous) => {
        const known = new Set(previous.map((item) => item.id));
        return [...previous, ...page.comments.filter((item) => !known.has(item.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (err) {
      console.error('Load more replies failed:', err);
      setReplyError('Could not load more replies.');
    } finally {
      setLoadingReplies(false);
    }
  };

  useEffect(() => {
    if (!isRoot) return undefined;
    comment.__addReply = (reply) => {
      setReplies((previous) => [...previous, reply]);
      setOpen(true);
    };
    comment.__replaceReply = (reply) => {
      setReplies((previous) => previous.map((item) => (item.id === reply.id ? reply : item)));
    };
    comment.__removeReply = (replyId) => {
      setReplies((previous) => previous.filter((item) => item.id !== replyId));
    };
    return () => {
      delete comment.__addReply;
      delete comment.__replaceReply;
      delete comment.__removeReply;
    };
  });

  const handleToggleReplies = () => {
    if (!open && replies.length === 0 && replyCount > 0) loadReplies();
    setOpen((v) => !v);
  };

  const displayText = isRemoved
    ? '[This comment was removed for policy violations]'
    : isDeleted
      ? '[deleted]'
      : (comment.text || comment.body || '');

  return (
    <div
      id={`comment-${comment.id}`}
      tabIndex={-1}
      className="group"
      style={{
        padding: isRoot ? '10px 16px' : '2px 0 8px',
        ...(isHighlighted
          ? {
              background: 'var(--blue-dim, rgba(59, 124, 255, 0.12))',
              borderLeft: '3px solid var(--primary, #3B7CFF)',
              borderRadius: isRoot ? 0 : 8,
            }
          : null),
      }}
    >
      {/* Comment top row with avatar + continuation rail when replies exist */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
        <div style={{ width: gutterWidth, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <img
            src={author.avatar_url || '/default-profile.svg'}
            alt=""
            style={{
              width: avatarSize,
              height: avatarSize,
              borderRadius: '50%',
              objectFit: 'cover',
              flexShrink: 0,
              background: 'var(--s2)',
            }}
          />
          {hasReplyToggle && (
            <div
              aria-hidden="true"
              style={{
                flex: 1,
                width: 0,
                marginTop: 4,
                borderLeft: '1.25px solid var(--border-bright, var(--border))',
              }}
            />
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontWeight: 600,
                fontSize: isRoot ? '0.78rem' : '0.75rem',
                color: 'var(--sub)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {formatCommentHandle(author)}
            </span>
            <span aria-hidden="true" style={{ color: 'var(--sub)', fontSize: '0.75rem' }}>·</span>
            <span style={{ fontSize: '0.72rem', color: 'var(--sub)', flexShrink: 0 }}>
              {formatCommentAge(comment.created_at)}
              {comment.is_edited ? ' · edited' : ''}
            </span>
            {isUnderReview && (
              <span style={{ fontSize: '0.68rem', color: 'var(--warning, #F59E0B)', fontWeight: 700, flexShrink: 0 }}>
                [Under Review]
              </span>
            )}
            <div style={{ marginLeft: 'auto' }}>
              <CommentMenu
                comment={comment}
                currentUser={currentUser}
                entityType={entityType}
                entityId={entityId}
                parentId={isRoot ? null : effectiveRoot.id}
                onDelete={onDelete}
                onEdit={onEdit}
                onReply={(target) => onReply?.(target, isRoot ? null : effectiveRoot)}
              />
            </div>
          </div>

          <CommentBodyText
            text={displayText}
            isDeleted={isDeleted || isRemoved}
            fontSize={isRoot ? '0.875rem' : '0.84rem'}
          />

          {!isDeleted && !isRemoved && (
            <CommentMediaAttachments attachments={comment.attachments} isReply={!isRoot} />
          )}

          {capabilities.supportsTranslate && !isDeleted && !isRemoved && displayText && (
            <button
              type="button"
              style={{
                background: 'none',
                border: 'none',
                padding: '6px 0 0',
                color: 'var(--sub)',
                fontSize: '0.78rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Translate
            </button>
          )}

          {!isDeleted && !isRemoved && (
            <CommentActionRow
              comment={comment}
              currentUser={currentUser}
              entityType={entityType}
              entityId={entityId}
              parentId={isRoot ? null : effectiveRoot.id}
              capabilities={capabilities}
              creatorAvatarUrl={creatorAvatarUrl}
              onReply={(target) => onReply?.(target, isRoot ? null : effectiveRoot)}
              onLikeUpdated={onLikeUpdated}
            />
          )}
        </div>
      </div>

      {/* Collapsed toggle row */}
      {hasReplyToggle && !open && (
        <div style={{ display: 'flex', alignItems: 'stretch', minHeight: 40 }}>
          <ThreadElbowGutter gutterWidth={gutterWidth} elbowY={20} continuesBelow={false} />
          <button
            type="button"
            onClick={handleToggleReplies}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '0 8px',
              minHeight: 40,
              color: 'var(--text)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              borderRadius: 16,
            }}
            className="hover:bg-[var(--s2)]"
          >
            <span>{replyCount} {replyCount === 1 ? 'reply' : 'replies'}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      )}

      {/* Expanded replies + footer toggles */}
      {hasReplyToggle && open && (
        <div>
          {loadingReplies && replies.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'stretch', minHeight: 40 }}>
              <ThreadElbowGutter gutterWidth={gutterWidth} elbowY={20} continuesBelow={false} />
              <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0 8px', fontSize: '0.8rem', color: 'var(--sub)' }}>
                Loading replies…
              </span>
            </div>
          ) : (
            <>
              {replies.map((reply) => (
                <div key={reply.id} style={{ display: 'flex', alignItems: 'stretch' }}>
                  {!clampIndent && (
                    <ThreadElbowGutter gutterWidth={gutterWidth} elbowY={14} continuesBelow={true} />
                  )}
                  <div style={{ flex: 1, minWidth: 0, paddingLeft: clampIndent ? 0 : 4 }}>
                    <CommentNode
                      comment={reply}
                      depth={depth + 1}
                      rootParent={effectiveRoot}
                      currentUser={currentUser}
                      entityType={entityType}
                      entityId={entityId}
                      capabilities={capabilities}
                      creatorAvatarUrl={creatorAvatarUrl}
                      onDelete={onDelete}
                      onEdit={onEdit}
                      onReply={onReply}
                      onLikeUpdated={onLikeUpdated}
                      highlightCommentId={highlightCommentId}
                    />
                  </div>
                </div>
              ))}

              {replyError && (
                <div style={{ display: 'flex', alignItems: 'stretch', minHeight: 40 }}>
                  <ThreadElbowGutter gutterWidth={gutterWidth} elbowY={20} continuesBelow={true} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px' }}>
                    <span role="alert" style={{ color: 'var(--danger, #EF4444)', fontSize: '0.75rem' }}>{replyError}</span>
                    <button
                      type="button"
                      onClick={loadReplies}
                      style={{ background: 'none', border: 'none', color: 'var(--primary, #3B7CFF)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', minHeight: 36 }}
                    >
                      Retry
                    </button>
                  </div>
                </div>
              )}

              {hasMore && (
                <div style={{ display: 'flex', alignItems: 'stretch', minHeight: 40 }}>
                  <ThreadElbowGutter gutterWidth={gutterWidth} elbowY={20} continuesBelow={true} />
                  <button
                    type="button"
                    onClick={loadMoreReplies}
                    disabled={loadingReplies}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: loadingReplies ? 'default' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '0 8px',
                      minHeight: 40,
                      color: 'var(--text)',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      borderRadius: 16,
                    }}
                    className="hover:bg-[var(--s2)]"
                  >
                    <span>{loadingReplies ? 'Loading…' : 'more replies'}</span>
                    {!loadingReplies && (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    )}
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'stretch', minHeight: 40 }}>
                <ThreadElbowGutter gutterWidth={gutterWidth} elbowY={20} continuesBelow={false} />
                <button
                  type="button"
                  onClick={handleToggleReplies}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '0 8px',
                    minHeight: 40,
                    color: 'var(--sub)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    borderRadius: 16,
                  }}
                  className="hover:bg-[var(--s2)]"
                >
                  <span>Hide replies</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="18 15 12 9 6 15" />
                  </svg>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function CommentSheet({
  isOpen,
  onClose,
  entityId,
  entityType = 'post',
  user,
  highlightCommentId = null,
  parentCommentId = null,
  autoReply = false,
  inline = false,
  capped = false,
  capabilities = DEFAULT_COMMENT_CAPABILITIES,
  creatorAvatarUrl = null,
}) {
  const effectiveOpen = inline ? true : isOpen;
  const [comments, setComments] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [paginationError, setPaginationError] = useState('');
  const [totalCount, setTotalCount] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [selectedMedia, setSelectedMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [reloadVersion, setReloadVersion] = useState(0);
  const [editingComment, setEditingComment] = useState(null);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [shouldRender, setShouldRender] = useState(effectiveOpen);
  const [animate, setAnimate] = useState(inline);
  const [replyTo, setReplyTo] = useState(null);
  const [isDesktopDrawer, setIsDesktopDrawer] = useState(false);

  const sheetRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const sortRef = useRef(null);
  const mediaPreviewUrlsRef = useRef(new Set());
  const anchoredRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || inline) return undefined;
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktopDrawer(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [inline]);

  useEffect(() => () => {
    mediaPreviewUrlsRef.current.forEach((preview) => URL.revokeObjectURL(preview));
    mediaPreviewUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    if (inline) {
      setShouldRender(true);
      setAnimate(true);
      return undefined;
    }
    if (isOpen) {
      setShouldRender(true);
      const t = setTimeout(() => setAnimate(true), 16);
      return () => clearTimeout(t);
    }
    setAnimate(false);
    setSortMenuOpen(false);
    return undefined;
  }, [isOpen, inline]);

  useEffect(() => {
    if (!effectiveOpen || !entityId) return undefined;
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    setActionError('');
    setComments([]);
    setNextCursor(null);
    setHasMore(false);
    setPaginationError('');
    setTotalCount(null);
    getCommentCount({ contentType: entityType, contentId: entityId })
      .then((count) => { if (!cancelled && typeof count === 'number') setTotalCount(count); })
      .catch(() => {});
    listComments({ contentType: entityType, contentId: entityId }, { limit: 50 })
      .then((page) => {
        if (cancelled) return;
        setComments(page.comments);
        setNextCursor(page.nextCursor);
        setHasMore(page.hasMore);
        if (typeof page.count === 'number') {
          setTotalCount(page.count);
        } else if (!isCommentsV2Enabled()) {
          setTotalCount(page.comments.length);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(error?.response?.status === 426
          ? 'Update the app to view comments for this content.'
          : 'Could not load comments. Please try again.');
        console.error('Load comments failed:', error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [effectiveOpen, entityId, entityType, reloadVersion]);

  useEffect(() => {
    if (!sortMenuOpen) return undefined;
    const onPointer = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setSortMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [sortMenuOpen]);

  useEffect(() => {
    if (inline || !isOpen) return undefined;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    const prevPad = document.body.style.paddingRight;
    const sw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (sw > 0) document.body.style.paddingRight = `${sw}px`;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPad;
      window.removeEventListener('keydown', onKey);
      if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    };
  }, [inline, isOpen, onClose]);

  const handleReply = useCallback((targetComment, parentComment) => {
    const author = normalizeCommentAuthor(targetComment);
    setEditingComment(null);
    setReplyTo({ comment: targetComment, parent: parentComment || null });
    setNewComment(`@${author.username} `);
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!autoReply) return undefined;
    const h = (e) => handleReply(e.detail.reply, e.detail.root);
    window.addEventListener('fg:anchored-reply', h);
    return () => window.removeEventListener('fg:anchored-reply', h);
  }, [autoReply, handleReply]);

  useEffect(() => {
    if (!effectiveOpen || loading || !highlightCommentId || anchoredRef.current) return undefined;
    const root = comments.find((c) => String(c.id) === String(parentCommentId || highlightCommentId));
    const target = root && String(root.id) === String(highlightCommentId) ? root : null;
    const t = setTimeout(() => {
      const el = document.getElementById(`comment-${highlightCommentId}`);
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.focus?.({ preventScroll: true });
        anchoredRef.current = true;
        if (autoReply && target) handleReply(target);
        else if (autoReply && root) setTimeout(() => textareaRef.current?.focus(), 350);
      }
    }, parentCommentId ? 500 : 80);
    return () => clearTimeout(t);
  }, [effectiveOpen, loading, comments, highlightCommentId, parentCommentId, autoReply, handleReply]);

  useEffect(() => {
    if (!inline && isOpen && shouldRender && !highlightCommentId) {
      const t = setTimeout(() => textareaRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [inline, isOpen, shouldRender, highlightCommentId]);

  const handleEdit = useCallback((comment, parentId = null) => {
    setReplyTo(null);
    setEditingComment({ comment, parentId });
    setNewComment(comment.text || comment.body || '');
    textareaRef.current?.focus();
  }, []);

  const cancelReply = () => {
    setReplyTo(null);
    setEditingComment(null);
    setNewComment('');
  };

  const handleMediaSelected = (event) => {
    const incoming = Array.from(event.target.files || []);
    event.target.value = '';
    const valid = incoming.filter(
      (file) => ['image/gif', 'image/png', 'image/jpeg', 'image/webp'].includes(file.type) && file.size > 0 && file.size <= 2 * 1024 * 1024,
    );
    if (valid.length !== incoming.length) setActionError('Choose JPEG, PNG, WebP, or GIF files up to 2 MB each.');
    const remaining = Math.max(0, 3 - selectedMedia.length);
    if (incoming.length > remaining) setActionError('A comment can include up to three images.');
    const next = valid.slice(0, remaining).map((file) => {
      const preview = URL.createObjectURL(file);
      mediaPreviewUrlsRef.current.add(preview);
      return { file, preview, kind: file.type === 'image/gif' ? 'gif' : 'image' };
    });
    setSelectedMedia((previous) => [...previous, ...next]);
  };

  const removeSelectedMedia = (index) => {
    setSelectedMedia((previous) => {
      const removed = previous[index];
      if (removed) {
        URL.revokeObjectURL(removed.preview);
        mediaPreviewUrlsRef.current.delete(removed.preview);
      }
      return previous.filter((_, itemIndex) => itemIndex !== index);
    });
  };

  const handleLoadMore = async () => {
    if (!nextCursor || !hasMore || loadingMore) return;
    setLoadingMore(true);
    setPaginationError('');
    try {
      const page = await listComments(
        { contentType: entityType, contentId: entityId },
        { limit: 50, cursor: nextCursor },
      );
      setComments((previous) => {
        const existingIds = new Set(previous.map((comment) => comment.id));
        return [...previous, ...page.comments.filter((comment) => !existingIds.has(comment.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (error) {
      console.error('Load more comments failed:', error);
      setPaginationError(error?.response?.status === 426
        ? 'Update the app to load more comments.'
        : 'Could not load more comments. Try again.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handlePost = async (e) => {
    if (e) e.preventDefault();
    const text = newComment.trim();
    if ((!text && selectedMedia.length === 0) || !user || posting || (editingComment && !text)) return;

    const target = { contentType: entityType, contentId: entityId };
    setPosting(true);
    setLoadError('');
    setActionError('');
    try {
      if (editingComment) {
        const saved = await editComment(target, editingComment.comment.id, {
          text,
          parentId: editingComment.parentId,
        });
        const updated = {
          ...editingComment.comment,
          ...(saved || {}),
          text: saved?.text ?? text,
          is_edited: true,
        };
        if (editingComment.parentId) {
          const root = comments.find((comment) => comment.id === editingComment.parentId);
          root?.__replaceReply?.(updated);
          setComments((previous) => previous.map((comment) => (comment.id === editingComment.parentId
            ? {
                ...comment,
                replies: Array.isArray(comment.replies)
                  ? comment.replies.map((reply) => (reply.id === updated.id ? updated : reply))
                  : comment.replies,
              }
            : comment)));
        } else {
          setComments((previous) => previous.map((comment) => (comment.id === updated.id ? updated : comment)));
        }
      } else {
        const rootComment = replyTo ? (replyTo.parent || replyTo.comment) : null;
        const parentId = rootComment?.id || null;
        const mediaFingerprint = selectedMedia.map(({ file }) => `${file.name}:${file.size}:${file.lastModified}`).join('|');
        const ulid = isCommentsV2Enabled()
          ? getPendingCommentUlid(target, user.id, `${text}\n${mediaFingerprint}`, parentId)
          : undefined;
        const saved = await createComment(target, {
          text,
          parentId,
          ulid,
          files: selectedMedia.map(({ file }) => file),
          attachmentKinds: selectedMedia.map(({ kind }) => kind),
        });
        setTotalCount((count) => {
          if (typeof count === 'number') return count + 1;
          return isCommentsV2Enabled() ? count : comments.length + 1;
        });
        if (isCommentsV2Enabled()) {
          clearPendingCommentUlid(target, user.id, parentId, ulid);
        }
        const persisted = {
          ...(saved || {}),
          id: String(saved?.id || saved?.ulid || ulid || ''),
          user_id: saved?.user_id || user.id,
          author_name: saved?.author_name || user.name,
          author_username: saved?.author_username || user.username,
          author_avatar_url: saved?.author_avatar_url || user.avatar_url,
          author_avatar: saved?.author_avatar_url || user.avatar_url,
          created_at: saved?.created_at || new Date().toISOString(),
          text: saved?.text ?? text,
          status: saved?.status || 'ACTIVE',
          reply_count: Number(saved?.reply_count || 0),
          likes_count: Number(saved?.likes_count || 0),
          is_liked: false,
        };
        if (rootComment) {
          if (rootComment.__addReply) rootComment.__addReply(persisted);
          setComments((previous) => previous.map((comment) => (comment.id === rootComment.id
            ? { ...comment, reply_count: Number(comment.reply_count || 0) + 1 }
            : comment)));
        } else {
          setComments((previous) => [persisted, ...previous]);
        }
      }
      setNewComment('');
      setReplyTo(null);
      setEditingComment(null);
      selectedMedia.forEach(({ preview }) => {
        URL.revokeObjectURL(preview);
        mediaPreviewUrlsRef.current.delete(preview);
      });
      setSelectedMedia([]);
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
    } catch (err) {
      console.error('Comment action failed:', err);
      setActionError(err?.response?.status === 426
        ? 'Update the app to manage comments for this content.'
        : (err?.response?.data?.message || 'Could not save your comment. Please try again.'));
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteComment = (id, parentId = null) => {
    setTotalCount((count) => {
      if (typeof count === 'number') return Math.max(0, count - 1);
      return isCommentsV2Enabled() ? count : Math.max(0, comments.length - 1);
    });
    if (parentId) {
      const root = comments.find((comment) => comment.id === parentId);
      root?.__removeReply?.(id);
      setComments((previous) => previous.map((comment) => (comment.id === parentId
        ? { ...comment, reply_count: Math.max(0, Number(comment.reply_count || 0) - 1) }
        : comment)));
      return;
    }
    setComments((previous) => previous.filter((comment) => comment.id !== id));
  };

  const handleLikeUpdated = (commentId, liked, likesCount, parentId) => {
    setComments((previous) => previous.map((item) => {
      if (!parentId && item.id === commentId) {
        return { ...item, is_liked: liked, likes_count: likesCount };
      }
      if (parentId && item.id === parentId && Array.isArray(item.replies)) {
        return {
          ...item,
          replies: item.replies.map((reply) => (
            reply.id === commentId ? { ...reply, is_liked: liked, likes_count: likesCount } : reply
          )),
        };
      }
      return item;
    }));
  };

  const panelContent = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: capped ? 'auto' : inline ? 'auto' : '100%',
        maxHeight: capped ? 'min(640px, calc(100dvh - 220px))' : undefined,
        width: '100%',
        background: 'var(--surface)',
        color: 'var(--text)',
        borderRadius: inline ? 16 : undefined,
        border: inline ? '1px solid var(--border)' : undefined,
        overflow: capped ? 'hidden' : inline ? 'visible' : 'hidden',
      }}
    >
      {/* Grabber pill (mobile overlay sheet) */}
      {!inline && !isDesktopDrawer && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close comments"
          style={{
            width: '100%',
            padding: '10px 0 4px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            flexShrink: 0,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <span style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--border-bright, var(--border))' }} />
        </button>
      )}

      {/* Sticky Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 6px 6px 16px',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0 }}>
          <h3
            style={{
              margin: 0,
              fontSize: 'clamp(1.0625rem, 1.4vw, 1.2rem)',
              fontWeight: 700,
              color: 'var(--text)',
              fontFamily: 'var(--font-display)',
              letterSpacing: '-0.01em',
            }}
          >
            Comments
          </h3>
          <span style={{ fontSize: '0.875rem', color: 'var(--sub)', fontVariantNumeric: 'tabular-nums' }}>
            {typeof totalCount === 'number'
              ? formatCompactCommentCount(totalCount)
              : (isCommentsV2Enabled() ? '—' : formatCompactCommentCount(comments.length))}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <div ref={sortRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setSortMenuOpen((v) => !v)}
              aria-label="Sort comments"
              aria-expanded={sortMenuOpen}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text)',
                width: 44,
                height: 44,
                borderRadius: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              className="hover:bg-[var(--s2)]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="4" y1="7" x2="20" y2="7" />
                <circle cx="9" cy="7" r="2" fill="var(--surface)" />
                <line x1="4" y1="17" x2="20" y2="17" />
                <circle cx="15" cy="17" r="2" fill="var(--surface)" />
              </svg>
            </button>

            {sortMenuOpen && (
              <div
                role="menu"
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: 4,
                  minWidth: 210,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  boxShadow: 'var(--shadow-md)',
                  zIndex: 210,
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked="true"
                  onClick={() => setSortMenuOpen(false)}
                  style={{
                    width: '100%',
                    minHeight: 44,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                  className="hover:bg-[var(--s2)]"
                >
                  <span>Newest first</span>
                  <span aria-hidden="true" style={{ color: 'var(--primary, #3B7CFF)' }}>✓</span>
                </button>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked="false"
                  disabled={!capabilities.supportsSortTop}
                  style={{
                    width: '100%',
                    minHeight: 44,
                    padding: '10px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--sub)',
                    fontSize: '0.84rem',
                    opacity: capabilities.supportsSortTop ? 1 : 0.6,
                    cursor: capabilities.supportsSortTop ? 'pointer' : 'not-allowed',
                  }}
                >
                  <span>Top comments</span>
                  {!capabilities.supportsSortTop && (
                    <span style={{ fontSize: '0.7rem' }}>Not yet supported by server</span>
                  )}
                </button>
              </div>
            )}
          </div>

          {!inline && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comments"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text)',
                width: 44,
                height: 44,
                borderRadius: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              className="hover:bg-[var(--s2)]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Thread List (zero horizontal dividers between threads) */}
      <div
        style={{
          flex: capped ? '0 1 auto' : inline ? undefined : 1,
          minHeight: 0,
          overflowY: capped ? 'auto' : inline ? 'visible' : 'auto',
          overscrollBehavior: 'contain',
          paddingTop: 4,
          paddingBottom: 12,
        }}
      >
        {loading ? (
          <CommentThreadSkeleton />
        ) : loadError ? (
          <div role="alert" style={{ margin: 24, padding: 16, border: '1px solid var(--border)', borderRadius: 12, color: 'var(--sub)', textAlign: 'center' }}>
            <p style={{ margin: '0 0 12px' }}>{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadVersion((value) => value + 1)}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 8,
                minHeight: 40,
                padding: '8px 14px',
                background: 'var(--surface)',
                color: 'var(--text)',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Try again
            </button>
          </div>
        ) : comments.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: capped ? '28px 24px' : '48px 24px', textAlign: 'center' }}>
            <p style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--text)', margin: '0 0 6px' }}>No comments yet</p>
            <p style={{ fontSize: '0.84rem', color: 'var(--sub)', margin: 0 }}>Be the first to share your thoughts.</p>
          </div>
        ) : (
          comments.map((comment) => (
            <CommentNode
              key={comment.id}
              comment={comment}
              depth={0}
              currentUser={user}
              entityType={entityType}
              entityId={entityId}
              capabilities={capabilities}
              creatorAvatarUrl={creatorAvatarUrl}
              onDelete={handleDeleteComment}
              onEdit={handleEdit}
              onReply={handleReply}
              onLikeUpdated={handleLikeUpdated}
              highlightCommentId={highlightCommentId}
              autoOpenReplies={parentCommentId != null && String(comment.id) === String(parentCommentId)}
            />
          ))
        )}

        {!loading && !loadError && hasMore && (
          <div style={{ padding: '8px 16px 12px', textAlign: 'center' }}>
            {paginationError && <p role="alert" style={{ color: 'var(--danger, #EF4444)', fontSize: '0.75rem', margin: '0 0 8px' }}>{paginationError}</p>}
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loadingMore}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 999,
                minHeight: 40,
                padding: '8px 16px',
                background: 'var(--surface)',
                color: 'var(--text)',
                fontSize: '0.8125rem',
                fontWeight: 600,
                cursor: loadingMore ? 'default' : 'pointer',
              }}
            >
              {loadingMore ? 'Loading…' : 'More comments'}
            </button>
          </div>
        )}
      </div>

      {/* Reply / Edit Context Banner */}
      {(replyTo || editingComment) && (
        <div
          style={{
            padding: '6px 16px',
            background: 'var(--s2)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: '0.78rem', color: 'var(--sub)' }}>
            {editingComment
              ? 'Editing your comment'
              : <>Replying to <strong style={{ color: 'var(--text)' }}>{formatCommentHandle(normalizeCommentAuthor(replyTo.comment))}</strong></>}
          </span>
          <button
            type="button"
            onClick={cancelReply}
            aria-label={editingComment ? 'Cancel edit' : 'Cancel reply'}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--sub)',
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 999,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      )}

      {/* Pinned Composer Bar */}
      <div
        style={{
          borderTop: '1px solid var(--border)',
          padding: '10px 14px calc(10px + env(safe-area-inset-bottom))',
          flexShrink: 0,
          background: 'var(--surface)',
        }}
      >
        {actionError && <p role="alert" style={{ color: 'var(--danger, #EF4444)', fontSize: '0.75rem', margin: '0 0 8px' }}>{actionError}</p>}

        {selectedMedia.length > 0 && (
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 10 }}>
            {selectedMedia.map(({ file, preview, kind }, index) => (
              <div key={`${file.name}-${file.lastModified}-${index}`} style={{ position: 'relative', flex: '0 0 64px' }}>
                <img src={preview} alt={`${kind} preview`} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />
                <button
                  type="button"
                  onClick={() => removeSelectedMedia(index)}
                  aria-label="Remove attachment"
                  style={{ position: 'absolute', top: -6, right: -6, width: 22, height: 22, border: 0, borderRadius: '50%', background: 'var(--text)', color: 'var(--surface)', cursor: 'pointer' }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {user ? (
          <form onSubmit={handlePost} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input ref={fileInputRef} type="file" accept="image/gif,image/png,image/jpeg,image/webp" multiple hidden onChange={handleMediaSelected} />
            <img
              src={user.avatar_url || '/default-profile.svg'}
              alt=""
              style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, background: 'var(--s2)' }}
            />
            <div
              style={{
                flex: 1,
                background: 'var(--bg)',
                border: '1px solid var(--border-bright, var(--border))',
                borderRadius: 22,
                padding: '6px 10px 6px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                minHeight: 42,
              }}
              className="focus-within:!border-[var(--primary)]"
            >
              {isCommentsV2Enabled() && !editingComment && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach photo or GIF"
                  title="Attach photo or GIF"
                  style={{
                    border: 0,
                    background: 'transparent',
                    color: 'var(--sub)',
                    cursor: 'pointer',
                    minWidth: 32,
                    minHeight: 32,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="m21 15-5-5L5 21" />
                  </svg>
                </button>
              )}
              <textarea
                ref={textareaRef}
                value={newComment}
                onChange={(e) => setNewComment(clampInput(e.target.value, INPUT_LIMITS.comment, { multiline: true }))}
                maxLength={INPUT_LIMITS.comment}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handlePost();
                  }
                }}
                onInput={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`;
                }}
                placeholder={replyTo ? `Reply to ${formatCommentHandle(normalizeCommentAuthor(replyTo.comment))}…` : 'Add a comment…'}
                rows={1}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  resize: 'none',
                  overflow: 'auto',
                  fontSize: '0.875rem',
                  color: 'var(--text)',
                  lineHeight: 1.4,
                  fontFamily: 'var(--font-body)',
                  padding: 0,
                  maxHeight: 96,
                }}
              />
              {(newComment.trim().length > 0 || selectedMedia.length > 0 || posting) && (
                <button
                  type="submit"
                  disabled={posting}
                  aria-label="Send comment"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    border: 'none',
                    cursor: posting ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    background: 'var(--primary, #3B7CFF)',
                    color: '#FFFFFF',
                  }}
                >
                  {posting ? '…' : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                  )}
                </button>
              )}
            </div>
          </form>
        ) : (
          <div style={{ textAlign: 'center', padding: '10px 14px', background: 'var(--s2)', borderRadius: 12, border: '1px solid var(--border)' }}>
            <a
              href={`/login?next=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : '')}`}
              style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--primary, #3B7CFF)' }}
              className="hover:underline"
            >
              Log in to join the conversation
            </a>
          </div>
        )}
      </div>
    </div>
  );

  if (inline) {
    return (
      <section aria-label="Comments" className={capped ? 'vd-comments-capped' : undefined} style={{ width: '100%', maxWidth: capped ? '100%' : '52rem' }}>
        {panelContent}
      </section>
    );
  }

  if (!shouldRender || typeof document === 'undefined') return null;

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, overscrollBehavior: 'none', pointerEvents: 'none' }}>
      <div
        onClick={onClose}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.58)',
          pointerEvents: 'auto',
          zIndex: 9998,
          opacity: animate ? 1 : 0,
          transition: 'opacity 220ms ease',
        }}
        className="motion-reduce:!transition-none"
      />

      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Comments"
        onTransitionEnd={() => { if (!isOpen) setShouldRender(false); }}
        className="motion-reduce:!transition-none"
        style={{
          position: 'fixed',
          zIndex: 9999,
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-modal)',
          transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          ...(isDesktopDrawer
            ? {
                top: 0,
                bottom: 0,
                right: 0,
                left: 'auto',
                width: 'min(440px, 92vw)',
                height: '100dvh',
                borderLeft: '1px solid var(--border)',
                transform: animate ? 'translateX(0)' : 'translateX(100%)',
              }
            : {
                bottom: 0,
                left: 0,
                right: 0,
                height: 'min(76dvh, 720px)',
                borderRadius: '16px 16px 0 0',
                borderTop: '1px solid var(--border)',
                transform: animate ? 'translateY(0)' : 'translateY(100%)',
              }),
        }}
      >
        {panelContent}
      </div>
    </div>,
    document.body,
  );
}
