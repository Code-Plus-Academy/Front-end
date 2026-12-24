'use client';

// Settings sidebar — mobile app settings_drawer.dart exact match
// (founder screenshot 2026-12-24). Profile settings click var ha drawer
// left slide-in hoto, mobile sarkhach: header, USER card, sections,
// Accounts Centre, Danger Zone, Log Out.
// Je website var manage hotat te real page var jatat; je app-only ahet
// (Downloads, Payments, Best Practices, Saved Replies, Accounts Centre)
// te dakhavle ahet pan click var "Install FocusGram Application" orbit
// popup (PR #79/#80 design) yeto — fake data nahi.

import { useEffect, useState } from 'react';
import {
  ArrowLeft, Search, Bell, QrCode, Pencil, Camera, BadgeCheck,
  GraduationCap, Gem, CreditCard, BarChart3, BookOpen, Reply,
  Shield, Code, Lock, Download, Laptop, Palette, Globe, HelpCircle,
  Network, AlertTriangle, LogOut, ChevronRight, Sparkles,
  Users, MessageCircle, Clapperboard, Compass, PenSquare, FileText,
  MessagesSquare, Video, Infinity as InfinityIcon, Star,
} from 'lucide-react';

// Mobile SettingsTokens (settings_tokens.dart)
const T = {
  primary: '#4648D4', primaryContainer: '#6063EE', primaryFixed: '#E1E0FF', onPrimaryFixed: '#07006C',
  secondary: '#00687A', secondaryContainer: '#57DFFE', secondaryFixed: '#ACEDFF',
  secondaryFixedDim: '#4CD7F6', onSecondaryFixed: '#001F26',
  tertiary: '#8127CF', tertiaryFixed: '#F0DBFF', tertiaryFixedDim: '#DCB8FF', onTertiaryFixed: '#2C0051',
  error: '#BA1A1A',
  surface: '#FAF8FF', lowest: '#FFFFFF', low: '#F2F3FF', container: '#EAEDFF', high: '#E2E7FF',
  onSurface: '#131B2E', onSurfaceVar: '#464554', outlineVariant: '#C7C4D7',
};
const FONT = "'Plus Jakarta Sans', system-ui, sans-serif";

function fmt(n) {
  const v = Number(n) || 0;
  return v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v);
}

export default function SettingsDrawer({ open, onClose, user, postsCount = 0, isVerified = false, navigate }) {
  const [installPopup, setInstallPopup] = useState(null); // {title, text}
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open) {
      const id = requestAnimationFrame(() => setMounted(true));
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const onKey = (e) => { if (e.key === 'Escape') { if (installPopup) setInstallPopup(null); else onClose(); } };
      document.addEventListener('keydown', onKey);
      return () => { cancelAnimationFrame(id); document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); setMounted(false); };
    }
  }, [open, installPopup, onClose]);

  if (!open) return null;

  const go = (path) => { onClose(); navigate(path); };
  const appOnly = (title, text) => setInstallPopup({ title, text });
  const avatar = user?.avatar_url || user?.avatar || null;
  const role = (user?.role || user?.category || user?.account_type || 'USER').toString().toUpperCase();

  const tile = ({ icon: Icon, iconBg, iconColor, title, subtitle, badge, dot, onClick }) => (
    <button key={title} type="button" onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '14px 16px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', boxSizing: 'border-box' }}>
      <span style={{ width: 40, height: 40, borderRadius: 12, background: iconBg, color: iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={20} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontFamily: FONT, fontSize: 14, fontWeight: 600, color: T.onSurface, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
          {badge}
          {dot && <span style={{ width: 8, height: 8, borderRadius: '50%', background: T.secondaryContainer, flexShrink: 0 }} />}
        </span>
        <span style={{ display: 'block', marginTop: 2, fontSize: 12, color: T.onSurfaceVar, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subtitle}</span>
      </span>
      <ChevronRight size={20} color="rgba(70,69,84,0.5)" style={{ flexShrink: 0 }} />
    </button>
  );
  const badge = (label, bg, color) => (
    <span style={{ padding: '2px 8px', borderRadius: 999, background: bg, color, fontFamily: FONT, fontSize: 9.5, fontWeight: 700, flexShrink: 0 }}>{label}</span>
  );
  const section = (title, items) => (
    <div style={{ marginTop: 18 }}>
      <div style={{ paddingLeft: 4, marginBottom: 8, fontFamily: FONT, fontSize: 10.5, fontWeight: 700, letterSpacing: 1, color: T.onSurfaceVar }}>{title}</div>
      <div style={{ background: T.lowest, borderRadius: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.03)', overflow: 'hidden' }}>
        {items.map((it, i) => (
          <div key={it.title}>
            {i > 0 && <div style={{ height: 1, background: 'rgba(199,196,215,0.12)' }} />}
            {tile(it)}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <div onClick={onClose} aria-hidden="true"
        style={{ position: 'fixed', inset: 0, zIndex: 290, background: 'rgba(11,8,48,0.35)', opacity: mounted ? 1 : 0, transition: 'opacity .28s ease' }} />
      <aside role="dialog" aria-modal="true" aria-label="Settings"
        style={{
          position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 291,
          width: 'min(380px, 90vw)', background: T.surface,
          borderRadius: '0 24px 24px 0', boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
          transform: mounted ? 'translateX(0)' : 'translateX(-102%)',
          transition: 'transform .32s cubic-bezier(.32,.72,.24,1)',
          display: 'flex', flexDirection: 'column', boxSizing: 'border-box',
          paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)',
        }}>
        {/* Header (mobile: back + Settings + search + bell + mini avatar) */}
        <div style={{ height: 60, flexShrink: 0, padding: '0 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(199,196,215,0.15)', boxSizing: 'border-box' }}>
          <button type="button" aria-label="Close settings" onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.onSurface, display: 'flex', padding: 4 }}>
            <ArrowLeft size={22} />
          </button>
          <span style={{ flex: 1, fontFamily: FONT, fontSize: 19, fontWeight: 700, letterSpacing: -0.3, color: T.onSurface }}>Settings</span>
          <button type="button" aria-label="Search" onClick={() => go('/search')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.onSurfaceVar, display: 'flex', padding: 6 }}>
            <Search size={21} />
          </button>
          <button type="button" aria-label="Notifications" onClick={() => go('/notifications')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.onSurfaceVar, display: 'flex', padding: 6 }}>
            <Bell size={21} />
          </button>
          <span style={{ width: 30, height: 30, borderRadius: '50%', background: T.primary, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
            {avatar ? <img src={avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (user?.name || user?.username || 'F').charAt(0).toUpperCase()}
          </span>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px 24px', boxSizing: 'border-box' }}>
          {/* USER card */}
          <div style={{ background: T.lowest, borderRadius: 20, padding: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button type="button" onClick={() => go('/settings?section=professional')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', borderRadius: 999, background: T.container, border: 'none', cursor: 'pointer', fontFamily: FONT, fontSize: 10, fontWeight: 700, letterSpacing: 0.5, color: T.primary }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: T.secondaryContainer }} />
                {role}
              </button>
              <span style={{ display: 'flex', gap: 2 }}>
                <button type="button" aria-label="Share profile" onClick={() => { try { navigator.clipboard?.writeText(`${window.location.origin}/u/${user?.username}`); } catch {} }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.onSurfaceVar, display: 'flex', padding: 6 }}>
                  <QrCode size={20} />
                </button>
                <button type="button" aria-label="Edit Profile" onClick={() => go('/profile/edit')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.onSurfaceVar, display: 'flex', padding: 6 }}>
                  <Pencil size={19} />
                </button>
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 6 }}>
              <button type="button" onClick={() => go('/posts/new')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 999, background: T.low, border: 'none', cursor: 'pointer', fontFamily: FONT, fontSize: 12, fontWeight: 600, color: T.onSurface, boxShadow: '0 1px 4px rgba(0,0,0,0.03)' }}>
                <Sparkles size={16} color={T.tertiary} />
                What&apos;s happening?
                <Pencil size={12} color="rgba(70,69,84,0.6)" />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
              <div style={{ position: 'relative', width: 96, height: 96 }}>
                <div style={{ width: 96, height: 96, borderRadius: '50%', padding: 3.5, boxSizing: 'border-box', background: `conic-gradient(${T.secondaryContainer}, ${T.primaryContainer}, ${T.tertiary}, ${T.secondaryContainer})`, boxShadow: '0 4px 10px rgba(70,72,212,0.2)' }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: T.lowest, padding: 2.5, boxSizing: 'border-box' }}>
                    {avatar
                      ? <img src={avatar} alt={user?.name || ''} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
                      : <span style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#E2E7FF', color: T.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 700 }}>{(user?.name || user?.username || 'F').charAt(0).toUpperCase()}</span>}
                  </div>
                </div>
                <button type="button" aria-label="Edit profile photo" onClick={() => go('/profile/edit')}
                  style={{ position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: '50%', background: T.primary, border: 'none', cursor: 'pointer', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.25)' }}>
                  <Camera size={15} />
                </button>
              </div>
            </div>

            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <span style={{ fontFamily: FONT, fontSize: 17, fontWeight: 700, color: T.onSurface, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name || user?.username}</span>
              {isVerified && <BadgeCheck size={18} color={T.primary} style={{ flexShrink: 0 }} />}
            </div>
            <div style={{ marginTop: 2, textAlign: 'center', fontSize: 12.5, color: T.onSurfaceVar }}>@{user?.username}</div>

            <div style={{ marginTop: 14, padding: '10px', borderRadius: 14, background: T.low, display: 'flex', boxSizing: 'border-box' }}>
              {[
                { label: 'Followers', value: fmt(user?.followers_count), color: T.onSurface, path: `/u/${user?.username}/followers` },
                { label: 'Following', value: fmt(user?.following_count), color: T.onSurface, path: `/u/${user?.username}/following` },
                { label: 'Posts', value: fmt(postsCount), color: T.tertiary, path: null },
              ].map((s, i) => (
                <button key={s.label} type="button" onClick={() => s.path && go(s.path)}
                  style={{ flex: 1, background: 'none', border: 'none', borderLeft: i ? '1px solid rgba(199,196,215,0.2)' : 'none', cursor: s.path ? 'pointer' : 'default', fontFamily: 'inherit', padding: 0 }}>
                  <span style={{ display: 'block', fontFamily: FONT, fontSize: 14.5, fontWeight: 700, color: s.color }}>{s.value}</span>
                  <span style={{ display: 'block', marginTop: 2, fontSize: 10.5, fontWeight: 500, color: T.onSurfaceVar }}>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {section('PROFILE AFFILIATIONS', [
            { icon: GraduationCap, iconBg: T.secondaryFixed, iconColor: T.secondary, title: 'Education & Certifications', subtitle: 'Schools, lab credentials & research papers', badge: badge('Verified', T.secondaryFixedDim, T.onSecondaryFixed), onClick: () => go('/settings?section=education') },
          ])}

          {section('MEMBERSHIP & CREATOR TOOLS', [
            { icon: Gem, iconBg: T.tertiaryFixed, iconColor: T.tertiary, title: 'Account Type & Pro Tools', subtitle: 'Switch Personal or Professional mode & permissions', badge: badge('Switch', T.tertiaryFixedDim, T.onTertiaryFixed), onClick: () => go('/settings?section=professional') },
            { icon: CreditCard, iconBg: T.container, iconColor: T.primary, title: 'Payments & Payouts', subtitle: 'Stripe Connect & creator earnings', onClick: () => appOnly('Payments & Payouts', 'Download the app to manage your creator payments and payouts in the FocusGram app.') },
            { icon: BarChart3, iconBg: T.high, iconColor: T.secondary, title: 'Your Insights', subtitle: 'Audience growth, engagement & reach', onClick: () => go('/settings?section=insights') },
            { icon: BookOpen, iconBg: T.high, iconColor: T.primary, title: 'Best Practices', subtitle: 'Creation, engagement, reach & growth guidance', onClick: () => appOnly('Best Practices', 'Download the app to read creator best practices in the FocusGram app.') },
            { icon: Reply, iconBg: T.high, iconColor: T.secondary, title: 'Saved Replies', subtitle: 'Reusable messages for chats and follow-ups', onClick: () => appOnly('Saved Replies', 'Download the app to use saved replies in your chats in the FocusGram app.') },
          ])}

          {section('SECURITY & PRIVACY', [
            { icon: Shield, iconBg: T.container, iconColor: T.primary, title: 'Account & Security', subtitle: 'Passkeys, 2-step verification, password', onClick: () => go('/settings?section=security') },
            { icon: Code, iconBg: T.high, iconColor: T.primary, title: 'GitHub Projects', subtitle: 'Sync repositories, showcase builds & track commits', badge: badge('Showcase', T.primaryFixed, T.onPrimaryFixed), onClick: () => go(`/u/${user?.username}?tab=Projects`) },
            { icon: Lock, iconBg: T.high, iconColor: T.onSurfaceVar, title: 'Privacy', subtitle: 'Visibility, disappearing messages, blocked accounts', onClick: () => go('/settings?section=privacy') },
            { icon: Download, iconBg: T.container, iconColor: T.primary, title: 'Downloads & Offline Files', subtitle: 'Saved notes, chat documents & offline storage', onClick: () => appOnly('Downloads & Offline Files', 'Download your files for offline reading in the FocusGram app.') },
            { icon: Laptop, iconBg: T.low, iconColor: T.onSurface, title: 'Linked Devices / Sessions', subtitle: 'MacBook Pro, iPad Air & Web', dot: true, onClick: () => go('/settings?section=security') },
          ])}

          {section('APP EXPERIENCE', [
            { icon: Bell, iconBg: T.container, iconColor: T.primary, title: 'Notifications', subtitle: 'Push, email digests, quiet focus hours', onClick: () => go('/settings?section=notifications') },
            { icon: Palette, iconBg: T.high, iconColor: T.tertiary, title: 'Appearance & Theme', subtitle: 'Focus purple, adaptive system light/dark', onClick: () => go('/settings?section=appearance') },
            { icon: Globe, iconBg: T.low, iconColor: T.onSurfaceVar, title: 'Language & Region', subtitle: 'English (US) · UTC+05:30', onClick: () => go('/settings?section=language') },
            { icon: HelpCircle, iconBg: T.low, iconColor: T.onSurfaceVar, title: 'Help & Support', subtitle: 'Community forum, contact us & FAQs', onClick: () => appOnly('Help & Support', 'Download the app to get help and support in the FocusGram app.') },
          ])}

          {/* Accounts Centre */}
          <div style={{ marginTop: 18, padding: 16, borderRadius: 20, background: T.low, boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span style={{ width: 32, height: 32, borderRadius: 8, background: T.lowest, color: T.primary, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Network size={18} />
                </span>
                <span>
                  <span style={{ display: 'block', fontFamily: FONT, fontSize: 14.5, fontWeight: 700, color: T.onSurface }}>Accounts Centre</span>
                  <span style={{ display: 'block', fontSize: 11, color: T.onSurfaceVar }}>FocusGram &amp; Meta Ecosystem</span>
                </span>
              </div>
              <button type="button" onClick={() => appOnly('Accounts Centre', 'Download the app to manage your connected accounts in the FocusGram app.')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600, color: T.primary, padding: 0 }}>
                Manage
              </button>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 12, lineHeight: 1.4, color: T.onSurfaceVar }}>
              Control connected experiences, unified avatar sync, and single sign-on across WhatsApp, Instagram, and FocusGram networks.
            </p>
            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'flex', gap: 8 }}>
                {[MessageCircle, Camera, InfinityIcon, Star].map((Icon, i) => (
                  <span key={i} style={{ width: 36, height: 36, borderRadius: '50%', background: T.lowest, color: T.onSurface, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
                    <Icon size={18} />
                  </span>
                ))}
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: T.primary }}>4 Connected</span>
            </div>
          </div>

          <button type="button" onClick={() => go('/settings?section=danger')}
            style={{ marginTop: 22, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 16px', borderRadius: 999, background: 'transparent', border: '1px solid rgba(186,26,26,0.3)', color: T.error, fontFamily: 'inherit', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', boxSizing: 'border-box' }}>
            <AlertTriangle size={18} />
            Danger Zone (Account Deletion &amp; Data)
          </button>

          <button type="button" onClick={() => go('/settings?section=logout')}
            style={{ marginTop: 10, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '14px 16px', borderRadius: 999, background: T.lowest, border: '1px solid rgba(186,26,26,0.15)', color: T.error, fontFamily: FONT, fontSize: 14, fontWeight: 600, cursor: 'pointer', boxSizing: 'border-box' }}>
            <LogOut size={18} />
            Log Out of FocusGram
          </button>

          <div style={{ marginTop: 16, textAlign: 'center', fontSize: 11, color: 'rgba(70,69,84,0.7)' }}>
            FocusGram V1.2026.1203 (Build 5) •{' '}
            <button type="button" onClick={() => go('/terms')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, color: 'inherit', textDecoration: 'underline', padding: 0 }}>Terms</button>
            {' '}•{' '}
            <button type="button" onClick={() => go('/privacy')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, color: 'inherit', textDecoration: 'underline', padding: 0 }}>Privacy Policy</button>
          </div>
        </div>
      </aside>

      {/* Install popup — PR #79/#80 orbit design, app-only features sathi */}
      {installPopup && (
        <div role="dialog" aria-modal="true" aria-label="Install FocusGram Application"
          onClick={() => setInstallPopup(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(11,8,48,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom))', boxSizing: 'border-box' }}>
          <div onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 'min(430px, 100%)', maxHeight: 'calc(100dvh - 24px)', overflowY: 'auto', boxSizing: 'border-box', background: 'linear-gradient(180deg,#F7FAFF 0%,#FFFFFF 55%)', borderRadius: 'clamp(22px, 6vw, 28px)', padding: 'clamp(14px, 4vw, 20px) clamp(14px, 4.5vw, 20px) clamp(16px, 4vw, 22px)', boxShadow: '0 24px 60px rgba(0,0,0,0.35)', color: '#0F172A' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontSize: 'clamp(10px, 2.8vw, 12px)', fontWeight: 700, letterSpacing: '0.22em', lineHeight: 1.7, color: '#7C8DB0', textTransform: 'uppercase' }}>
                One connected<br />space
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '7px clamp(10px, 3vw, 14px)', borderRadius: 999, background: '#E7FBF1', border: '1px solid #A7EBC8', color: '#047857', fontSize: 'clamp(10px, 2.8vw, 12px)', fontWeight: 800, letterSpacing: '0.08em', lineHeight: 1.35, whiteSpace: 'nowrap' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', flexShrink: 0 }} />
                ANDROID APP
              </span>
            </div>
            <div style={{ position: 'relative', height: 'clamp(205px, 36dvh, 308px)', marginTop: 6 }}>
              <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '52%', width: 'min(300px, 80vw)', maxWidth: '92%', aspectRatio: '1', transform: 'translate(-50%,-50%)', borderRadius: '50%', border: '1.5px dashed rgba(34,195,238,0.55)' }} />
              <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '52%', width: 'min(224px, 60vw)', maxWidth: '72%', aspectRatio: '1', transform: 'translate(-50%,-50%)', borderRadius: '50%', border: '1.5px solid rgba(139,61,255,0.28)' }} />
              <span style={{ position: 'absolute', left: '50%', top: '52%', transform: 'translate(-50%,-50%)', width: 'clamp(76px, 21vw, 104px)', height: 'clamp(76px, 21vw, 104px)', borderRadius: 'clamp(20px, 6vw, 28px)', background: '#fff', boxShadow: '0 18px 44px rgba(59,91,255,0.20)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src="/focusgram_logo.webp" alt="FocusGram" style={{ width: '75%', height: '75%', objectFit: 'contain' }} />
              </span>
              {[
                { label: 'Community', Icon: Users, color: '#0E7490', bg: '#E0F7FA', style: { left: 0, top: 6 } },
                { label: 'Notes', Icon: BookOpen, color: '#6D28D9', bg: '#EDE9FE', style: { right: 0, top: 30 } },
                { label: 'Posts', Icon: MessageCircle, color: '#1D4ED8', bg: '#DBEAFE', style: { left: 0, top: '38%' } },
                { label: 'Quick Bites', Icon: Clapperboard, color: '#BE123C', bg: '#FFE4E6', style: { right: 0, top: '38%' } },
                { label: 'Explore', Icon: Compass, color: '#7C3AED', bg: '#EDE9FE', style: { left: 2, bottom: 8 } },
                { label: 'Studio', Icon: PenSquare, color: '#A21CAF', bg: '#FAE8FF', style: { right: 2, bottom: 8 } },
              ].map(({ label, Icon, color, bg, style }) => (
                <span key={label} style={{ position: 'absolute', ...style, display: 'inline-flex', alignItems: 'center', gap: 6, padding: 'clamp(5px,1.6vw,7px) clamp(9px,2.8vw,12px) clamp(5px,1.6vw,7px) clamp(5px,1.6vw,7px)', borderRadius: 14, background: '#fff', border: '1px solid #E6EEF8', boxShadow: '0 8px 22px rgba(15,23,42,0.08)', fontSize: 'clamp(11px, 3.2vw, 13px)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  <span style={{ width: 'clamp(23px, 6.5vw, 28px)', height: 'clamp(23px, 6.5vw, 28px)', borderRadius: 9, background: bg, color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={16} />
                  </span>
                  {label}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
              {[
                { label: 'Articles', Icon: FileText, color: '#B45309', bg: '#FEF3C7' },
                { label: 'Messages', Icon: MessagesSquare, color: '#334155', bg: '#E2E8F0' },
                { label: 'Deep Bites', Icon: Video, color: '#047857', bg: '#D1FAE5' },
              ].map(({ label, Icon, color, bg }) => (
                <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: 'clamp(5px,1.6vw,7px) clamp(9px,2.8vw,12px) clamp(5px,1.6vw,7px) clamp(5px,1.6vw,7px)', borderRadius: 14, background: '#fff', border: '1px solid #E6EEF8', boxShadow: '0 8px 22px rgba(15,23,42,0.08)', fontSize: 'clamp(11px, 3.2vw, 13px)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  <span style={{ width: 'clamp(23px, 6.5vw, 28px)', height: 'clamp(23px, 6.5vw, 28px)', borderRadius: 9, background: bg, color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={16} />
                  </span>
                  {label}
                </span>
              ))}
            </div>
            <div style={{ borderTop: '1px solid #E6EEF8', marginTop: 'clamp(12px, 2.5dvh, 18px)', paddingTop: 'clamp(12px, 2dvh, 16px)', textAlign: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 'clamp(17px, 4.8vw, 20px)', fontWeight: 800, lineHeight: 1.3 }}>
                Install FocusGram Application
              </h2>
              <p style={{ margin: '8px 0 0', fontSize: 'clamp(14px, 4vw, 15.5px)', fontWeight: 700, lineHeight: 1.45 }}>
                A community for the way you learn.
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 'clamp(13px, 3.6vw, 14px)', lineHeight: 1.5, color: '#64748B' }}>
                Connect ideas, learning and publishing in one app.
              </p>
              <p style={{ margin: '10px 0 0', fontSize: 'clamp(13.5px, 3.8vw, 14.5px)', lineHeight: 1.5, color: '#475569' }}>
                {installPopup.text}
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 'clamp(14px, 2.5dvh, 18px)' }}>
                <button type="button" onClick={() => { setInstallPopup(null); go('/download'); }}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 'clamp(12px, 3.5vw, 14px) 16px', borderRadius: 999, background: '#7C3AED', color: '#fff', border: 'none', fontSize: 'clamp(14px, 4vw, 15px)', whiteSpace: 'nowrap', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxSizing: 'border-box' }}>
                  <Download size={18} />
                  Install the app
                </button>
                <button type="button" onClick={() => setInstallPopup(null)}
                  style={{ padding: 'clamp(12px, 3.5vw, 14px) clamp(16px, 5vw, 22px)', borderRadius: 999, background: 'transparent', border: '1px solid #CBD5E1', color: '#0F172A', fontSize: 'clamp(14px, 4vw, 15px)', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
