// frontend/src/components/videos/VideoComments.jsx
// Threaded comments with likes, replies, and live post.

import { useState, useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { DARK as D, LIGHT as L } from '../../styles/tokens';
import api from '../../api/axios';
import { toggleGraphQLVideoCommentLike } from '../../api/graphql';
import CommentSheet from '../ui/CommentSheet';
import {
  clearPendingCommentUlid,
  createComment,
  getPendingCommentUlid,
  getCommentCount,
  isCommentsV2Enabled,
  listCommentReplies,
  listComments,
  toggleCommentLike,
} from '../../api/comments';
import ClapIcon from '../icons/ClapIcon';

function useT() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const base = isDark ? D : L;
  return {
    isDark,
    bg:       isDark ? D.card       : L.surface,
    s2:       isDark ? D.bg3        : L.s2,
    border:   isDark ? D.cardBorder : 'rgba(0,0,0,0.08)',
    text:     base.txt,
    sub:      base.txt2,
    muted:    base.txt3,
    purple:   base.accent,
    purpleDim:isDark ? 'rgba(138,43,255,0.18)' : 'rgba(110,0,255,0.10)',
    inputBg:  isDark ? 'rgba(255,255,255,0.04)' : '#F0F1F4',
    inputBorder: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)',
  };
}

function timeAgo(date) {
  if (!date) return '';
  const m = Math.floor((Date.now() - new Date(date)) / 60000);
  if (m < 60)   return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

function Avatar({ src, name, size = 32 }) {
  return <img src={src || '/default-profile.svg'} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, background: '#fff' }} />;
}

function CommentItem({ comment, videoId, t, user, onReplyPosted }) {
  const [liked, setLiked]         = useState(Boolean(comment.is_liked ?? comment.viewer_liked));
  const [likes, setLikes]         = useState(Math.max(0, Number(comment.likes_count || 0)));
  const [showReplies, setShow]    = useState(false);
  const [replies, setReplies]     = useState([]);
  const [loadingR, setLoadingR]   = useState(false);
  const [replying, setReplying]   = useState(false);
  const [replyText, setReplyText] = useState('');
  const [posting, setPosting]     = useState(false);
  const loadReplies = async () => {
    if (loadingR) return;
    if (comment.replies && comment.replies.length > 0) {
      setReplies(comment.replies);
      return;
    }
    setLoadingR(true);
    try {
      const page = await listCommentReplies({ contentType: 'video', contentId: videoId }, comment.id, { limit: 20 });
      setReplies(page.comments);
    } catch (error) {
      console.error('Load video comment replies failed:', error);
    } finally {
      setLoadingR(false);
    }
  };

  const toggleReplies = () => {
    if (!showReplies && !replies.length) loadReplies();
    setShow(p => !p);
  };

  const handleLike = async () => {
    if (!user) return;
    const prevLiked = liked;
    const prevLikes = likes;
    const next = !prevLiked;
    setLiked(next);
    setLikes((l) => Math.max(0, l + (next ? 1 : -1)));
    try {
      if (isCommentsV2Enabled()) {
        const res = await toggleCommentLike({ contentType: 'video', contentId: videoId }, comment.id);
        setLiked(res.liked);
        setLikes(res.likes_count);
      } else {
        await toggleGraphQLVideoCommentLike(comment.id);
      }
    } catch {
      if (!isCommentsV2Enabled()) {
        try {
          await api.post(`/videos/${videoId}/comments/${comment.id}/like`);
          return;
        } catch {
          // rollback below
        }
      }
      setLiked(prevLiked);
      setLikes(prevLikes);
    }
  };

  const postReply = async () => {
    const text = replyText.trim();
    if (!text || posting) return;
    setPosting(true);
    const target = { contentType: 'video', contentId: videoId };
    const ulid = isCommentsV2Enabled()
      ? getPendingCommentUlid(target, user?.id, text, comment.id)
      : undefined;
    try {
      const saved = await createComment(target, { text, parentId: comment.id, ulid });
      if (isCommentsV2Enabled()) clearPendingCommentUlid(target, user?.id, comment.id, ulid);
      setReplies((previous) => [...previous, {
        ...(saved || {}),
        id: String(saved?.id || saved?.ulid || ulid || ''),
        text: saved?.text ?? text,
        user_id: saved?.user_id || user?.id,
        author_name: saved?.author_name || user?.name,
        author_username: saved?.author_username || user?.username,
        author_avatar: saved?.author_avatar_url || user?.avatar_url,
        created_at: saved?.created_at || new Date().toISOString(),
      }]);
      setReplyText('');
      setReplying(false);
      setShow(true);
      onReplyPosted?.();
    } catch (error) {
      console.error('Post video reply failed:', error);
    } finally {
      setPosting(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
      <Avatar src={comment.author_avatar_url || comment.author_avatar} name={comment.author_name} />
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: t.text, fontFamily: "'Geist',sans-serif" }}>{comment.author_name}</span>
          <span style={{ fontSize: 11, color: t.muted, fontFamily: "'JetBrains Mono',monospace" }}>{timeAgo(comment.created_at)}</span>
        </div>

        {/* Text */}
        <p style={{ fontSize: 13, color: t.sub, lineHeight: 1.6, margin: '0 0 8px', wordBreak: 'break-word', fontFamily: "'Geist',sans-serif" }}>
          {comment.text}
        </p>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginLeft: -6 }}>
          <button onClick={handleLike} aria-pressed={liked} style={{ background: 'none', border: 'none', cursor: 'pointer', color: liked ? t.purple : t.muted, display: 'flex', alignItems: 'center', gap: 3, padding: 0 }}>
            <ClapIcon size={16} color="currentColor" filled={liked} />
            {likes > 0 && <span style={{ fontSize: 11, fontFamily: "'Geist',sans-serif" }}>{likes}</span>}
          </button>
          {user && (
            <button onClick={() => setReplying(p => !p)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: 99, color: t.muted, fontSize: 12, fontFamily: "'Geist',sans-serif", transition: 'color 0.15s' }}>
              Reply
            </button>
          )}
          {comment.reply_count > 0 && (
            <button onClick={toggleReplies}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: 99, color: t.purple, fontSize: 11, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace" }}>
              {showReplies ? '▲ hide' : `▼ ${comment.reply_count} repl${comment.reply_count === 1 ? 'y' : 'ies'}`}
            </button>
          )}
        </div>

        {/* Reply input */}
        {replying && (
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <Avatar src={user?.avatar_url} name={user?.name} size={28} />
            <div style={{ flex: 1, display: 'flex', gap: 6 }}>
              <input
                autoFocus
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && postReply()}
                placeholder="Add a reply…"
                style={{ flex: 1, background: t.inputBg, border: `1px solid ${t.inputBorder}`, borderRadius: 8, padding: '7px 12px', fontSize: 13, color: t.text, outline: 'none', fontFamily: "'Geist',sans-serif" }}
              />
              <button onClick={postReply} disabled={posting || !replyText.trim()}
                style={{ background: t.purple, color: '#fff', border: 'none', borderRadius: 8, padding: '7px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', opacity: (!replyText.trim() || posting) ? 0.5 : 1 }}>
                {posting ? '…' : '↑'}
              </button>
            </div>
          </div>
        )}

        {/* Replies */}
        {showReplies && (
          <div style={{ marginTop: 12, paddingLeft: 12, borderLeft: `2px solid ${t.purple}30` }}>
            {loadingR
              ? <div className="skeleton" style={{ height: 40, borderRadius: 8 }} />
              : replies.map(r => (
                  <div key={r.id} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                    <Avatar src={r.author_avatar_url || r.author_avatar} name={r.author_name} size={24} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: t.text, fontFamily: "'Geist',sans-serif" }}>{r.author_name}</span>
                        <span style={{ fontSize: 10, color: t.muted, fontFamily: "'JetBrains Mono',monospace" }}>{timeAgo(r.created_at)}</span>
                      </div>
                      <p style={{ fontSize: 12, color: t.sub, lineHeight: 1.55, margin: 0, wordBreak: 'break-word' }}>{r.text}</p>
                    </div>
                  </div>
                ))
            }
          </div>
        )}
      </div>
    </div>
  );
}

export default function VideoComments({ videoId }) {
  const t = useT();
  const { user } = useAuth();
  const [comments, setComments]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [text, setText]           = useState('');
  const [posting, setPosting]     = useState(false);
  const [isV2SheetOpen, setIsV2SheetOpen] = useState(false);
  const [v2Count, setV2Count] = useState(null);
  const [isDesktopInline, setIsDesktopInline] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktopInline(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (!videoId) return;
    if (isCommentsV2Enabled()) {
      let cancelled = false;
      getCommentCount({ contentType: 'video', contentId: videoId })
        .then((count) => { if (!cancelled && typeof count === 'number') setV2Count(count); })
        .catch((error) => console.error('Load video comment count failed:', error));
      return () => { cancelled = true; };
    }
    let cancelled = false;
    setLoading(true);

    const loadComments = async () => {
      try {
        const page = await listComments({ contentType: 'video', contentId: videoId }, { limit: 50 });
        if (!cancelled) setComments(page.comments);
      } catch (error) {
        if (!cancelled) console.error('Load video comments failed:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadComments();
    return () => { cancelled = true; };
  }, [videoId, isV2SheetOpen]);

  if (isCommentsV2Enabled()) {
    if (isDesktopInline) {
      return (
        <div style={{ marginTop: 24 }}>
          <CommentSheet
            inline
            isOpen
            entityId={videoId}
            entityType="video"
            user={user}
          />
        </div>
      );
    }
    return (
      <div style={{ marginTop: 24 }}>
        <button
          type="button"
          onClick={() => setIsV2SheetOpen(true)}
          style={{
            background: t.inputBg,
            border: `1px solid ${t.inputBorder}`,
            borderRadius: 999,
            minHeight: 44,
            padding: '10px 16px',
            color: t.text,
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Comments{typeof v2Count === 'number' ? ` · ${v2Count}` : ''}
        </button>
        <CommentSheet
          isOpen={isV2SheetOpen}
          onClose={() => setIsV2SheetOpen(false)}
          entityId={videoId}
          entityType="video"
          user={user}
        />
      </div>
    );
  }
  const post = async () => {
    const commentText = text.trim();
    if (!commentText || posting) return;
    setPosting(true);
    const target = { contentType: 'video', contentId: videoId };
    const ulid = isCommentsV2Enabled()
      ? getPendingCommentUlid(target, user?.id, commentText)
      : undefined;
    try {
      const saved = await createComment(target, { text: commentText, ulid });
      if (isCommentsV2Enabled()) clearPendingCommentUlid(target, user?.id, null, ulid);
      setComments((previous) => [{
        ...(saved || {}),
        id: String(saved?.id || saved?.ulid || ulid || ''),
        text: saved?.text ?? commentText,
        user_id: saved?.user_id || user?.id,
        author_name: saved?.author_name || user?.name,
        author_username: saved?.author_username || user?.username,
        author_avatar: saved?.author_avatar_url || user?.avatar_url,
        created_at: saved?.created_at || new Date().toISOString(),
        reply_count: Number(saved?.reply_count || 0),
      }, ...previous]);
      setText('');
    } catch (error) {
      console.error('Post video comment failed:', error);
    } finally {
      setPosting(false);
    }
  };

  return (
    <div style={{ marginTop: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <span style={{ fontFamily: "'Clash Display',sans-serif", fontSize: 16, fontWeight: 700, color: t.text, letterSpacing: '-0.02em' }}>
          Comments
        </span>
        {!loading && (
          <span style={{ background: t.purpleDim, border: `1px solid ${t.purple}30`, borderRadius: 6, padding: '2px 8px', fontSize: 11, color: t.purple, fontFamily: "'JetBrains Mono',monospace", fontWeight: 600 }}>
            {comments.length}
          </span>
        )}
      </div>

      {/* Input */}
      {user && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
          <Avatar src={user.avatar_url} name={user.name} size={36} />
          <div style={{ flex: 1, display: 'flex', gap: 8 }}>
            <textarea
              ref={inputRef}
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && e.ctrlKey && post()}
              placeholder="Add a comment… (Ctrl+Enter to post)"
              rows={2}
              style={{
                flex: 1, background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                borderRadius: 10, padding: '10px 14px', fontSize: 13, color: t.text,
                outline: 'none', resize: 'none', fontFamily: "'Geist',sans-serif",
                lineHeight: 1.5, transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = t.purple}
              onBlur={e => e.target.style.borderColor = t.inputBorder}
            />
            <button onClick={post} disabled={posting || !text.trim()}
              style={{
                background: `linear-gradient(135deg,#00B4D8,${t.purple})`,
                color: '#fff', border: 'none', borderRadius: 10,
                padding: '0 18px', fontSize: 13, fontWeight: 700,
                cursor: 'pointer', opacity: (!text.trim() || posting) ? 0.5 : 1,
                transition: 'opacity 0.15s', alignSelf: 'stretch',
              }}>
              {posting ? '…' : 'Post'}
            </button>
          </div>
        </div>
      )}

      {/* Comment list */}
      <div>
        {loading
          ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                <div className="skeleton" style={{ width: 32, height: 32, borderRadius: '50%', flexShrink: 0 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="skeleton" style={{ height: 12, width: '30%' }} />
                  <div className="skeleton" style={{ height: 12, width: '80%' }} />
                  <div className="skeleton" style={{ height: 12, width: '60%' }} />
                </div>
              </div>
            ))
          : comments.length === 0
            ? <p style={{ color: t.muted, fontSize: 13, fontFamily: "'Geist',sans-serif", textAlign: 'center', padding: '24px 0' }}>
                No comments yet. Be the first!
              </p>
            : comments.map(c => (
                <CommentItem
                  key={c.id}
                  comment={c}
                  videoId={videoId}
                  t={t}
                  user={user}
                  onReplyPosted={() => {}}
                />
              ))
        }
      </div>
    </div>
  );
}
