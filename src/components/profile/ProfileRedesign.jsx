'use client';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutGrid, Clapperboard, FolderGit2, GraduationCap, CircleUserRound,
  MapPin, CalendarDays, BadgeCheck, Settings, Share2, Check, Play,
  Eye, Heart, FileText, Newspaper, ShieldCheck, ChevronRight, FolderOpen,
  Star, GitFork, ExternalLink, Briefcase,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ProfileSnippets from './ProfileSnippets';
import PrivateProfileLock from './PrivateProfileLock';

// Unified responsive profile — mirrors the mobile app profile structure
// (cover, avatar + stats cards, identity, link/skill chips, Snipit
// Highlights, icon tabs) and widens gracefully on desktop.
// One component for all widths; replaces the Desktop/Mobile split.

const GRADIENT = 'linear-gradient(90deg,#22C3EE,#3B5BFF,#8B3DFF,#FF3DA6)';
const VERIFIED_TYPES = ['professional', 'creator', 'admin', 'mentor'];

const TABS = [
  { key: 'Posts', label: 'Posts', icon: LayoutGrid },
  { key: 'Videos', label: 'Deep Bites', icon: Clapperboard },
  { key: 'Projects', label: 'Projects', icon: FolderGit2 },
  { key: 'Education', label: 'Education', icon: GraduationCap },
  { key: 'About', label: 'About', icon: CircleUserRound },
];

function socialLinks(user) {
  const fmt = (platform, val) => {
    if (!val) return '';
    if (/^https?:\/\//.test(val)) return val;
    const clean = String(val).replace(/^@/, '');
    if (platform === 'website') return `https://${val}`;
    if (platform === 'github') return `https://github.com/${clean}`;
    if (platform === 'linkedin') return `https://linkedin.com/in/${clean}`;
    if (platform === 'twitter') return `https://twitter.com/${clean}`;
    if (platform === 'instagram') return `https://instagram.com/${clean}`;
    if (platform === 'youtube') return String(val).startsWith('@') ? `https://youtube.com/${val}` : `https://youtube.com/c/${clean}`;
    return val;
  };
  const label = (platform, val) => {
    const clean = String(val).replace(/^https?:\/\/(www\.)?/, '');
    if (platform === 'website') return clean;
    if (platform === 'github') return `github.com/${clean.replace(/^github\.com\//, '').replace(/^@/, '')}`;
    if (platform === 'linkedin') return `linkedin.com/in/${clean.replace(/^linkedin\.com\/in\//, '').replace(/^@/, '')}`;
    if (platform === 'twitter') return `twitter.com/${clean.replace(/^twitter\.com\//, '').replace(/^@/, '')}`;
    if (platform === 'instagram') return `instagram.com/${clean.replace(/^instagram\.com\//, '').replace(/^@/, '')}`;
    if (platform === 'youtube') return `youtube.com/${clean.replace(/^youtube\.com\/(c\/)?/, '')}`;
    return clean;
  };
  const links = user.social_links || {};
  return [
    ['website', user.website_url],
    ['github', user.github_username],
    ['linkedin', links.linkedin],
    ['twitter', links.twitter],
    ['youtube', links.youtube],
    ['instagram', links.instagram],
  ].filter(([, v]) => v).map(([platform, v]) => ({
    platform, label: label(platform, v), url: fmt(platform, v),
  }));
}

function postPath(p) {
  if (p.type === 'short' || p.item_kind === 'short') return `/shorts/${p.id || p.slug}`;
  if (p.item_kind === 'studio_video' || p.type === 'video') return `/videos/${p.id || p.slug}`;
  if (p.type === 'article' || p.type === 'tutorial') return `/articles/${p.slug}`;
  if (p.type === 'resource' || p.type === 'notes') return `/notes/resource/${p.slug}`;
  return `/posts/${p.id || p.slug}`;
}

function fmtCount(n) {
  const v = Number(n) || 0;
  return v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(v);
}

function fmtDuration(p) {
  const s = Number(p.duration_seconds || p.duration || 0);
  if (!s) return '';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const d = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (d < 1) return 'today';
  if (d < 30) return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)} mo ago`;
  return `${Math.floor(d / 365)} yr ago`;
}

function formatDisplayName(name) {
  const raw = String(name || '').trim();
  // Stored names sometimes arrive camel-cased without a space ("AtharvaKapse").
  return raw && !raw.includes(' ') ? raw.replace(/([a-z])([A-Z])/g, '$1 $2') : raw;
}

export default function ProfileRedesign({
  user, userPosts, userEducation, userCerts, userSkills, projects = [],
  isDark, C, activeTab, setActiveTab, isFollowing, hasRequested, onFollowToggle, isSelf = false,
}) {
  const navigate = useNavigate();
  const { user: currentUser, loading: authLoading, authStatus } = useAuth();
  const [followLoading, setFollowLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState({});
  const toggleExpanded = (key) => setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  // Minimum content first; "View all" expands the section (lazy feel,
  // images already loading="lazy" so off-screen thumbs are not fetched).
  const visible = (key, items, min) => (expanded[key] ? items : items.slice(0, min));
  const viewAllBtn = (key, total, min) => total > min ? (
    <button type="button" onClick={() => toggleExpanded(key)}
      style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0, fontSize: 13.5, fontWeight: 700, color: '#8B3DFF', whiteSpace: 'nowrap' }}>
      {expanded[key] ? 'Show less ↑' : `View all (${total}) →`}
    </button>
  ) : null;

  const normUsername = (v) => String(v || '').trim().replace(/^@/, '').toLowerCase();
  // Cached auth user (localStorage `cpa_user`) may carry older field shapes
  // (user_id / user_name / handle) depending on which login flow wrote it,
  // so check every known alias before deciding this is someone else.
  const currentUserId = currentUser?.id || currentUser?.user_id || currentUser?._id || null;
  const currentUsername = normUsername(
    currentUser?.username || currentUser?.user_name || currentUser?.handle || ''
  );
  const isOwnProfile = !!(
    isSelf || user.is_self || user.isSelf ||
    (currentUserId && user.id && String(currentUserId) === String(user.id)) ||
    (currentUsername && currentUsername === normUsername(user.username))
  );
  // While auth is still resolving we do not know yet whether this is the
  // viewer's own profile — never flash Following/Message in that window.
  const authResolving = !isOwnProfile && !currentUser &&
    (authLoading || authStatus === 'loading');
  const isVerified = !!(user.is_verified || VERIFIED_TYPES.includes(user.account_type));
  const isOnline = !!(user.is_online || user.online_status === 'online');
  const isPrivateLocked = user.is_private && !isFollowing && !isOwnProfile;
  const links = socialLinks(user);
  const joined = user.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : '';

  const feedPosts = userPosts.filter(p => !['video', 'short', 'article', 'tutorial', 'resource', 'notes', 'project'].includes(p.type));
  const quickBites = userPosts.filter(p => p.type === 'short' || p.item_kind === 'short');
  const deepBites = userPosts.filter(p => (p.type === 'video' || p.item_kind === 'studio_video') && p.type !== 'short');
  const notes = userPosts.filter(p => p.type === 'resource' || p.type === 'notes');
  const articles = userPosts.filter(p => p.type === 'article' || p.type === 'tutorial');
  const projectPosts = userPosts.filter(p => p.type === 'project');

  const card = {
    background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 20, boxSizing: 'border-box',
  };
  const chip = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '8px 14px', borderRadius: 999, fontSize: 13, fontWeight: 600,
    background: isDark ? 'rgba(139,61,255,0.14)' : '#EEF2FF',
    color: C.text, border: `1px solid ${C.border}`,
    textDecoration: 'none', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box',
  };

  const shareProfile = async () => {
    const url = `${window.location.origin}/u/${user.username}`;
    try {
      if (navigator.share) { await navigator.share({ title: user.name || user.username, url }); return; }
      throw new Error('no-share');
    } catch {
      try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
    }
  };

  const thumb = (p, ratio) => (
    <div style={{ position: 'relative', aspectRatio: ratio, background: p.gradient || '#EEF2FF', overflow: 'hidden' }}>
      {p.thumbnail_url
        ? <img src={p.thumbnail_url} alt={p.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : <div style={{ padding: 12, fontWeight: 800, fontSize: 13, color: '#1E1B4B', lineHeight: 1.35, overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' }}>{p.title}</div>}
    </div>
  );

  const listRow = (p, icon) => (
    <button key={p.id || p.slug} type="button" onClick={() => navigate(postPath(p))}
      style={{ ...card, display: 'flex', gap: 14, alignItems: 'center', width: '100%', maxWidth: '100%', minWidth: 0, padding: 12, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}>
      <div className="fg-list-thumb" style={{ width: 96, flex: '0 1 96px', minWidth: 0, borderRadius: 12, overflow: 'hidden' }}>{thumb(p, '16/10')}</div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div title={p.title} style={{ fontWeight: 800, fontSize: 15, color: C.text, overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{p.title}</div>
        <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: 12.5, color: C.textMuted, flexWrap: 'wrap' }}>
          {icon}
          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Eye size={14} /> {fmtCount(p.view_count)}</span>
          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Heart size={14} /> {fmtCount(p.clap_count)}</span>
          {fmtDuration(p) && <span>{fmtDuration(p)}</span>}
          {p.created_at && <span>{timeAgo(p.created_at)}</span>}
        </div>
      </div>
      <ChevronRight size={18} color={C.textMuted} style={{ flexShrink: 0 }} />
    </button>
  );

  const sectionHead = (title, key, total, min) => (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, minWidth: 0, margin: '26px 0 12px' }}>
      <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: C.text }}>{title}</h2>
      {key && viewAllBtn(key, total, min)}
    </div>
  );

  const empty = (title, sub, Icon = FolderOpen) => (
    <div style={{ ...card, padding: '40px 20px', textAlign: 'center' }}>
      <div style={{ width: 72, height: 72, margin: '0 auto 14px', borderRadius: 20, background: isDark ? 'rgba(139,61,255,0.14)' : '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={32} color="#8B3DFF" />
      </div>
      <div style={{ fontWeight: 900, fontSize: 17, color: C.text }}>{title}</div>
      {sub && <div style={{ fontSize: 13.5, color: C.textMuted, marginTop: 6 }}>{sub}</div>}
    </div>
  );

  return (
    <div className="fg-profile">
      <style>{`
        .fg-profile{width:100%;max-width:1080px;margin:0 auto;padding:0 16px calc(112px + env(safe-area-inset-bottom));box-sizing:border-box;overflow-x:clip}
        .fg-profile *,.fg-profile *::before,.fg-profile *::after{box-sizing:border-box}
        .fg-profile img{max-width:100%}
        .fg-head{display:flex;gap:20px;align-items:flex-end;min-width:0}
        .fg-avatar{width:128px;height:128px;margin-top:-56px;flex:0 0 auto}
        .fg-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;flex:1;min-width:0}
        .fg-stat{border-radius:20px;padding:16px 8px;text-align:center;min-width:0;overflow:hidden}
        .fg-actions{display:flex;gap:10px;min-width:0}
        .fg-actions .fg-main{flex:1;min-width:0}
        .fg-tabs{display:flex;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;max-width:100%;-webkit-overflow-scrolling:touch}
        .fg-tabs::-webkit-scrollbar{display:none}
        .fg-tab{flex:1 1 0;min-width:0}
        .fg-tab-label{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .fg-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
        .fg-quick{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,100%),1fr));gap:12px}
        .fg-projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));gap:14px;min-width:0}
        .fg-about{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
        @media(min-width:900px){.fg-about{grid-template-columns:repeat(2,minmax(0,1fr))}.fg-grid{gap:8px}}
        @media(max-width:640px){
          .fg-profile{padding:0 12px calc(124px + env(safe-area-inset-bottom))}
          .fg-head{gap:10px}.fg-avatar{width:84px;height:84px;margin-top:-36px}
          .fg-stats{gap:8px}.fg-stat{padding:12px 4px;border-radius:16px}
          .fg-quick{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
          .fg-projects{grid-template-columns:minmax(0,1fr)}
          .fg-list-thumb{flex-basis:76px!important}
          .fg-tab{padding-left:2px!important;padding-right:2px!important;font-size:11px!important}
          .fg-tab svg{width:20px;height:20px}
        }
      `}</style>

      {/* ── Header: avatar + stats cards (mobile app structure) ── */}
      <div className="fg-head">
        <div className="fg-avatar" style={{ position: 'relative' }}>
          <div style={{
            width: '100%', height: '100%', borderRadius: '50%', padding: 3,
            background: GRADIENT, boxSizing: 'border-box',
          }}>
            {(user.avatar_url || user.avatar)
              ? <img src={user.avatar_url || user.avatar} alt={user.name || user.username}
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', border: `3px solid ${C.bg}`, boxSizing: 'border-box' }} />
              : <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#3B5BFF', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 900, border: `3px solid ${C.bg}`, boxSizing: 'border-box' }}>
                  {(user.name || user.username || 'U').charAt(0).toUpperCase()}
                </div>}
          </div>
          {isOnline && (
            <span aria-label="Active now" title="Active now" style={{
              position: 'absolute', right: 6, bottom: 8, width: 20, height: 20, borderRadius: '50%',
              background: '#22C55E', border: `3px solid ${C.bg}`,
            }} />
          )}
          {isOwnProfile && (
            <button type="button" aria-label="Change profile photo" onClick={() => navigate('/profile/edit')}
              style={{ position: 'absolute', right: -2, bottom: -2, width: 34, height: 34, borderRadius: '50%', border: `3px solid ${C.bg}`, background: '#8B3DFF', color: '#fff', cursor: 'pointer', fontSize: 15, lineHeight: 1 }}>
              +
            </button>
          )}
        </div>

        <div className="fg-stats">
          {[
            { label: 'Posts', value: feedPosts.length, path: null },
            { label: 'Followers', value: user.followers_count || 0, path: `/u/${user.username}/followers` },
            { label: 'Following', value: user.following_count || 0, path: `/u/${user.username}/following` },
          ].map(s => (
            <button key={s.label} type="button" className="fg-stat"
              onClick={() => s.path && navigate(s.path)}
              style={{ ...card, cursor: s.path ? 'pointer' : 'default', fontFamily: 'inherit' }}>
              <div style={{ fontSize: 24, fontWeight: 900, color: C.text, lineHeight: 1.1 }}>{fmtCount(s.value)}</div>
              <div style={{ fontSize: 13, color: C.textMuted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* ── Identity ── */}
      <div style={{ marginTop: 18 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(24px, 7vw, 30px)', fontWeight: 900, color: C.text, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', overflowWrap: 'anywhere', minWidth: 0 }}>
          {formatDisplayName(user.name || user.username)}
          {isVerified && <BadgeCheck size={26} color="#3B5BFF" aria-label="Verified" />}
        </h1>
        <div style={{ fontSize: 16, color: C.textMuted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>@{user.username}</div>
        {user.account_type && (
          <div style={{ marginTop: 8 }}>
            <span style={{ ...chip, color: '#8B3DFF', fontWeight: 800, padding: '4px 12px' }}>
              #{user.account_type === 'professional' ? 'professional' : user.account_type}
            </span>
          </div>
        )}
        {(user.location || joined) && (
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 12, fontSize: 14.5, color: C.textSec }}>
            {user.location && <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><MapPin size={16} /> {user.location}</span>}
            {joined && <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><CalendarDays size={16} /> Joined {joined}</span>}
          </div>
        )}
        {user.bio && (
          <p style={{ margin: '12px 0 0', fontSize: 15.5, lineHeight: 1.55, color: C.text, whiteSpace: 'pre-line', maxWidth: 720, overflowWrap: 'anywhere' }}>{user.bio}</p>
        )}

        {links.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {links.map(l => (
              <a key={l.platform} href={l.url} target="_blank" rel="noreferrer" style={chip}>
                <span title={l.label} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{l.label}</span>
              </a>
            ))}
          </div>
        )}

        {userSkills.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
            {userSkills.map((s, i) => (
              <span key={s.name + i} style={{
                padding: '7px 16px', borderRadius: 999, fontSize: 13.5, fontWeight: 700, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                background: i === 0 ? '#8B3DFF' : (isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE'),
                color: i === 0 ? '#fff' : '#7C3AED',
              }}>{s.name}</span>
            ))}
          </div>
        )}

        {/* ── Actions ── */}
        <div className="fg-actions" style={{ marginTop: 16, maxWidth: 480 }}>
          {isOwnProfile ? (
            <>
              <button type="button" className="fg-main" onClick={() => navigate('/profile/edit')}
                style={{ padding: '10px 18px', borderRadius: 999, border: 'none', background: '#8B3DFF', color: '#fff', fontSize: 14.5, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                Edit Profile
              </button>
              <button type="button" aria-label="Settings" onClick={() => navigate('/settings')}
                style={{ ...card, width: 42, minHeight: 42, borderRadius: 999, cursor: 'pointer', color: C.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Settings size={19} />
              </button>
              <button type="button" aria-label="Share profile" onClick={shareProfile}
                style={{ ...card, width: 42, minHeight: 42, borderRadius: 999, cursor: 'pointer', color: C.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {copied ? <Check size={19} color="#22C55E" /> : <Share2 size={19} />}
              </button>
            </>
          ) : authResolving ? (
            <div aria-hidden="true" className="fg-main"
              style={{ padding: '15px 20px', borderRadius: 999, background: C.surface, border: `1px solid ${C.border}`, minHeight: 42 }} />
          ) : currentUser ? (
            <>
              <button type="button" className="fg-main" disabled={followLoading}
                onClick={async () => { setFollowLoading(true); try { await onFollowToggle?.(); } finally { setFollowLoading(false); } }}
                style={{
                  padding: '10px 18px', borderRadius: 999, fontSize: 14.5, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  border: (isFollowing || hasRequested) ? `1px solid ${C.border}` : 'none',
                  background: (isFollowing || hasRequested) ? C.surface : '#8B3DFF',
                  color: (isFollowing || hasRequested) ? C.text : '#fff',
                  opacity: followLoading ? 0.6 : 1,
                }}>
                {hasRequested ? 'Requested' : isFollowing ? <><Check size={16} strokeWidth={3} /> Following</> : 'Follow'}
              </button>
              <button type="button" className="fg-main" onClick={() => navigate(`/network?dm=${user.username}`)}
                style={{ ...card, padding: '10px 18px', borderRadius: 999, fontSize: 14.5, fontWeight: 800, cursor: 'pointer', color: C.text, fontFamily: 'inherit', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                Message
              </button>
              <button type="button" aria-label="Share profile" onClick={shareProfile}
                style={{ ...card, width: 42, minHeight: 42, borderRadius: 999, cursor: 'pointer', color: C.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {copied ? <Check size={19} color="#22C55E" /> : <Share2 size={19} />}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {isPrivateLocked ? (
        <div style={{ marginTop: 28 }}>
          <PrivateProfileLock user={user} isDark={isDark} hasRequested={hasRequested}
            onFollowToggle={onFollowToggle} followLoading={followLoading} C={C} />
        </div>
      ) : (
        <>
          {/* ── Snipit Highlights ── */}
          <div style={{ marginTop: 30 }}>
            <h2 style={{ margin: '0 0 4px', fontSize: 19, fontWeight: 900, color: C.text }}>Snipit Highlights</h2>
            <ProfileSnippets username={user.username} isOwnProfile={isOwnProfile} />
          </div>

          {/* ── Tabs ── */}
          <div className="fg-tabs" role="tablist" style={{ borderBottom: `1px solid ${C.border}`, marginTop: 8 }}>
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button key={key} type="button" role="tab" aria-selected={active} className="fg-tab"
                  onClick={() => setActiveTab(key)}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                    padding: '12px 4px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                    color: active ? C.text : C.textMuted, fontSize: 12.5, fontWeight: active ? 900 : 600,
                    borderBottom: active ? '3px solid #8B3DFF' : '3px solid transparent', marginBottom: -1,
                  }}>
                  <Icon size={24} strokeWidth={active ? 2.4 : 1.8} />
                  <span className="fg-tab-label">{label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ paddingTop: 18 }}>
            {activeTab === 'Posts' && (
              feedPosts.length ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
                    <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: C.text }}>Posts</h2>
                    {viewAllBtn('posts', feedPosts.length, 9)}
                  </div>
                  <div className="fg-grid">
                    {visible('posts', feedPosts, 9).map(p => (
                      <button key={p.id || p.slug} type="button" onClick={() => navigate(postPath(p))}
                        style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', borderRadius: 8, overflow: 'hidden', position: 'relative', width: '100%', minWidth: 0 }}>
                        {thumb(p, '1/1')}
                        <span style={{ position: 'absolute', left: 8, bottom: 8, display: 'inline-flex', gap: 4, alignItems: 'center', color: '#fff', fontSize: 12, fontWeight: 800, textShadow: '0 1px 6px rgba(0,0,0,.7)' }}>
                          <Eye size={14} /> {fmtCount(p.view_count)}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : empty('No posts yet', isOwnProfile ? 'Your posts will appear here.' : 'Posts will appear here.', LayoutGrid)
            )}

            {activeTab === 'Videos' && (
              <>
                {quickBites.length > 0 && (
                  <>
                    {sectionHead('Quick Bites', 'quick', quickBites.length, 6)}
                    <div className="fg-quick">
                      {visible('quick', quickBites, 6).map(p => (
                        <button key={p.id || p.slug} type="button" onClick={() => navigate(postPath(p))}
                          style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', borderRadius: 16, overflow: 'hidden', position: 'relative', textAlign: 'left', width: '100%', minWidth: 0 }}>
                          {thumb(p, '9/16')}
                          <span style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 10, background: 'linear-gradient(transparent 55%, rgba(0,0,0,.65))', color: '#fff' }}>
                            <span style={{ fontWeight: 800, fontSize: 13, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' }}>{p.title}</span>
                            <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', fontSize: 12, marginTop: 4 }}>
                              <Play size={13} /> {fmtCount(p.view_count)}{fmtDuration(p) ? ` · ${fmtDuration(p)}` : ''}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {deepBites.length > 0 && (
                  <>
                    {sectionHead('Deep Bites', 'deep', deepBites.length, 4)}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {visible('deep', deepBites, 4).map(p => listRow(p, <Play size={14} />))}
                    </div>
                  </>
                )}
                {notes.length > 0 && (
                  <>
                    {sectionHead('Material / Notes', 'notes', notes.length, 4)}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {visible('notes', notes, 4).map(p => listRow(p, <FileText size={14} />))}
                    </div>
                  </>
                )}
                {articles.length > 0 && (
                  <>
                    {sectionHead('Articles', 'articles', articles.length, 4)}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {visible('articles', articles, 4).map(p => listRow(p, <Newspaper size={14} />))}
                    </div>
                  </>
                )}
                {!quickBites.length && !deepBites.length && !notes.length && !articles.length &&
                  empty('No videos yet', 'Quick Bites, Deep Bites, notes and articles will appear here.', Clapperboard)}
              </>
            )}

            {activeTab === 'Projects' && (
              projects.length ? (
                <>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>{viewAllBtn('projects', projects.length, 4)}</div>
                <div className="fg-projects">
                  {visible('projects', projects, 4).map(pr => (
                    <div key={pr.short_id || pr.repo_full_name} style={{ ...card, overflow: 'hidden', minWidth: 0, maxWidth: '100%' }}>
                      {pr.cover_image_url && (
                        <img src={pr.cover_image_url} alt={pr.title || pr.repo_full_name} loading="lazy"
                          style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
                      )}
                      <div style={{ padding: 16, minWidth: 0 }}>
                        <div title={pr.title || pr.repo_full_name} style={{ fontWeight: 900, fontSize: 16, color: C.text, overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{pr.title || pr.repo_full_name}</div>
                        {pr.repo_full_name && <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pr.repo_full_name}</div>}
                        {pr.description && <p style={{ fontSize: 13.5, color: C.textSec, lineHeight: 1.5, margin: '8px 0 0', overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' }}>{pr.description}</p>}
                        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 12, fontSize: 12.5, color: C.textMuted }}>
                          {pr.repo_language && <span>{pr.repo_language}</span>}
                          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Star size={14} /> {fmtCount(pr.stars_count)}</span>
                          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><GitFork size={14} /> {fmtCount(pr.forks_count)}</span>
                        </div>
                        {Array.isArray(pr.topics) && pr.topics.length > 0 && (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                            {pr.topics.slice(0, 5).map(t => (
                              <span key={t} style={{ fontSize: 11.5, fontWeight: 700, padding: '3px 10px', borderRadius: 999, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', color: '#7C3AED' }}>{t}</span>
                            ))}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap', minWidth: 0 }}>
                          {pr.repo_full_name && (
                            <a href={`https://github.com/${pr.repo_full_name}`} target="_blank" rel="noreferrer" style={chip}>
                              GitHub <ExternalLink size={13} />
                            </a>
                          )}
                          {pr.homepage_url && (
                            <a href={pr.homepage_url} target="_blank" rel="noreferrer" style={chip}>
                              Live <ExternalLink size={13} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                </>
              ) : projectPosts.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {visible('projects', projectPosts, 4).map(p => listRow(p, <Briefcase size={14} />))}
                </div>
              ) : empty('No public projects yet', 'Projects this creator chooses to share publicly will appear here.')
            )}

            {activeTab === 'Education' && (
              <>
                {userEducation.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {userEducation.map((edu, i) => (
                      <div key={i} style={{ ...card, padding: 20 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: C.text }}>Education</h3>
                          <span style={{ fontSize: 12, fontWeight: 800, padding: '5px 12px', borderRadius: 999, background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', color: '#7C3AED' }}>Academic</span>
                        </div>
                        <div style={{ display: 'flex', gap: 16, marginTop: 16, minWidth: 0 }}>
                          <div style={{ width: 56, height: 56, borderRadius: 16, flexShrink: 0, background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <GraduationCap size={28} color="#8B3DFF" />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 900, fontSize: 17, color: C.text, overflowWrap: 'anywhere' }}>{edu.degree}</div>
                            {edu.school && <div style={{ fontSize: 14.5, color: C.textSec, marginTop: 4, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{edu.school}</div>}
                            {edu.specialization && (
                              <span style={{ display: 'inline-block', marginTop: 10, fontSize: 13, fontWeight: 800, padding: '6px 14px', borderRadius: 999, background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', color: '#7C3AED' }}>
                                {edu.specialization}
                              </span>
                            )}
                            {edu.period && <div style={{ fontSize: 13.5, color: C.textMuted, marginTop: 10 }}>{edu.period}</div>}
                            {edu.grade && <div style={{ fontSize: 13.5, color: C.textMuted, marginTop: 4 }}>{edu.grade}</div>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : empty('No education details yet', 'Academic history will appear here.', GraduationCap)}

                {userCerts.length > 0 && (
                  <>
                    {sectionHead('Certifications', 'certs', userCerts.length, 4)}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {visible('certs', userCerts, 4).map((cert, i) => (
                        <div key={i} style={{ ...card, padding: 16, display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', minWidth: 0 }}>
                          <div>
                            <div style={{ fontWeight: 800, color: C.text, overflowWrap: 'anywhere' }}>{cert.title}</div>
                            <div style={{ fontSize: 13, color: C.textMuted, marginTop: 3 }}>
                              {[cert.issuer, cert.date].filter(Boolean).join(' · ')}
                            </div>
                          </div>
                          {cert.url && (
                            <a href={cert.url} target="_blank" rel="noreferrer" style={chip}>Verify <ExternalLink size={13} /></a>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {activeTab === 'About' && (
              <div className="fg-about">
                <div style={{ ...card, padding: 20 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 900, color: C.text, borderLeft: '4px solid #8B3DFF', paddingLeft: 10 }}>Bio</h3>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: C.textSec, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                    {user.bio || 'No bio provided.'}
                  </p>
                </div>
                <div style={{ ...card, padding: 20 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 900, color: C.text, borderLeft: '4px solid #8B3DFF', paddingLeft: 10 }}>Details</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14.5, color: C.textSec }}>
                    {user.location && <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><MapPin size={16} /> {user.location}</span>}
                    {joined && <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><CalendarDays size={16} /> Joined {joined}</span>}
                    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <Briefcase size={16} /> {user.account_type === 'professional' ? 'Professional Account' : 'Personal Account'}
                    </span>
                  </div>
                </div>
                <div style={{ ...card, padding: 20 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 900, color: C.text, borderLeft: '4px solid #8B3DFF', paddingLeft: 10 }}>Skills</h3>
                  {userSkills.length ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {userSkills.map((s, i) => (
                        <span key={s.name + i} style={{ padding: '7px 16px', borderRadius: 999, fontSize: 13.5, fontWeight: 700, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: isDark ? 'rgba(139,61,255,0.16)' : '#EDE9FE', color: '#7C3AED' }}>{s.name}</span>
                      ))}
                    </div>
                  ) : <span style={{ fontSize: 14, color: C.textMuted }}>No skills listed yet.</span>}
                </div>
                <div style={{ ...card, padding: 20 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 900, color: C.text, borderLeft: '4px solid #8B3DFF', paddingLeft: 10 }}>Connect</h3>
                  {links.length ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {links.map(l => (
                        <a key={l.platform} href={l.url} target="_blank" rel="noreferrer"
                          style={{ ...chip, justifyContent: 'space-between', padding: '12px 16px', borderRadius: 14 }}>
                          <span title={l.label} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{l.label}</span>
                          <ChevronRight size={16} />
                        </a>
                      ))}
                    </div>
                  ) : <span style={{ fontSize: 14, color: C.textMuted }}>No links added yet.</span>}
                </div>
                {isOwnProfile && (
                  <button type="button" onClick={() => navigate('/settings?section=security')}
                    style={{ ...card, padding: 20, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', display: 'flex', gap: 14, alignItems: 'center', width: '100%' }}>
                    <span style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, background: isDark ? 'rgba(34,197,94,0.14)' : '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ShieldCheck size={24} color="#16A34A" />
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 900, fontSize: 15.5, color: C.text, overflowWrap: 'anywhere' }}>Two-factor authentication (2FA)</span>
                      <span style={{ display: 'block', fontSize: 13, color: C.textMuted, marginTop: 3 }}>
                        Manage TOTP, recovery codes and security events in Settings.
                      </span>
                    </span>
                    <ChevronRight size={18} color={C.textMuted} />
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
