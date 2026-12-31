import { useCallback, useEffect, useMemo, useRef, useState, Fragment } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useLocation } from 'react-router-dom';
import { Loader2, Sparkles, UserPlus, Check, ArrowRight, Users } from 'lucide-react';
import { parsePostOverlayParams } from '../utils/overlayUrl';
import NoIndex from '../components/seo/NoIndex';
import StoryBar from '../components/stories/StoryBar';
import PostCard from '../components/posts/PostCard';
import { PostCardSkeleton } from '../components/ui/Skeleton';
import api from '../api/axios';
import { getGraphQLFeed, getGraphQLSuggestedCreators, getGraphQLPostBySlugOrId } from '../api/graphql';
import { useAuth } from '../context/AuthContext';
import telemetry from '../services/telemetry/telemetryClient';
import './feed-postcard.css';

// ─── Verified Badge (Instagram/Twitter style blue check badge) ────────────────
const VerifiedBadge = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, marginLeft: 4 }}
  >
    <circle cx="12" cy="12" r="10" fill="#0095f6" />
    <path d="M8.5 12.5l2.5 2.5 5-5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ─── Suggested User Row Component (Exact Match to Reference Design) ───────────
function SuggestedUserRow({ builder, currentUser, followPending, onToggleFollow }) {
  const canFollow = currentUser && currentUser.username !== builder.username;
  const isFollowing = Boolean(builder.is_following);
  const isPending = Boolean(followPending);
  const mutual = builder.mutual_follower;
  const isVerified = Boolean(
    builder.is_verified ||
    builder.account_type === 'mentor' ||
    builder.account_type === 'creator' ||
    builder.account_type === 'admin'
  );

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '7px 0',
        gap: 12,
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <Link
        to={`/u/${builder.username}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          minWidth: 0,
          flex: 1,
          textDecoration: 'none',
        }}
      >
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <img
            src={builder.avatar_url || '/default-profile.svg'}
            alt={builder.username}
            width={44}
            height={44}
            loading="lazy"
            decoding="async"
            style={{
              borderRadius: '50%',
              objectFit: 'cover',
              border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
              background: 'var(--s3, #1e293b)',
              display: 'block',
            }}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/default-profile.svg';
            }}
          />
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span
              style={{
                color: 'var(--text, #f8fafc)',
                fontWeight: 600,
                fontSize: 13.5,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                lineHeight: 1.3,
              }}
            >
              {builder.name || builder.username}
            </span>
            {isVerified && <VerifiedBadge />}
          </div>

          <div
            style={{
              margin: '2px 0 0',
              color: 'var(--dim, #8e8e8e)',
              fontSize: 11.5,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              lineHeight: 1.3,
            }}
          >
            {mutual ? (
              <>
                <img
                  src={mutual.avatar_url || '/default-profile.svg'}
                  alt=""
                  width={14}
                  height={14}
                  loading="lazy" decoding="async"
                  style={{
                    borderRadius: '50%',
                    objectFit: 'cover',
                    flexShrink: 0,
                    border: '1px solid var(--border, rgba(255,255,255,0.15))',
                  }}
                />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Followed by {mutual.username}
                </span>
              </>
            ) : (
              <span>Suggested for you</span>
            )}
          </div>
        </div>
      </Link>

      <div style={{ marginLeft: 8, flexShrink: 0 }}>
        {canFollow ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFollow(builder);
            }}
            disabled={isPending}
            style={{
              border: isFollowing ? '1px solid var(--border, rgba(255, 255, 255, 0.2))' : 'none',
              background: isFollowing ? 'var(--s2, rgba(255, 255, 255, 0.06))' : 'linear-gradient(90deg, #22C3EE 0%, #3B5BFF 35%, #8B3DFF 70%, #FF3DA6 100%)',
              color: isFollowing ? 'var(--text, #dee3ea)' : '#fff',
              borderRadius: 999,
              padding: '6px 16px',
              fontSize: isFollowing ? 12 : 12.5,
              fontWeight: 700,
              cursor: isPending ? 'not-allowed' : 'pointer',
              opacity: isPending ? 0.6 : 1,
              transition: 'all 0.15s ease',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isPending ? (
              <Loader2 size={12} className="animate-spin" />
            ) : isFollowing ? (
              'Following'
            ) : (
              'Follow'
            )}
          </button>
        ) : (
          <span style={{ color: 'var(--dim)', fontSize: 11 }}>You</span>
        )}
      </div>
    </div>
  );
}

// ─── Mobile Horizontal Rising Builders Card & Rail (Preserved Mobile UX) ─────
function MobileHorizontalBuilderCard({ builder, currentUser, followPending, onToggleFollow, fullWidth = false }) {
  const canFollow = currentUser && currentUser.username !== builder.username;
  const isFollowing = Boolean(builder.is_following);
  const isPending = Boolean(followPending);
  const isVerified = Boolean(
    builder.is_verified ||
    builder.account_type === 'mentor' ||
    builder.account_type === 'creator' ||
    builder.account_type === 'admin'
  );

  return (
    <div
      style={{
        minWidth: fullWidth ? 0 : 196,
        width: fullWidth ? '100%' : 196,
        minHeight: fullWidth ? 0 : 252,
        background: 'var(--surface, #151c24)',
        border: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
        borderRadius: 24,
        padding: fullWidth ? '16px 14px 14px' : '20px 16px 16px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        flexShrink: 0,
        scrollSnapAlign: 'start',
        boxShadow: 'var(--shadow-card, 0 4px 16px rgba(0, 0, 0, 0.08))',
      }}
    >
      <Link
        to={`/u/${builder.username}`}
        style={{
          textDecoration: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
        }}
      >
        <div style={{
          position: 'relative', marginBottom: 12, padding: 3, borderRadius: '50%',
          background: 'linear-gradient(135deg, #22C3EE 0%, #3B5BFF 35%, #8B3DFF 70%, #FF3DA6 100%)',
          boxShadow: '0 8px 20px rgba(139, 61, 255, 0.22)',
        }}>
          <img
            src={builder.avatar_url || '/default-profile.svg'}
            alt={builder.username}
            width={88}
            height={88}
            loading="lazy"
            decoding="async"
            style={{
              display: 'block',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--surface, #fff)',
              background: 'var(--s3, #1e293b)',
            }}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/default-profile.svg';
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', maxWidth: '100%' }}>
          <p
            style={{
              margin: 0,
              color: 'var(--text, #f8fafc)',
              fontWeight: 800,
              fontSize: 15,
              maxWidth: 140,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {builder.name || builder.username}
          </p>
          {isVerified && <VerifiedBadge />}
        </div>

        <p
          style={{
            margin: '3px 0 6px',
            color: 'var(--dim, #8e8e8e)',
            fontSize: 12.5,
            fontFamily: 'var(--font-mono, monospace)',
            maxWidth: '100%',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          @{builder.username}
        </p>

        {builder.bio ? (
          <p
            style={{
              margin: '0 0 12px',
              color: 'var(--sub, #64748b)',
              fontSize: 12,
              lineHeight: 1.45,
              maxWidth: '100%',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {builder.bio}
          </p>
        ) : (
          <p
            style={{
              margin: '0 0 12px',
              color: 'var(--sub, #64748b)',
              fontSize: 12,
              lineHeight: 1.45,
            }}
          >
            Suggested for you
          </p>
        )}
      </Link>

      <div style={{ marginTop: 'auto', width: '100%' }}>
        {canFollow ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFollow(builder);
            }}
            disabled={isPending}
            style={{
              width: '100%',
              padding: '10px 0',
              borderRadius: 999,
              border: isFollowing ? '1px solid var(--border, rgba(255, 255, 255, 0.2))' : 'none',
              background: isFollowing ? 'var(--s2, rgba(255, 255, 255, 0.06))' : 'linear-gradient(90deg, #22C3EE 0%, #3B5BFF 35%, #8B3DFF 70%, #FF3DA6 100%)',
              boxShadow: isFollowing ? 'none' : '0 6px 16px rgba(139, 61, 255, 0.28)',
              color: isFollowing ? 'var(--text, #dee3ea)' : '#fff',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: isPending ? 'not-allowed' : 'pointer',
              opacity: isPending ? 0.6 : 1,
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            {isPending ? (
              <Loader2 size={12} className="animate-spin" />
            ) : isFollowing ? (
              <>
                <Check size={15} />
                <span>Following</span>
              </>
            ) : (
              <>
                <UserPlus size={15} />
                <span>Follow</span>
              </>
            )}
          </button>
        ) : (
          <span style={{ color: 'var(--dim)', fontSize: 11 }}>You</span>
        )}
      </div>
    </div>
  );
}

function HorizontalRisingBuildersRail({ builders, loading, currentUser, followPending, onToggleFollow }) {
  if (!loading && (!builders || builders.length === 0)) return null;

  return (
    <div style={{
      background: 'transparent',
      border: 'none',
      borderRadius: 0,
      padding: '8px 0 16px',
      width: '100%',
      boxSizing: 'border-box',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={17} style={{ color: '#8B3DFF' }} />
          <h2 style={{ margin: 0, color: 'var(--text, #f8fafc)', fontSize: 16, fontWeight: 800 }}>
            Suggested for you
          </h2>
          <span style={{
            fontSize: 9, fontFamily: 'var(--font-mono, monospace)', color: '#fff',
            background: 'linear-gradient(90deg, #22C3EE 0%, #3B5BFF 35%, #8B3DFF 70%, #FF3DA6 100%)', border: 'none',
            padding: '3px 8px', borderRadius: 999, fontWeight: 800, letterSpacing: 0.4,
          }}>
            FOCUSGRAM
          </span>
        </div>

        <Link
          to="/network"
          style={{
            display: 'flex', alignItems: 'center', gap: 3,
            color: 'var(--sub, #94a3b8)', fontSize: 11, fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <span>See all</span>
          <ArrowRight size={12} />
        </Link>
      </div>

      {/* Horizontal Snap Scroll Track */}
      <div className="feed-builders-track" style={{
        display: 'flex',
        gap: 12,
        overflowX: 'auto',
        scrollSnapType: 'x proximity', overscrollBehaviorX: 'contain', scrollPaddingInline: 2,
        paddingBottom: 4,
        scrollbarWidth: 'none',
      }}>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              style={{
                minWidth: 196,
                width: 196,
                height: 252,
                borderRadius: 24,
                background: 'var(--s2, rgba(255, 255, 255, 0.04))',
                border: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
                opacity: 0.6,
                flexShrink: 0,
              }}
            />
          ))
        ) : builders.length > 0 ? (
          builders.map(builder => (
            <MobileHorizontalBuilderCard
              key={builder.username}
              builder={builder}
              currentUser={currentUser}
              followPending={Boolean(followPending[builder.username])}
              onToggleFollow={onToggleFollow}
            />
          ))
        ) : null}
      </div>
    </div>
  );
}

// ─── In-feed horizontal rails: Material / Deep Bites / Quick Bites ──────────
// Mobile-app style rows inserted between feed posts at seeded-random spots.
const fmtRailCount = (n) => {
  const v = Number(n) || 0;
  if (v >= 100000) return `${(v / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(v);
};
const railTimeAgo = (d) => {
  if (!d) return '';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return `${Math.floor(s / 2592000)}mo ago`;
};
const railDuration = (sec) => {
  const v = Number(sec) || 0;
  if (!v) return '';
  const h = Math.floor(v / 3600), m = Math.floor((v % 3600) / 60), s = v % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
};
const clamp2 = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };

// Notes/Material card redesigned to the Notes Arena reference: cover on top,
// bold 2-line title, grey description, author row with counts right, chip.
function MaterialRailCard({ note }) {
  const cover = note.thumbnail_url || note.cover_url || note.cover_image_url || note.image_url;
  const author = note.uploader_name || note.uploader_username || 'FocusGram';
  return (
    <Link to={`/notes/resource/${note.slug || note.id}`} style={{ textDecoration: 'none', color: 'inherit', flex: '0 0 min(260px, 76vw)', scrollSnapAlign: 'start' }}>
      <article style={{ background: '#fff', border: '1px solid #E5EAF3', borderRadius: 16, overflow: 'hidden', height: '100%', boxSizing: 'border-box', boxShadow: '0 2px 10px rgba(11,8,48,0.05)' }}>
        {cover
          ? <img src={cover} alt="" loading="lazy" decoding="async" style={{ width: '100%', aspectRatio: '21/9', objectFit: 'cover', display: 'block' }} />
          : (
            <div style={{ width: '100%', aspectRatio: '21/9', background: 'linear-gradient(120deg,#EFF6FF 0%,#FFFFFF 55%,#FDF2F8 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <span style={{ fontSize: 12, fontWeight: 900, fontStyle: 'italic', letterSpacing: '0.04em', background: 'linear-gradient(90deg,#2563EB,#8B3DFF,#FF3DA6)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>NOTES ARENA</span>
              <span style={{ fontSize: 19, fontWeight: 900, letterSpacing: '0.14em', color: '#0B0830' }}>NOTES</span>
              <span style={{ fontSize: 7.5, fontWeight: 700, letterSpacing: '0.18em', color: '#8B3DFF' }}>ALL NOTES YOU NEED, ALL IN ONE PLACE</span>
            </div>
          )}
        <div style={{ padding: '10px 12px 12px' }}>
          <h4 style={{ ...clamp2, fontSize: 14.5, fontWeight: 800, lineHeight: 1.25, margin: '0 0 4px', color: '#0F172A' }}>{note.title}</h4>
          {(note.description || note.subject_name) && (
            <p style={{ ...clamp2, fontSize: 12, lineHeight: 1.35, margin: '0 0 8px', WebkitLineClamp: 1, color: '#64748B' }}>{note.description || note.subject_name}</p>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            {note.uploader_avatar_url
              ? <img src={note.uploader_avatar_url} alt="" loading="lazy" style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
              : <span style={{ width: 30, height: 30, borderRadius: '50%', background: '#0891B2', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 }}>{author.slice(0, 1).toUpperCase()}</span>}
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{author}</span>
              <span style={{ display: 'block', fontSize: 11, color: '#64748B' }}>
                {railTimeAgo(note.created_at)}{note.view_count !== undefined ? ` • ${fmtRailCount(note.view_count)} views` : ''}{note.download_count !== undefined ? ` • ${fmtRailCount(note.download_count)} dl` : ''}
              </span>
            </span>
            <span style={{ display: 'flex', gap: 8, color: '#334155', fontSize: 11.5, fontWeight: 600, flexShrink: 0 }}>
              <span>👏 {fmtRailCount(note.clap_count ?? note.upvote_count ?? 0)}</span>
              <span>💬 {fmtRailCount(note.comments_count ?? 0)}</span>
              <span>↗ {fmtRailCount(note.shares_count ?? 0)}</span>
            </span>
          </div>
          <span style={{ display: 'inline-block', marginTop: 8, fontSize: 10.5, fontWeight: 800, letterSpacing: '0.08em', color: '#2563EB', background: '#DBEAFE', padding: '4px 10px', borderRadius: 8 }}>
            {note.type === 'question_paper' ? 'PYQ' : 'NOTES'}
          </span>
        </div>
      </article>
    </Link>
  );
}

function DeepRailCard({ video }) {
  const author = video.creator_name || video.original_creator_name || 'FocusGram';
  return (
    <Link to={`/videos/${video.id}`} style={{ textDecoration: 'none', color: 'inherit', flex: '0 0 min(280px, 76vw)', scrollSnapAlign: 'start' }}>
      <article style={{ background: '#fff', border: '1px solid #E5EAF3', borderRadius: 18, overflow: 'hidden', height: '100%', boxSizing: 'border-box' }}>
        <div style={{ position: 'relative' }}>
          {video.thumbnail_url
            ? <img src={video.thumbnail_url} alt="" loading="lazy" decoding="async" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
            : <div style={{ width: '100%', aspectRatio: '16/9', background: 'linear-gradient(135deg,#0B0830,#3B5BFF 55%,#FF3DA6)' }} />}
          {railDuration(video.duration) && (
            <span style={{ position: 'absolute', right: 8, bottom: 8, background: 'rgba(0,0,0,0.75)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 6 }}>{railDuration(video.duration)}</span>
          )}
        </div>
        <div style={{ padding: '12px 14px 14px' }}>
          <h4 style={{ ...clamp2, fontSize: 15, fontWeight: 750, lineHeight: 1.35, margin: '0 0 6px', color: '#0F172A' }}>{video.title}</h4>
          <div style={{ fontSize: 12.5, color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {author}{video.views !== undefined ? ` • ${fmtRailCount(video.views)} views` : ''}{video.created_at ? ` • ${railTimeAgo(video.created_at)}` : ''}
          </div>
        </div>
      </article>
    </Link>
  );
}

function QuickRailCard({ video }) {
  return (
    <Link to={`/shorts/${video.id}`} style={{ textDecoration: 'none', color: '#fff', flex: '0 0 148px', scrollSnapAlign: 'start' }}>
      <article style={{ position: 'relative', borderRadius: 18, overflow: 'hidden', aspectRatio: '9/16', background: 'linear-gradient(160deg,#0B0830,#8B3DFF 60%,#FF3DA6)' }}>
        {video.thumbnail_url && <img src={video.thumbnail_url} alt="" loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
        <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,transparent 45%,rgba(0,0,0,0.72))' }} />
        <span style={{ position: 'absolute', left: 10, right: 10, bottom: 10 }}>
          <span style={{ ...clamp2, fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>{video.title}</span>
          {video.views !== undefined && <span style={{ display: 'block', marginTop: 4, fontSize: 11.5, opacity: 0.9 }}>▶ {fmtRailCount(video.views)}</span>}
        </span>
      </article>
    </Link>
  );
}

function FeedContentRail({ title, seeAllTo, children }) {
  return (
    <section aria-label={title} style={{ margin: '6px 0 18px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 2px 10px' }}>
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 850, color: '#0F172A' }}>{title}</h3>
        <Link to={seeAllTo} style={{ fontSize: 13, fontWeight: 700, color: '#7050E8', textDecoration: 'none' }}>See all →</Link>
      </div>
      <div className="feed-rail-scroll" style={{ display: 'flex', gap: 12, overflowX: 'auto', padding: '2px 2px 8px', scrollSnapType: 'x proximity', overscrollBehaviorX: 'contain', scrollPaddingInline: 2, scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}>
        {children}
      </div>
    </section>
  );
}

// ─── Feed Pagination Constant ────────────────────────────────────────────────
const PAGE_SIZE = 5;

export default function Feed() {
  const { user, loading: authLoading } = useAuth();
  const [posts, setPosts] = useState([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [initialError, setInitialError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [filters, setFilters] = useState({ type: 'all', difficulty: 'all', language: 'all' });

  const [builders, setBuilders] = useState([]);
  const [railData, setRailData] = useState({ material: [], deep: [], quick: [] });
  const [buildersLoading, setBuildersLoading] = useState(true);
  const [followPending, setFollowPending] = useState({});

  const cursorRef = useRef(null);
  const postIdsRef = useRef(new Set());
  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);
  const sentinelRef = useRef(null);
  const lastFetchedKeyRef = useRef(null);

  // Sync authenticated user to telemetry client
  useEffect(() => {
    telemetry.setUserId(user?.id || user?.user_id || null);
  }, [user]);

  const fetchPosts = useCallback(async (activeFilters = filters, isInitial = false) => {
    if (loadingRef.current) return;
    loadingRef.current = true;

    const currentRequestId = ++requestIdRef.current;

    if (isInitial) {
      setIsInitialLoading(true);
      setInitialError('');
    } else {
      setIsLoadingMore(true);
      setLoadMoreError('');
    }

    const currentCursor = isInitial ? null : cursorRef.current;

    try {
      // Primary: Pure Community Feed query via GraphQL with Keyset Cursor Pagination
      const { posts: rawPosts, next_cursor, has_more } = await getGraphQLFeed({
        first: PAGE_SIZE,
        after: currentCursor,
        filter: activeFilters,
      });

      if (currentRequestId !== requestIdRef.current) return;

      cursorRef.current = next_cursor;
      setHasMore(Boolean(has_more));

      if (isInitial) {
        postIdsRef.current = new Set(rawPosts.map(p => p.id));
        setPosts(rawPosts);
      } else {
        const uniqueNewPosts = [];
        for (const post of rawPosts) {
          if (!postIdsRef.current.has(post.id)) {
            postIdsRef.current.add(post.id);
            uniqueNewPosts.push(post);
          }
        }
        setPosts(prev => [...prev, ...uniqueNewPosts]);
      }
    } catch (err) {
      console.warn('[Feed GraphQL] Falling back to REST:', err?.message);
      try {
        const params = { limit: PAGE_SIZE };
        if (!isInitial && currentCursor) params.cursor = currentCursor;
        if (activeFilters.type && activeFilters.type !== 'all') params.type = activeFilters.type;
        if (activeFilters.difficulty && activeFilters.difficulty !== 'all') params.difficulty = activeFilters.difficulty;
        if (activeFilters.language && activeFilters.language !== 'all') params.language = activeFilters.language;

        const res = await api.get('/posts', { params });
        if (currentRequestId !== requestIdRef.current) return;

        const rawPosts = res.data?.posts || [];
        cursorRef.current = res.data?.next_cursor || null;
        setHasMore(Boolean(cursorRef.current));

        if (isInitial) {
          postIdsRef.current = new Set(rawPosts.map(p => p.id));
          setPosts(rawPosts);
        } else {
          const uniqueNewPosts = [];
          for (const post of rawPosts) {
            if (!postIdsRef.current.has(post.id)) {
              postIdsRef.current.add(post.id);
              uniqueNewPosts.push(post);
            }
          }
          setPosts(prev => [...prev, ...uniqueNewPosts]);
        }
      } catch (restErr) {
        if (currentRequestId !== requestIdRef.current) return;
        const errorMsg = restErr?.response?.data?.message || err?.message || 'Unable to load feed right now.';
        if (isInitial) {
          setInitialError(errorMsg);
          setPosts([]);
          setHasMore(false);
        } else {
          setLoadMoreError(errorMsg);
        }
      }
    } finally {
      if (currentRequestId === requestIdRef.current) {
        loadingRef.current = false;
        if (isInitial) setIsInitialLoading(false);
        else setIsLoadingMore(false);
      }
    }
  }, [filters]);

  const fetchBuilders = useCallback(async () => {
    setBuildersLoading(true);
    try {
      const creators = await getGraphQLSuggestedCreators(10);
      setBuilders(creators);
    } catch (err) {
      console.warn('[Feed Builders GraphQL] Falling back to REST:', err?.message);
      try {
        const res = await api.get('/users/search', { params: { limit: 10 } });
        setBuilders(res.data?.users || []);
      } catch {
        setBuilders([]);
      }
    } finally {
      setBuildersLoading(false);
    }
  }, []);

  // Filter change & initial load (Gated on authentication hydration)
  useEffect(() => {
    if (authLoading) return;

    const fetchKey = `${user?.id || 'anon'}_${filters.type}_${filters.difficulty}_${filters.language}`;
    if (lastFetchedKeyRef.current === fetchKey) return;
    lastFetchedKeyRef.current = fetchKey;

    cursorRef.current = null;
    postIdsRef.current = new Set();
    setHasMore(true);
    setInitialError('');
    setLoadMoreError('');
    fetchPosts(filters, true);

    // Track explicit user interest / filter telemetry
    if (filters.type && filters.type !== 'all') {
      telemetry.track('topic_selected', { metadata: { topic: filters.type } });
    }
    if (filters.difficulty && filters.difficulty !== 'all') {
      telemetry.track('difficulty_selected', { metadata: { difficulty: filters.difficulty } });
    }
    if (filters.language && filters.language !== 'all') {
      telemetry.track('language_selected', { metadata: { language: filters.language } });
    }
  }, [filters, fetchPosts, authLoading, user?.id]);

  const location = useLocation();
  const overlayState = useMemo(() => parsePostOverlayParams(location), [location.pathname, location.search]);

  // Deep-link ingestion: If a direct post overlay link is opened, ensure the post is loaded
  useEffect(() => {
    if (!overlayState.postSlug) return;
    let raw = String(overlayState.postSlug).trim();
    try { raw = decodeURIComponent(raw); } catch (_) {}
    const cleanParam = raw.replace(/^["']+|["']+$/g, '').trim();
    if (!cleanParam) return;
    const cleanLower = cleanParam.toLowerCase();

    const exists = posts.some(p => {
      const pSlug = String(p.slug || '').toLowerCase();
      const pId = String(p.id || '').toLowerCase();
      return pSlug === cleanLower || pId === cleanLower;
    });

    if (!exists && !isInitialLoading) {
      getGraphQLPostBySlugOrId(cleanParam)
        .then(directPost => {
          if (directPost && directPost.id) {
            postIdsRef.current.add(directPost.id);
            setPosts(prev => {
              if (prev.some(p => p.id === directPost.id)) return prev;
              return [directPost, ...prev];
            });
          }
        })
        .catch(() => {
          api.get(`/posts/${encodeURIComponent(cleanParam)}`)
            .then(res => {
              const directPost = res.data?.post || res.data;
              if (directPost && directPost.id) {
                postIdsRef.current.add(directPost.id);
                setPosts(prev => {
                  if (prev.some(p => p.id === directPost.id)) return prev;
                  return [directPost, ...prev];
                });
              }
            })
            .catch(err => {
              console.warn('Could not deep-fetch direct post:', err);
            });
        });
    }
  }, [overlayState.postSlug, posts, isInitialLoading]);

  useEffect(() => {
    if (authLoading) return;
    fetchBuilders();
  }, [fetchBuilders, authLoading]);

  // Horizontal rails data (real APIs; empty result hides that rail)
  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      api.get('/notes/recent', { params: { limit: 10 } }),
      api.get('/videos', { params: { limit: 12 } }),
      api.get('/videos/shorts', { params: { limit: 10 } }),
    ]).then(([notesRes, videosRes, shortsRes]) => {
      if (cancelled) return;
      const material = notesRes.status === 'fulfilled' ? (notesRes.value.data?.notes || notesRes.value.data?.items || []) : [];
      const deep = videosRes.status === 'fulfilled'
        ? (videosRes.value.data?.videos || []).filter(v => v.content_type !== 'short' && !v.is_short).slice(0, 10)
        : [];
      const quick = shortsRes.status === 'fulfilled' ? (shortsRes.value.data?.videos || shortsRes.value.data?.shorts || []) : [];
      setRailData({ material, deep, quick });
    });
    return () => { cancelled = true; };
  }, []);

  // Infinite scroll observer with 600px prefetch margin
  useEffect(() => {
    if (!sentinelRef.current) return undefined;
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loadingRef.current && !loadMoreError) {
          fetchPosts(filters, false);
        }
      },
      { rootMargin: '600px 0px', threshold: 0.05 }
    );

    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [filters, hasMore, fetchPosts, isLoadingMore, loadMoreError]);

  const toggleFollow = useCallback(async (builder) => {
    const username = builder.username;
    if (!username) return;
    setFollowPending(prev => ({ ...prev, [username]: true }));

    const previous = builder.is_following;
    setBuilders(prev => prev.map(item => (
      item.username === username ? { ...item, is_following: !previous } : item
    )));

    try {
      if (previous) await api.delete(`/users/${username}/follow`);
      else await api.post(`/users/${username}/follow`);
    } catch {
      setBuilders(prev => prev.map(item => (
        item.username === username ? { ...item, is_following: previous } : item
      )));
    } finally {
      setFollowPending(prev => ({ ...prev, [username]: false }));
    }
  }, []);

  const noPosts = !isInitialLoading && !authLoading && posts.length === 0;
  const builderCards = useMemo(() => builders.slice(0, 8), [builders]);

  // Insert suggestions in between post cards (after 2nd post or after 1st post if only 1)
  const suggestionInsertIndex = posts.length > 1 ? 1 : 0;

  // Seeded-random rail placement: order + gaps (5–9 posts) derive from the
  // first post id, so positions stay stable across re-renders/infinite scroll.
  const railAtIndex = useMemo(() => {
    const available = [
      railData.material.length ? 'material' : null,
      railData.deep.length ? 'deep' : null,
      railData.quick.length ? 'quick' : null,
    ].filter(Boolean);
    const map = {};
    if (!available.length || posts.length < 2) return map;
    let seed = 0;
    const seedStr = String(posts[0]?.id || 'focusgram');
    for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const order = [...available];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let pos = 2 + Math.floor(rand() * 3); // first rail after 3rd–5th post
    for (const type of order) {
      if (pos >= posts.length) break;
      map[pos] = type;
      pos += 5 + Math.floor(rand() * 5); // next rail 5–9 posts later
    }
    return map;
  }, [railData, posts]);

  const renderRail = (type) => {
    if (type === 'material') return (
      <FeedContentRail title="Material" seeAllTo="/notes">
        {railData.material.map(note => <MaterialRailCard key={note.id} note={note} />)}
      </FeedContentRail>
    );
    if (type === 'deep') return (
      <FeedContentRail title="Deep Bites" seeAllTo="/videos">
        {railData.deep.map(video => <DeepRailCard key={video.id} video={video} />)}
      </FeedContentRail>
    );
    if (type === 'quick') return (
      <FeedContentRail title="Quick Bites" seeAllTo="/shorts">
        {railData.quick.map(video => <QuickRailCard key={video.id} video={video} />)}
      </FeedContentRail>
    );
    return null;
  };

  return (
    <>
      <Helmet><title>Feed — FocusGram</title></Helmet>
      <NoIndex />
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .feed-shell { display: grid; grid-template-columns: minmax(0,1fr) 340px; gap: var(--fg-space-5, 24px); align-items: start; }
        .feed-stories { margin-bottom: var(--fg-space-4, 16px); }
        .feed-page { background: transparent; }
        .feed-sidebar-desktop { display: block; }
        .feed-builders-infeed { display: none; }
        .feed-rail-scroll::-webkit-scrollbar, .feed-builders-track::-webkit-scrollbar, .feed-sidebar-desktop::-webkit-scrollbar { display: none; }
        .feed-page { -webkit-tap-highlight-color: transparent; }
        
        @media (max-width: 980px) {
          .feed-shell { grid-template-columns: minmax(0, 1fr); }
          .feed-sidebar-desktop { display: none !important; }
          .feed-builders-infeed { display: block !important; }
        }
        @media (max-width: 640px) {
          .feed-page { padding: 8px 8px 90px !important; }
        }
        /* Open UI feed pass: content first, no explorer chip strip.
           Anchored header stays; motion is purposeful and reduced-motion safe. */
        .feed-page a:focus-visible, .feed-page button:focus-visible { outline: 2px solid var(--color-brand-teal, #8a2bff); outline-offset: 2px; }
        .feed-page :is(article, section, a, button) { scroll-margin-top: 96px; }
        .feed-page .fg-post-actions button:focus-visible { outline-offset: -2px; }
        @media (prefers-reduced-motion: reduce) {
          .feed-page *, .feed-page *::before, .feed-page *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
          .feed-page .feed-rail-scroll, .feed-page .feed-builders-track { scroll-snap-type: none !important; }
        }
      `}</style>

      <div className="feed-page" style={{ padding: '14px 16px 90px', maxWidth: 1240, margin: '0 auto' }}>
        {/* ── Main Feed Layout ──
            Stories live inside the post column (mobile order: stories,
            then posts) so desktop no longer stretches an empty stories
            card across the suggested rail. */}
        <div className="feed-shell">
          {/* Main Feed Column */}
          <section className="max-w-2xl w-full mx-auto" aria-label="Feed posts" aria-busy={(isInitialLoading || authLoading) && posts.length === 0}>
            <div className="feed-stories" aria-label="Stories">
              <StoryBar />
            </div>
            {(isInitialLoading || authLoading) && posts.length === 0 ? (
              <>
                <span role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>Loading feed…</span>
                {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <PostCardSkeleton key={i} />
                ))}
              </>
            ) : (
              posts.map((post, index) => (
                <Fragment key={post.id}>
                  <PostCard
                    post={post}
                    variant={index === 0 ? 'editorial-hero' : 'editorial'}
                    position={index}
                  />

                  {/* Interleave Rising Builders in-between posts on mobile */}
                  {index === suggestionInsertIndex && (
                    <div className="feed-builders-infeed" style={{ margin: '14px 0 18px' }}>
                      <HorizontalRisingBuildersRail
                        builders={builderCards}
                        loading={buildersLoading}
                        currentUser={user}
                        followPending={followPending}
                        onToggleFollow={toggleFollow}
                      />
                    </div>
                  )}

                  {/* Material / Deep Bites / Quick Bites horizontal rail */}
                  {railAtIndex[index] && renderRail(railAtIndex[index])}
                </Fragment>
              ))
            )}

            {/* If feed has no posts, still display suggestions */}
            {noPosts && !isInitialLoading && (
              <div className="feed-builders-infeed" style={{ margin: '14px 0 18px' }}>
                <HorizontalRisingBuildersRail
                  builders={builderCards}
                  loading={buildersLoading}
                  currentUser={user}
                  followPending={followPending}
                  onToggleFollow={toggleFollow}
                />
              </div>
            )}

            {/* Initial Error State */}
            {initialError && (
              <div
                role="alert"
                style={{
                  marginTop: 14,
                  padding: '16px 20px',
                  borderRadius: 14,
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  background: 'rgba(127, 29, 29, 0.2)',
                  color: '#fca5a5',
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <span>{initialError}</span>
                <button
                  type="button"
                  onClick={() => fetchPosts(filters, true)}
                  style={{
                    background: 'rgba(239, 68, 68, 0.25)',
                    border: '1px solid rgba(239, 68, 68, 0.5)',
                    color: '#ffffff',
                    padding: '6px 14px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Retry
                </button>
              </div>
            )}

            {/* Empty State */}
            {noPosts && !initialError && (
              <div
                role="status"
                style={{
                  padding: 32,
                  borderRadius: 14,
                  border: '1px dashed var(--border)',
                  color: 'var(--dim)',
                  textAlign: 'center',
                  fontSize: 13,
                  marginTop: 12,
                }}
              >
                No posts yet. New posts from people you follow will appear here.
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
                  <Link to="/explore" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '10px 18px', borderRadius: 999, background: 'linear-gradient(90deg,#22C3EE,#8B3DFF,#FF3DA6)', color: '#fff', fontWeight: 700, textDecoration: 'none' }}>Explore</Link>
                  <Link to="/network" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '10px 18px', borderRadius: 999, border: '1px solid var(--border)', color: 'var(--text)', fontWeight: 700, textDecoration: 'none' }}>Find people</Link>
                </div>
              </div>
            )}

            {/* Bottom Sentinel for Prefetching */}
            <div ref={sentinelRef} style={{ height: 24 }} aria-hidden="true" />

            {/* Loading More Spinner */}
            {isLoadingMore && (
              <>
                <div aria-hidden="true"><PostCardSkeleton /><PostCardSkeleton /></div>
              <div
                role="status"
                aria-live="polite"
                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '16px 0 24px' }}
              >
                <Loader2 size={20} color="var(--sub)" style={{ animation: 'spin 1s linear infinite' }} />
                <span style={{ fontSize: 12, color: 'var(--dim)', fontFamily: 'var(--font-mono)' }}>Loading more posts...</span>
              </div>
              </>
            )}

            {/* Load More Error State */}
            {loadMoreError && (
              <div
                role="alert"
                style={{
                  margin: '12px 0 20px',
                  padding: '12px 16px',
                  borderRadius: 10,
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  background: 'rgba(127, 29, 29, 0.2)',
                  color: '#fca5a5',
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <span>{loadMoreError}</span>
                <button
                  type="button"
                  onClick={() => fetchPosts(filters, false)}
                  style={{
                    background: 'rgba(239, 68, 68, 0.25)',
                    border: '1px solid rgba(239, 68, 68, 0.5)',
                    color: '#ffffff',
                    padding: '4px 10px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Retry
                </button>
              </div>
            )}

            {/* All Caught Up */}
            {!hasMore && posts.length > 0 && !isLoadingMore && (
              <p style={{ textAlign: 'center', color: 'var(--dim)', fontFamily: 'var(--font-mono)', fontSize: 11, margin: '24px 0 12px' }}>
                You're all caught up ✨
              </p>
            )}
          </section>

          {/* ── Desktop Right-Side Vertical Rectangle Sidebar (Exact Reference Match) ── */}
          {/* Static rail: sticky under the header, posts scroll past it.
              Works only because html/body use overflow-x: clip (see
              index.css) — overflow-x: hidden broke sticky. */}
          <aside className="feed-sidebar-desktop" aria-label="Suggested for you" style={{ position: 'sticky', top: 'calc(var(--fg-header-h, 64px) + 20px)', alignSelf: 'start', maxHeight: 'calc(100dvh - var(--fg-header-h, 64px) - 36px)', overflowY: 'auto', overscrollBehavior: 'contain', scrollbarWidth: 'none', paddingBottom: 76, boxSizing: 'border-box' }}>
            <div
              style={{
                borderRadius: 'var(--fg-radius-card, 20px)',
                border: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
                background: 'var(--surface, #151c24)',
                padding: '16px 18px',
                boxShadow: 'var(--shadow-card, 0 8px 32px rgba(0, 0, 0, 0.08))',
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <h2 style={{ margin: 0, color: 'var(--text, #f8fafc)', fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  Suggested for you
                  <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', color: '#fff', background: 'linear-gradient(90deg,#22C3EE,#8B3DFF,#FF3DA6)', padding: '3px 8px', borderRadius: 999 }}>FOCUSGRAM</span>
                </h2>

                <Link
                  to="/network"
                  style={{
                    color: 'var(--sub, #94a3b8)',
                    fontSize: 12,
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                  className="hover:text-blue-400 transition-colors"
                >
                  See all
                </Link>
              </div>

              {/* Suggested cards stacked vertically (same card as in-feed rail) */}
              {buildersLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} style={{ height: 48, borderRadius: 10, background: 'var(--s2, rgba(255, 255, 255, 0.04))', opacity: 0.6, margin: '4px 0' }} />
                  ))}
                </div>
              ) : builderCards.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {builderCards.slice(0, 4).map(builder => (
                    <MobileHorizontalBuilderCard
                      key={builder.username}
                      builder={builder}
                      currentUser={user}
                      followPending={Boolean(followPending[builder.username])}
                      onToggleFollow={toggleFollow}
                      fullWidth
                    />
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--dim)', margin: 0, fontSize: 12 }}>No suggestions available right now.</p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
