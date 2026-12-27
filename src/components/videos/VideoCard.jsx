// frontend/src/components/videos/VideoCard.jsx
// Redesigned Explorer Video Card with Explorer subtitle, Creator header, 16:9 canvas with badges and play overlay, and expandable details.

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Check, 
  Tv, 
  Clock 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ContentActionMenu from '../ui/ContentActionMenu';
import api from '../../api/axios';
import toast from 'react-hot-toast';

function timeAgo(date) {
  if (!date) return '';
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months > 1 ? 's' : ''} ago`;
}

function fmtCount(n) {
  if (!n) return '0';
  const num = Number(n);
  if (isNaN(num)) return String(n);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
}

export default function VideoCard({ video, horizontal = false }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isFollowing, setIsFollowing] = useState(video?.is_following || false);

  if (!video) return null;

  const isCreatorVerified = video.creator_verified || video.verified;
  const rawTitle = video.title || 'Untitled video';
  const creatorName = video.creator_name || video.creator_username || 'FocusGram creator';
  const creatorUsername = video.creator_username || video.creator_handle || '';
  const creatorAvatar = video.creator_avatar || video.creator_avatar_url;
  
  // Initials for avatar
  const initials = (creatorName.split(' ').map(w => w[0]).join('').slice(0, 2) || 'TT').toUpperCase();
  
  const subscribersOrViews = video.subscribers_formatted || 
    (video.subscribers_count ? `${fmtCount(video.subscribers_count)} subscribers` : 
    (video.views_formatted || `${fmtCount(video.views || video.views_count)} views`));

  const duration = video.duration_formatted || (video.duration ? (typeof video.duration === 'number' ? `${Math.floor(video.duration / 60)}:${String(video.duration % 60).padStart(2, '0')}` : video.duration) : null);
  const time = timeAgo(video.created_at || video.published_at);
  const isYouTube = video.video_type === 'youtube' || video.is_youtube || (video.video_url && video.video_url.includes('youtube'));
  const sourceLabel = isYouTube ? 'YouTube' : (video.source_label || null);
  const categoryLabel = video.category || (Array.isArray(video.tags) && video.tags.length > 0 ? video.tags[0] : null) || video.subject || null;

  const description = video.description || '';

  const topicsLine = video.topics || (Array.isArray(video.tags) && video.tags.length > 0 ? video.tags.join(' • ') : '');

  const handleToggleFollow = async (e) => {
    e.stopPropagation();
    if (!user) {
      toast.error('Please sign in to follow creators');
      return;
    }
    const targetUserId = video.user_id || video.creator_id;
    const prev = isFollowing;
    setIsFollowing(!prev);
    try {
      if (targetUserId) {
        await api.post(`/users/${targetUserId}/follow`);
      }
      toast.success(!prev ? `Followed @${creatorUsername}` : `Unfollowed @${creatorUsername}`);
    } catch (err) {
      setIsFollowing(prev);
    }
  };

  // ── Horizontal layout (for search lists / sidebars) ───────────────────────
  if (horizontal) {
    return (
      <div
        onClick={() => navigate(`/videos/${video.id}`)}
        className="flex items-start gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-2xl shadow-xs hover:shadow-md transition-all cursor-pointer group"
      >
        <div className="relative w-36 aspect-video rounded-xl overflow-hidden bg-slate-950 shrink-0">
          {video.thumbnail_url ? (
            <img 
              src={video.thumbnail_url} 
              alt={rawTitle} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-2 text-center">
              <span className="text-[10px] text-white font-bold uppercase line-clamp-2">{rawTitle}</span>
            </div>
          )}
          {duration && (
            <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] font-bold font-mono px-1.5 py-0.5 rounded">
              {duration}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <div className="flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-white">
              <span>{creatorName}</span>
              {isCreatorVerified && <Check className="w-3 h-3 text-blue-500 stroke-[3]" />}
            </div>
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 mt-1 leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {rawTitle}
            </h4>
          </div>
          <span suppressHydrationWarning className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-medium">
            {subscribersOrViews} {time ? `• ${time}` : ''}
          </span>
        </div>

        <div onClick={e => e.stopPropagation()} className="shrink-0">
          <ContentActionMenu
            contentId={video.id}
            contentType={video.content_type === 'short' || video.is_short ? 'short' : 'video'}
            contentAuthorId={video.user_id || video.creator_id}
            creatorUsername={video.creator_username}
            contentUrl={typeof window !== 'undefined' ? `${window.location.origin}/videos/${video.id}` : undefined}
            triggerSize={16}
            sourceSurface="video_feed"
          />
        </div>
      </div>
    );
  }

  // ── YouTube-pattern vertical card (founder comparison 2026-12-27) ──────
  // Thumbnail dominant 16:9 on top, then avatar + title (2 lines),
  // channel name, plays • time, and a light actions row below.
  // No boxed border: metadata sits clean under the thumbnail.
  return (
    <section className="flex flex-col w-full text-left bg-transparent" data-purpose="feed-card-preview">
      <div
        className="relative w-full aspect-video bg-slate-950 rounded-xl overflow-hidden group cursor-pointer"
        data-purpose="video-thumbnail-container"
        onClick={() => navigate(`/videos/${video.id}`)}
      >
        {video.thumbnail_url ? (
          <img src={video.thumbnail_url} alt={rawTitle} loading="lazy"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
            <p className="text-base font-black text-white tracking-tight uppercase leading-snug text-center line-clamp-2">{rawTitle}</p>
          </div>
        )}
        <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <span className="w-14 h-14 rounded-full bg-black/45 backdrop-blur-[2px] flex items-center justify-center text-white text-lg pl-1">▶</span>
        </span>
        {sourceLabel && (
          <span className="absolute top-2 left-2 inline-flex items-center justify-center w-9 h-7 rounded-lg bg-red-600 text-white shadow-sm text-[11px] pl-0.5">▶</span>
        )}
        {duration && (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-semibold font-mono">{duration}</span>
        )}
      </div>

      <div className="flex gap-3 pt-3">
        <div className="shrink-0 cursor-pointer" onClick={(e) => { e.stopPropagation(); if (creatorUsername) navigate(`/profile/${creatorUsername}`); }}>
          <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800">
            <img src={creatorAvatar || '/default-profile.svg'} alt={creatorName} className="w-full h-full object-cover"
              onError={(e) => { e.currentTarget.src = '/default-profile.svg'; }} />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <h2 onClick={() => navigate(`/videos/${video.id}`)}
            className="text-[15px] font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2 cursor-pointer">
            {rawTitle}
          </h2>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1 truncate">
            <span className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              onClick={(e) => { e.stopPropagation(); if (creatorUsername) navigate(`/profile/${creatorUsername}`); }}>
              {creatorName}{isCreatorVerified ? ' ✓' : ''}
            </span>
          </p>
          <p suppressHydrationWarning className="text-[13px] text-slate-500 dark:text-slate-400">
            {fmtCount(video.views_count ?? video.views ?? 0)} plays{time ? ` • ${time}` : ''}
          </p>
          <div className="flex items-center gap-5 mt-2 text-[13px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">👏 {fmtCount(video.clap_count ?? video.likes_count ?? 0)}</span>
            <span className="flex items-center gap-1.5">💬 {fmtCount(video.comments_count ?? video.comment_count ?? 0)}</span>
            <button onClick={(e) => { e.stopPropagation(); if (!user) { toast.error('Please sign in to save'); return; } toast.success('Saved'); }}
              className="cursor-pointer bg-transparent border-none text-inherit p-0 hover:text-violet-600">🔖 Save</button>
            <button onClick={(e) => { e.stopPropagation(); const url = `${window.location.origin}/videos/${video.id}`; if (navigator.share) navigator.share({ title: rawTitle, url }).catch(() => {}); else { navigator.clipboard?.writeText(url); toast.success('Link copied'); } }}
              className="cursor-pointer bg-transparent border-none text-inherit p-0 hover:text-violet-600">↗ Share</button>
            <button onClick={handleToggleFollow}
              className={`ml-auto text-[12.5px] font-semibold cursor-pointer bg-transparent border-none p-0 ${isFollowing ? 'text-slate-400' : 'text-violet-600 hover:text-violet-700'}`}>
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          </div>
        </div>
        <div className="shrink-0" onClick={e => e.stopPropagation()}>
          <ContentActionMenu contentId={video.id} contentType="video" contentAuthorId={video.user_id || video.creator_id}
            creatorUsername={video.creator_username}
            contentUrl={typeof window !== 'undefined' ? `${window.location.origin}/videos/${video.id}` : undefined}
            triggerSize={18} sourceSurface="video_feed" />
        </div>
      </div>
    </section>
  );
}
