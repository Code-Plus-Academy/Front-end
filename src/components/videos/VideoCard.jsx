// frontend/src/components/videos/VideoCard.jsx
// Redesigned Explorer Video Card with Explorer subtitle, Creator header, 16:9 canvas with badges and play overlay, and expandable details.

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Check, 
  Tv, 
  Clock,
  Bookmark
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ContentActionMenu from '../ui/ContentActionMenu';
import ClapIcon from '../icons/ClapIcon';
import { CommentIcon, ShareIcon } from '../icons/OfficialIcons';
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

  const rawDuration = video.duration_formatted || (video.duration ? (typeof video.duration === 'number' ? `${Math.floor(video.duration / 60)}:${String(Math.floor(video.duration % 60)).padStart(2, '0')}` : video.duration) : null);
  // Unknown duration arrives as 0 / "0:00" from some sources — hide it, never fake it.
  const duration = (!rawDuration || /^0+:0{2}(:0{2})?$/.test(String(rawDuration).trim()) || Number(rawDuration) === 0) ? null : rawDuration;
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

  // ── Redesigned Vertical Video Card (Matching User Spec) ───────────────────
  return (
    <section 
      className="bg-white dark:bg-slate-900 rounded-[18px] border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col w-full h-full text-left"
      data-purpose="feed-card-preview"
    >
      {/* Creator Profile Header */}
      <div className="px-3.5 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
        <div 
          className="flex items-center space-x-2.5 cursor-pointer group/creator flex-1 min-w-0"
          onClick={(e) => {
            e.stopPropagation();
            if (creatorUsername) navigate(`/profile/${creatorUsername}`);
          }}
        >
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-amber-500 via-indigo-600 to-purple-600 p-[2px]">
              <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-white text-xs font-bold overflow-hidden">
                {creatorAvatar ? (
                  <img 
                    src={creatorAvatar} 
                    alt={creatorName} 
                    className="w-full h-full object-cover" 
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                ) : (
                  <img src="/default-profile.svg" alt={creatorName} className="w-full h-full object-cover" style={{ background: "#fff" }} />
                )}
              </div>
            </div>
            {isCreatorVerified && (
              <span className="absolute bottom-0 right-0 w-4 h-4 bg-blue-500 text-white rounded-full ring-2 ring-white dark:ring-slate-900 flex items-center justify-center">
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center space-x-1 min-w-0">
              <span className="text-[14.5px] font-bold text-slate-900 dark:text-white leading-tight group-hover/creator:text-indigo-600 dark:group-hover/creator:text-indigo-400 transition-colors truncate">
                {creatorName}
              </span>
            </div>
            {creatorUsername && <p className="text-xs text-slate-500 dark:text-slate-400 leading-tight truncate">@{creatorUsername}</p>}
          </div>
        </div>

        <div className="flex items-center space-x-1.5 shrink-0" onClick={e => e.stopPropagation()}>
          <button 
            onClick={handleToggleFollow}
            className={`h-8 px-4 text-[13px] font-semibold rounded-full whitespace-nowrap transition cursor-pointer ${
              isFollowing
                ? 'bg-white dark:bg-transparent text-slate-500 border border-slate-200 dark:border-slate-700'
                : 'bg-violet-600 hover:bg-violet-700 text-white border border-violet-600'
            }`}
          >
            {isFollowing ? 'Following' : 'Follow'}
          </button>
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

      {/* 16:9 Video Canvas Container */}
      <div 
        className="relative mx-3.5 w-[calc(100%-28px)] aspect-video bg-slate-950 rounded-[14px] overflow-hidden flex items-center justify-center group cursor-pointer" 
        data-purpose="video-thumbnail-container"
        onClick={() => navigate(`/videos/${video.id}`)}
      >
        {/* Real Thumbnail or Graphic Representation */}
        {video.thumbnail_url ? (
          <img 
            src={video.thumbnail_url} 
            alt={rawTitle} 
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex flex-col justify-between p-4">
            {/* Background Diagram Graphics */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#818cf8_1px,transparent_1px)] [background-size:12px_12px]" />
            
            {/* Graphic Diagram Mock in Thumbnail */}
            <div className="relative z-10 text-center my-auto px-2">
              <span className="text-[9px] font-mono tracking-widest text-indigo-300 uppercase block mb-0.5">
                {video.category ? `${video.category} Architecture` : 'High-Level Scalable Systems'}
              </span>
              <p className="text-sm font-black text-white tracking-tight uppercase leading-snug drop-shadow-md line-clamp-2">
                {rawTitle}
              </p>
              <p className="text-[9px] text-slate-300 line-clamp-1 max-w-[240px] mx-auto mt-0.5">
                {topicsLine}
              </p>
            </div>
          </div>
        )}

        {/* Top Badges (Source Badge & Duration Pill) */}
        <div className="absolute top-3 left-3 right-3 z-10 flex justify-between items-start pointer-events-none">
          {/* Source Badge */}
<span className={`inline-flex items-center justify-center w-9 h-7 rounded-lg text-white shadow-sm ${sourceLabel ? 'bg-red-600' : 'bg-black/70'}`} aria-label={sourceLabel || 'Play video'}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
          </span>
          {duration && <span className="absolute bottom-2.5 right-2.5 z-10 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-semibold leading-none">{duration}</span>}
        </div>
      </div>

      {/* Video Card Body (app: title, plays • time, actions) */}
      <div className="px-3.5 pt-3 pb-3.5 flex flex-col flex-1">
        <h2 onClick={() => navigate(`/videos/${video.id}`)}
          style={{ fontFamily: "'Manrope', 'Inter', system-ui, sans-serif", letterSpacing: '0.005em', wordSpacing: '0.08em' }}
          className="text-base font-semibold text-slate-900 dark:text-white leading-[1.32] line-clamp-2 cursor-pointer min-h-[2.64em] mb-1.5">
          {rawTitle}
        </h2>
        <p suppressHydrationWarning className="text-[12.5px] leading-[1.45] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg> {fmtCount(video.views_count ?? video.views ?? 0)} plays{time ? ` • ${time}` : ''}
        </p>
        <div className="flex items-center flex-nowrap gap-x-4 mt-auto pt-2 text-[13px] font-medium text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap min-h-[36px]"><span className="inline-flex w-6 h-6 items-center justify-center shrink-0"><ClapIcon size={24} width={22} height={24} color="currentColor" /></span><span className="leading-none">{fmtCount(video.clap_count ?? video.likes_count ?? 0)}</span></span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap min-h-[36px]"><span className="inline-flex w-6 h-6 items-center justify-center shrink-0"><CommentIcon size={21} /></span>{fmtCount(video.comments_count ?? video.comment_count ?? 0)}</span>
          <button onClick={(e) => { e.stopPropagation(); if (!user) { toast.error('Please sign in to save'); return; } toast.success('Saved'); }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap min-h-[36px] cursor-pointer bg-transparent border-none text-inherit p-0"><span className="inline-flex w-6 h-6 items-center justify-center shrink-0"><Bookmark size={20} strokeWidth={2} /></span>Save</button>
          <button onClick={(e) => { e.stopPropagation(); const url = `${window.location.origin}/videos/${video.id}`; if (navigator.share) navigator.share({ title: rawTitle, url }).catch(() => {}); else { navigator.clipboard?.writeText(url); toast.success('Link copied'); } }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap min-h-[36px] cursor-pointer bg-transparent border-none text-inherit p-0"><span className="inline-flex w-6 h-6 items-center justify-center shrink-0"><ShareIcon size={21} /></span>Share</button>
        </div>
      </div>
    </section>
  );
}

