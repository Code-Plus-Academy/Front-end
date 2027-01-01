'use client';

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { useState, useRef, useEffect } from 'react';
import { Home, Compass, BookOpen, MessageCircle, Bookmark, Bell, X, Sparkles, Menu, Settings, LogOut, Download, Wallet, Search, PenSquare, ChevronRight, ArrowRight, Shield, FileText, CircleUserRound, Users, Clapperboard, Video, MessagesSquare } from 'lucide-react';
import UserMenuDropdown from './UserMenuDropdown';
import FocusGramBrand from '../brand/FocusGramBrand';
import NotesArenaBrand from '../brand/NotesArenaBrand';
const logoDark = '/cpa-logo-name-dark.png';
const logoLight = '/cpa-logo-name-light.png';
const cpaIconDark = '/cpa-icon-dark.png';
const cpaIconLight = '/cpa-icon-light.png';
import NotificationsPanel from '../notifications/NotificationsPanel';
import { OfficialTypeIcon } from '../icons/OfficialIcons';
import { MATERIAL_EXPLORE_PATH, isExploreMaterialLocation } from '../../lib/exploreTab';

export default function Navbar({ notifCount = 0 }) {
  const { user, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { unreadNotifications, unreadMessages } = useNotifications();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = resolvedTheme === 'dark';
  const [dropOpen, setDropOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifAnchorRef = useRef(null);
  useEffect(()=>{const h=()=>setNotifOpen(v=>!v);window.addEventListener('fg:toggle-notifications',h);return()=>window.removeEventListener('fg:toggle-notifications',h)},[]);
  const dropRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const isSearchPage = location.pathname.includes('/explore=SEARCH') || (location.pathname === '/search' || location.pathname.includes('/explore/search'));
  const isExplorePage = location.pathname === '/explore';
  const isNotesPage = location.pathname.startsWith('/notes') || location.pathname.startsWith('/resources');
  const isNetworkPage = location.pathname.startsWith('/network');

  // Mobile-only slide-out drawer for main app nav (Home/Explore/Notes Arena/etc),
  // since the desktop SidebarRail is hidden below 768px. Opened by tapping the
  // brand logo while on a Notes Arena page on a small screen.
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Downloads / FOCUS Wallet app-only features: click var install popup.
  const [installPopup, setInstallPopup] = useState(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    setIsMobileViewport(mq.matches);
    const handler = (e) => setIsMobileViewport(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Close the drawer automatically on route change
  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  // Esc closes the install popup first, then the drawer; body scroll locks
  useEffect(() => {
    if (!mobileNavOpen && !installPopup) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (installPopup) setInstallPopup(null);
      else setMobileNavOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.toggle('fg-sidebar-open', mobileNavOpen);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('fg-sidebar-open');
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileNavOpen, installPopup]);

  // Sidebar sections — mobile app settings_drawer structure exact match.
  // Downloads / FOCUS Wallet app-only ahet: click var "Install FocusGram
  // Application" popup, fake balance/content dakhavat nahi.
  const sidebarSections = [
    {
      id: 'main', title: 'MAIN',
      items: [
        { id: 'notes', path: MATERIAL_EXPLORE_PATH, icon: BookOpen, official: 'material', label: 'Material', subtitle: 'Study and share material' },
        { id: 'saved', path: '/saved', icon: Bookmark, label: 'Saved', subtitle: 'Your saved resources' },
        { id: 'downloads', path: null, popup: 'downloads', icon: Download, label: 'Downloads', subtitle: 'Offline files' },
      ],
    },
    {
      id: 'rewards', title: 'REWARDS',
      items: [
        { id: 'wallet', path: null, popup: 'wallet', icon: Wallet, label: 'FOCUS Wallet', subtitle: 'View your balance and transactions' },
      ],
    },
    {
      id: 'explore', title: 'EXPLORE',
      items: [
        { id: 'career', path: '/career', icon: Compass, label: 'Career', subtitle: 'Explore opportunities' },
        { id: 'studio', path: '/creator/dashboard', icon: Sparkles, label: 'Studio', subtitle: 'Create and manage your content' },
        { id: 'explore', path: '/explore', icon: Compass, label: 'Explore', subtitle: 'Discover new content' },
        { id: 'network', path: '/network', icon: Users, label: 'Network', subtitle: 'Connect with your circle', badge: unreadMessages },
        { id: 'notifications', path: '/notifications', icon: Bell, label: 'Notifications', subtitle: 'Your latest updates', badge: unreadNotifications },
        { id: 'home', path: user ? '/feed' : '/', icon: Home, label: 'Home', subtitle: 'Your FocusGram feed' },
      ],
    },
  ];

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close dropdown on Escape key
  useEffect(() => {
    if (!dropOpen) return;
    const onEsc = (e) => { if (e.key === 'Escape') setDropOpen(false); };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [dropOpen]);

  // Cmd/Ctrl+K anywhere else opens Search and focuses its input;
  // on /search the page's own handler focuses the sticky input.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && location.pathname !== '/search') {
        e.preventDefault();
        navigate('/search?focus=1');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [location.pathname, navigate]);

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <>
      <style>{`
        .glass-nav-explore { background: var(--surface, #ffffff); background-color: var(--surface, #ffffff); backdrop-filter: none; -webkit-backdrop-filter: none; border-bottom: 1px solid var(--border); border-radius: 40vw; margin: 15px; }
        html[data-theme="dark"] .glass-nav-explore { background: var(--surface, #1e293b) !important; background-color: var(--surface, #1e293b) !important; }
        .ytSearchboxComponentInputContainer {
          display: flex;
          width: 100%;
          align-items: center;
          border-radius: 40px;
          border: 1px solid var(--border);
          background: var(--s2);
          overflow: hidden;
          height: 38px;
          transition: all 0.2s ease;
        }
        .ytSearchboxComponentInputContainer:focus-within {
          border-color: #a855f7;
          background: var(--bg);
        }
        .ytSearchboxComponentInputBox {
          display: flex;
          flex: 1;
          height: 100%;
          padding: 0 14px;
          align-items: center;
        }
        .ytSearchboxComponentSearchForm {
          display: flex;
          flex: 1;
          height: 100%;
        }
        .ytSearchboxComponentInput {
          width: 100%;
          height: 100%;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-size: 14px;
          font-family: inherit;
        }
        .ytSearchboxComponentSearchButton {
          width: 48px;
          height: 100%;
          border: none;
          background: var(--s3);
          border-left: 1px solid var(--border);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text);
          transition: background 0.2s;
        }
        .ytSearchboxComponentSearchButton:hover {
          background: var(--border-bright);
        }
        .hub-search-input { background: var(--s2); border: 1px solid var(--border); border-radius: 8px; padding: 8px 16px 8px 36px; color: var(--text); font-size: 14px; outline: none; width: 240px; transition: border-color 0.2s; }
        .hub-search-input:focus { border-color: var(--green); }
        .signup-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 22px;
          border: none;
          border-radius: 9999px;
          background: linear-gradient(135deg, #a855f7 0%, #7c3aed 45%, #4f46e5 100%);
          color: #fff;
          font-family: 'Geist', var(--font-display), sans-serif;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.01em;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 0 0 1px rgba(168,85,247,0.35), 0 4px 20px rgba(124,58,237,0.45);
          transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease;
          overflow: hidden;
        }
        .signup-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.18) 50%, transparent 70%);
          background-size: 200% 100%;
          background-position: -100% 0;
          transition: background-position 0.55s ease;
          border-radius: inherit;
          pointer-events: none;
        }
        .signup-btn:hover::before { background-position: 150% 0; }
        .signup-btn:hover {
          transform: translateY(-2px) scale(1.03);
          box-shadow: 0 0 0 1px rgba(168,85,247,0.5), 0 8px 28px rgba(124,58,237,0.55);
          filter: brightness(1.08);
        }
        .signup-btn:active { transform: scale(0.96); filter: brightness(0.95); }
        .signup-btn .signup-label { display: inline; }
        @media (max-width: 400px) {
          .signup-btn { padding: 9px 13px; }
          .signup-btn .signup-label { display: none; }
        }
        .hub-icon-action { background: none; border: none; color: var(--sub); cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 8px; border-radius: 8px; transition: all 0.2s; }
        .hub-icon-action:hover { color: var(--text); background: var(--border-bright); }
        .search-suggestion-item:hover { background: var(--border-bright) !important; }
        main { transition: transform 0.44s cubic-bezier(0.32, 0.72, 0, 1), border-radius 0.44s cubic-bezier(0.32, 0.72, 0, 1); will-change: transform; }
        html.fg-sidebar-open { background: var(--surface); }
        html.fg-sidebar-open main { transform: translateX(min(300px, 84vw)) scale(0.985); border-radius: 48px 0 0 48px; overflow: hidden; }
        /* Bottom nav pan header/content barobarach slide — nahitar to ekta mage rahato */
        .mobile-bottom-nav { transition: transform 0.44s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.3s ease; will-change: transform; }
        html.fg-sidebar-open .mobile-bottom-nav { transform: translateX(min(300px, 84vw)) scale(0.985) !important; pointer-events: none !important; }
        @media (prefers-reduced-motion: reduce) {
          main, .glass-nav-explore, .mobile-bottom-nav { transition: none !important; }
        }
        @media(max-width: 768px) {
          .cpa-main-nav { gap: 6px !important; margin-left: 4px !important; }
          .cpa-main-nav a { padding: 4px 8px !important; background: rgba(255, 255, 255, 0.08) !important; border-radius: 9999px !important; font-size: 11px !important; }
          .nav-hide-mobile { display: none !important; }
          .nav-show-mobile { display: flex !important; }
          /* Mobile header — app sarkha: clean white bar, floating pill nahi */
          :root { --fg-header-h: 58px; }
          .glass-nav-explore { padding: 0 8px 0 14px !important; margin: 0 !important; border-radius: 0 !important; height: 58px !important; background: var(--surface, #ffffff) !important; background-color: var(--surface, #ffffff) !important; opacity: 1 !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; border-bottom: 1px solid var(--border) !important; box-shadow: none !important; }
          .fg-header-logo { transform: scale(0.8); transform-origin: left center; margin-right: -36px; }
          .fg-header-actions { gap: 0 !important; }
          .fg-header-actions .hub-icon-action { width: 44px; height: 44px; padding: 0; color: var(--text); border-radius: 50%; }
          .fg-header-actions .material-symbols-rounded { font-size: 25px !important; }
          .fg-header-bell { order: 1; }
          .fg-header-search { order: 2; }
          .fg-header-menu { order: 3; }
          .fg-notif-badge { top: 1px !important; right: 0 !important; min-width: 18px !important; height: 16px !important; border-radius: 999px !important; font-size: 9.5px !important; padding: 0 4px !important; }
          .nav-hide-mobile-on-explore { display: none !important; }
        }
        @media (min-width: 769px) {
          .fg-bell-notes { display: none !important; }
          /* Desktop header — mobile header pattern adapt (founder 2026-12-27):
             clean flat bar, floating pill nahi, FocusGram header, circular actions */
          :root { --fg-header-h: 94px; }
          .glass-nav-explore { padding: 0 16px 0 20px !important; margin: 0 !important; border-radius: 0 !important; height: var(--fg-header-h, 94px) !important; background: var(--surface, #ffffff) !important; background-color: var(--surface, #ffffff) !important; opacity: 1 !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; border-bottom: 1px solid var(--border) !important; box-shadow: none !important; }
          .fg-header-actions { gap: 4px !important; }
          .fg-header-actions .hub-icon-action { width: 44px; height: 44px; padding: 0; color: var(--text); border-radius: 50%; }
          .fg-header-actions .material-symbols-rounded { font-size: 25px !important; }
          .fg-notif-badge { top: 1px !important; right: 0 !important; min-width: 18px !important; height: 16px !important; border-radius: 999px !important; font-size: 9.5px !important; padding: 0 4px !important; }
          .fg-header-avatar { border-radius: 50% !important; }
        }
      `}</style>

      <nav aria-label="Primary" className="glass-nav-explore" style={{ position: 'fixed', top: 0, margin: 0, left: 0, right: 0, borderRadius: 0, height: 'var(--fg-header-h, 64px)', background: 'var(--surface, #ffffff)', backgroundColor: 'var(--surface, #ffffff)', opacity: 1, zIndex: 110, transform: mobileNavOpen ? 'translateX(min(300px, 84vw)) scale(0.985)' : 'none', transition: 'transform 0.44s cubic-bezier(0.32, 0.72, 0, 1)', willChange: 'transform', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flexShrink: 1 }}>
          {/* Brand Logo — always goes home */}
          <Link
            to={isNetworkPage ? '/network' : isNotesPage ? '/notes' : (user ? '/feed' : '/')}
            aria-label={isNetworkPage ? 'Network' : 'FocusGram home'}
            className="fg-header-logo"
            /* flexShrink 0: logo kadhich compress/overlap hou naye (50% zoom var tutat hota) */
            style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flexShrink: 0, textDecoration: 'none', minHeight: 44 }}
          >
            {isNetworkPage ? (
              <span data-network-header-brand style={{ display: 'flex', alignItems: 'center', gap: 9, color: '#7C3AED' }}>
                <svg xmlns="http://www.w3.org/2000/svg" height="34" viewBox="0 0 24 24" width="34" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2}>
                  <circle cx="5" cy="6" r="2.4" fill="currentColor"/><circle cx="19" cy="6" r="2.4" fill="currentColor"/><circle cx="12" cy="18" r="2.4" fill="currentColor"/>
                  <path d="M7.2 7.2 10.4 16M16.8 7.2 13.6 16M7.4 6h9.2"/>
                </svg>
                <span style={{ fontSize: 27, lineHeight: 1, fontWeight: 850, letterSpacing: '-0.8px', background: 'linear-gradient(90deg,#7C3AED,#2563EB,#06B6D4)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Network</span>
              </span>
            ) : isNotesPage ? (
              <NotesArenaBrand size={52} wordmarkHeight={44} showIcon={false} showSubtitle={false} />
            ) : (
              <>
                <span style={{ display: 'flex', alignItems: 'center' }}>
                  <FocusGramBrand size={34} iconSize={40} wordmarkHeight={26} showSubtitle={false} />
                </span>
              </>
            )}
          </Link>

          {isNotesPage ? (
            <nav className="nav-hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 20, marginLeft: 12 }}>
              <Link
                to="/notes"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname === '/notes' ? 'var(--green)' : 'var(--sub)',
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: 20 }}>home</span>
                <span>Home</span>
              </Link>

              <Link
                to="/notes/colleges"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname.startsWith('/notes/colleges') ? 'var(--green)' : 'var(--sub)',
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: 20 }}>school</span>
                <span>Colleges</span>
              </Link>

              <Link
                to="/notes/university"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname.startsWith('/notes/university') ? 'var(--green)' : 'var(--sub)',
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: 20 }}>account_balance</span>
                <span>Universities</span>
              </Link>

              <Link
                to="/notes/departments"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname.startsWith('/notes/departments') ? 'var(--green)' : 'var(--sub)',
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: 20 }}>domain</span>
                <span>Departments</span>
              </Link>

              <Link
                to="/notes/upload"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname.startsWith('/notes/upload') ? 'var(--green)' : 'var(--sub)',
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: 20 }}>upload</span>
                <span>Upload Notes</span>
              </Link>
            </nav>
          ) : (
            <nav className="nav-hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 20, marginLeft: 16 }}>
              <Link
                to={user ? '/feed' : '/'}
                aria-current={(location.pathname === (user ? '/feed' : '/')) ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname === (user ? '/feed' : '/') ? '#a855f7' : 'var(--sub)',
                  background: location.pathname === (user ? '/feed' : '/') ? 'color-mix(in srgb, #7C3AED 10%, transparent)' : 'transparent',
                  fontWeight: 600,
                  fontSize: 13.5,
                  minHeight: 44,
                  padding: '8px 12px',
                  borderRadius: 999,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <Home size={15} />
                <span>Home</span>
              </Link>

              <Link
                to="/career"
                aria-current={(location.pathname.startsWith('/career')) ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname.startsWith('/career') ? '#a855f7' : 'var(--sub)',
                  background: location.pathname.startsWith('/career') ? 'color-mix(in srgb, #7C3AED 10%, transparent)' : 'transparent',
                  fontWeight: 600,
                  fontSize: 13.5,
                  minHeight: 44,
                  padding: '8px 12px',
                  borderRadius: 999,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <Compass size={15} />
                <span>Career</span>
              </Link>

              <Link
                to="/creator/dashboard"
                aria-current={location.pathname.startsWith('/creator') ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname.startsWith('/creator') ? '#a855f7' : 'var(--sub)',
                  background: location.pathname.startsWith('/creator') ? 'color-mix(in srgb, #7C3AED 10%, transparent)' : 'transparent',
                  fontWeight: 600,
                  fontSize: 13.5,
                  minHeight: 44,
                  padding: '8px 12px',
                  borderRadius: 999,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <Sparkles size={15} />
                <span>Studio</span>
              </Link>
            </nav>
          )}
        </div>

        <div className="fg-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>

          {/* Header search: icon only (founder 2027-01-01) — no input in
              the header; clicking opens the Search page, whose sticky
              search bar is the single search input. Network keeps its own
              chat search, so no duplicate icon there. */}
          {(
            <Link
              to="/search?focus=1"
              className="fg-header-search"
              aria-label="Open search"
              aria-current={isSearchPage ? 'page' : undefined}
              title="Search"
              style={{ position: 'relative', display: 'flex', textDecoration: 'none' }}
            >
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                className="hub-icon-action"
                style={{
                  width: 44, height: 44, padding: 0, borderRadius: '50%',
                  color: isSearchPage ? '#7C3AED' : 'var(--text)',
                  background: isSearchPage ? 'rgba(124,58,237,0.12)' : 'transparent',
                }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: 24, fontVariationSettings: isSearchPage ? "'FILL' 1, 'wght' 500" : "'FILL' 0, 'wght' 400" }}>search</span>
              </button>
            </Link>
          )}

          {!mounted ? (
            <div style={{ minWidth: 80, height: 36 }} />
          ) : user ? (
            <>
              {/* Notifications - Hidden on Notes Arena navbar */}
              {(<>
                <Link ref={notifAnchorRef} to="/notifications" aria-label="Notifications" aria-expanded={notifOpen} onClick={(e)=>{if(window.innerWidth>=900 && !e.metaKey && !e.ctrlKey){e.preventDefault();setNotifOpen(v=>!v)}}} className={`fg-header-bell${isNotesPage ? ' fg-bell-notes' : ''}`} style={{ position: 'relative' }}>
                  <button className="hub-icon-action" style={{ position: 'relative' }}>
                    <span className="material-symbols-rounded" style={{ fontSize: 22, fontVariationSettings: "'FILL' 0, 'wght' 400" }}>notifications</span>
                    {unreadNotifications > 0 && (
                      <span className="badge-pop fg-notif-badge" style={{
                        position: 'absolute', top: -3, right: -3, minWidth: 15, height: 15,
                        background: '#e04242', borderRadius: '50%', color: '#fff',
                        fontSize: 8, fontWeight: 700, display: 'flex',
                        alignItems: 'center', justifyContent: 'center', border: '1.5px solid var(--bg)',
                        padding: '0 3px', boxSizing: 'border-box'
                      }}>
                        {unreadNotifications > 99 ? '99+' : unreadNotifications}
                      </span>
                    )}
                  </button>
                </Link><NotificationsPanel open={notifOpen} onClose={()=>setNotifOpen(false)} anchorRef={notifAnchorRef}/></>)}

              {/* Avatar dropdown — hidden on mobile only on the Explore page, where the
                  search icon already takes up the space; visible on mobile everywhere else. */}
              <div ref={dropRef} className="nav-hide-mobile" style={{ position: 'relative' }}>
                <button onClick={() => setDropOpen(v => !v)} aria-expanded={dropOpen} aria-haspopup="true" style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'transparent',
                  border: '1px solid ' + (dropOpen ? 'rgba(208,188,255,0.4)' : 'transparent'),
                  borderRadius: 'var(--r-md)',
                  padding: '4px',
                  cursor: 'pointer', transition: 'all 0.2s',
                }}>
                  <img
                    className="fg-header-avatar"
                    src={user.avatar_url || '/default-profile.svg'}
                    alt={user.name}
                    style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover', border: '1px solid rgba(208,188,255,0.2)' }}
                  />
                </button>

                <UserMenuDropdown isOpen={dropOpen} onClose={() => setDropOpen(false)} />
              </div>
            </>
          ) : (
            <Link to={`/register?next=${encodeURIComponent(location.pathname)}`}>
              <button className="signup-btn">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <line x1="19" y1="8" x2="19" y2="14"/>
                  <line x1="22" y1="11" x2="16" y2="11"/>
                </svg>
                <span className="signup-label">Sign Up</span>
              </button>
            </Link>
          )}

          {/* Hamburger — top-right corner (app sarkha), opens left slide-in sidebar */}
          <button
            type="button"
            className="nav-show-mobile fg-header-menu"
            aria-label="Open navigation menu"
            aria-expanded={mobileNavOpen}
            aria-controls="fg-mobile-drawer"
            onClick={() => setMobileNavOpen(true)}
            style={{ display: 'none', alignItems: 'center', justifyContent: 'center', width: 44, height: 44, flexShrink: 0, borderRadius: 12, border: 'none', background: 'transparent', color: 'var(--text)', cursor: 'pointer', padding: 0 }}
          >
            <Menu size={26} strokeWidth={2.4} />
          </button>
        </div>
      </nav>

      {/* Mobile sidebar — slides in from the left via the header menu button. */}
      {isMobileViewport && (
        <>
          <div
            onClick={() => setMobileNavOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(11,8,48,0.16)',
              zIndex: 199,
              opacity: mobileNavOpen ? 1 : 0,
              pointerEvents: mobileNavOpen ? 'auto' : 'none',
              transition: 'opacity 0.38s ease',
            }}
          />
          <aside
            id="fg-mobile-drawer"
            role="navigation"
            aria-label="Main app navigation"
            aria-hidden={!mobileNavOpen}
            inert={!mobileNavOpen ? true : undefined}
            style={{
              position: 'fixed',
              top: 0,
              bottom: 0,
              left: 0,
              width: 'min(300px, 84vw)',
              boxSizing: 'border-box',
              overflowY: 'auto',
              overflowX: 'hidden',
              borderRadius: '0 48px 48px 0',
              paddingTop: 'max(16px, env(safe-area-inset-top))',
              paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
              background: 'var(--surface)',
              willChange: 'transform',
              zIndex: 200,
              transform: mobileNavOpen ? 'translateX(0)' : 'translateX(-100%)',
              visibility: mobileNavOpen ? 'visible' : 'hidden',
              overscrollBehavior: 'contain',
              transition: mobileNavOpen ? 'transform 0.44s cubic-bezier(0.32, 0.72, 0, 1)' : 'transform 0.44s cubic-bezier(0.32, 0.72, 0, 1), visibility 0s 0.44s',
              display: 'flex',
              flexDirection: 'column',
              paddingLeft: 12,
              paddingRight: 12,
              boxShadow: mobileNavOpen ? '18px 0 44px rgba(11,8,48,0.18)' : 'none',
            }}
          >
            {/* App sidebar: logo var, mag profile row */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '4px 8px 10px', gap: 8 }}>
              <FocusGramBrand size={36} showSubtitle={false} />
              <button
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                style={{ background: 'none', border: 'none', color: 'var(--sub)', cursor: 'pointer', padding: 6, display: 'flex', flexShrink: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }}
              >
                <X size={20} />
              </button>
            </div>

            {user ? (
              <div style={{ padding: '6px 8px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                  <span style={{ width: 48, height: 48, borderRadius: '50%', padding: 3, flexShrink: 0, background: 'linear-gradient(135deg,#22C3EE,#3B5BFF,#8B3DFF,#FF3DA6)', display: 'flex', boxSizing: 'border-box' }}>
                    <img
                      src={user.avatar_url || '/default-profile.svg'}
                      alt=""
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', background: 'var(--surface)' }}
                    />
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 17, fontWeight: 800, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name || user.username || 'FocusGram'}</span>
                    {user.username && (
                      <span style={{ display: 'block', fontSize: 14, color: 'var(--sub)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>@{user.username}</span>
                    )}
                  </span>
                </div>
                <Link
                  to={user.username ? `/u/${user.username}` : '/settings'}
                  onClick={() => setMobileNavOpen(false)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 14, maxWidth: '100%', boxSizing: 'border-box', padding: '8px 14px', borderRadius: 999, border: '1.5px solid rgba(124,58,237,0.45)', color: '#7C3AED', fontSize: 13.5, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap', overflow: 'hidden' }}
                >
                  <CircleUserRound size={17} style={{ flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>Manage your profile</span>
                  <ArrowRight size={16} style={{ flexShrink: 0 }} />
                </Link>
              </div>
            ) : (
              <div style={{ padding: '6px 8px 18px', display: 'flex', gap: 10 }}>
                <Link to="/login" onClick={() => setMobileNavOpen(false)} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 14px', borderRadius: 12, fontSize: 14, fontWeight: 700, color: 'var(--text)', border: '1px solid var(--border)', textDecoration: 'none' }}>Log in</Link>
                <Link to="/register" onClick={() => setMobileNavOpen(false)} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 14px', borderRadius: 12, fontSize: 14, fontWeight: 700, color: '#fff', background: '#7C3AED', textDecoration: 'none' }}>Sign up</Link>
              </div>
            )}

            {sidebarSections.map((section, sectionIdx) => (
              <div key={section.id} style={{ marginBottom: 16, opacity: mobileNavOpen ? 1 : 0, transform: mobileNavOpen ? 'translateX(0)' : 'translateX(-14px)', transition: `opacity 0.34s ease ${90 + sectionIdx * 55}ms, transform 0.4s cubic-bezier(0.32,0.72,0,1) ${90 + sectionIdx * 55}ms` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px 10px', color: '#7C3AED', fontSize: 13, fontWeight: 800, letterSpacing: '0.08em' }}>
                  <Sparkles size={14} />
                  {section.title}
                </div>
                <div style={{ border: '1px solid var(--border)', borderRadius: 24, overflow: 'hidden', background: 'var(--surface)' }}>
                  {section.items.map(({ id, path, popup, icon: Icon, official, label, subtitle, badge }, idx) => {
                    const active = id === 'notes' ? isExploreMaterialLocation(location.pathname, location.search) : id === 'explore' ? (location.pathname === '/explore' && !isExploreMaterialLocation(location.pathname, location.search)) : !!path && (location.pathname === path || (path !== '/' && location.pathname.startsWith(path)));
                    const rowStyle = {
                      display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px',
                      textDecoration: 'none', position: 'relative',
                      background: active ? 'rgba(124,58,237,0.08)' : 'transparent',
                      borderTop: idx === 0 ? 'none' : '1px solid var(--border)',
                    };
                    const inner = (
                      <>
                        {active && <span style={{ position: 'absolute', left: 0, top: 14, bottom: 14, width: 4, borderRadius: 4, background: '#7C3AED' }} />}
                        <span style={{ width: 44, height: 44, borderRadius: 14, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: active ? '#7C3AED' : 'rgba(124,58,237,0.12)', color: active ? '#fff' : '#7C3AED' }}>
                          {official ? <OfficialTypeIcon type={official} size={30} /> : <Icon size={21} />}
                        </span>
                        <span style={{ minWidth: 0, flex: 1 }}>
                          <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
                          <span style={{ display: 'block', fontSize: 12.5, color: 'var(--sub)', marginTop: 1 }}>{subtitle}</span>
                        </span>
                        {!!badge && badge > 0 && (
                          <span style={{ minWidth: 20, height: 20, padding: '0 6px', borderRadius: 10, background: '#e04242', color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {badge > 99 ? '99+' : badge}
                          </span>
                        )}
                        <ChevronRight size={20} style={{ color: 'var(--sub)', flexShrink: 0 }} />
                      </>
                    );
                    return path ? (
                      <Link key={id} to={path} onClick={() => setMobileNavOpen(false)} style={rowStyle}>{inner}</Link>
                    ) : (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setInstallPopup(popup)}
                        aria-haspopup="dialog"
                        style={{ ...rowStyle, width: '100%', background: 'transparent', border: 'none', borderTop: idx === 0 ? 'none' : '1px solid var(--border)', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', boxSizing: 'border-box' }}
                      >
                        {inner}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Bottom bar: settings gear, Search pill, create button */}
            <div style={{ marginTop: 'auto', paddingTop: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Link
                  to="/settings"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Settings"
                  style={{ width: 56, height: 56, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(124,58,237,0.10)', color: '#7C3AED', textDecoration: 'none' }}
                >
                  <Settings size={26} />
                </Link>
                <Link
                  to="/search"
                  onClick={() => setMobileNavOpen(false)}
                  style={{ flex: 1, height: 48, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'rgba(124,58,237,0.10)', color: 'var(--text)', fontSize: 16, fontWeight: 700, textDecoration: 'none' }}
                >
                  <Search size={22} style={{ color: '#7C3AED' }} />
                  Search
                </Link>
                <Link
                  to="/posts/new"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Create post"
                  style={{ width: 48, height: 48, borderRadius: 16, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(124,58,237,0.10)', color: '#7C3AED', textDecoration: 'none' }}
                >
                  <PenSquare size={26} />
                </Link>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={() => { setMobileNavOpen(false); logout(); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, padding: '8px 10px', fontSize: 14, fontWeight: 600, color: '#e04242', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  <LogOut size={18} />
                  Log out
                </button>
              )}
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 14px', marginTop: 14, padding: '0 6px', fontSize: 13, color: 'var(--sub)' }}>
                <Link to="/privacy" onClick={() => setMobileNavOpen(false)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--sub)', textDecoration: 'none' }}>
                  <Shield size={15} /> Privacy policy
                </Link>
                <span aria-hidden="true">|</span>
                <Link to="/terms" onClick={() => setMobileNavOpen(false)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--sub)', textDecoration: 'none' }}>
                  <FileText size={15} /> Terms of Service
                </Link>
              </div>
            </div>
          </aside>
        </>
      )}

      {/* Install popup: Downloads / FOCUS Wallet app-only features.
          Design founder screenshot nusar: orbit circles var feature chips,
          madhe FocusGram logo, var ANDROID APP pill. */}
      {installPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install FocusGram Application"
          onClick={() => setInstallPopup(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(11,8,48,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom))', boxSizing: 'border-box' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 'min(430px, 100%)', maxHeight: 'calc(100dvh - 24px)', overflowY: 'auto', boxSizing: 'border-box', background: 'linear-gradient(180deg,#F7FAFF 0%,#FFFFFF 55%)', borderRadius: 'clamp(22px, 6vw, 28px)', padding: 'clamp(14px, 4vw, 20px) clamp(14px, 4.5vw, 20px) clamp(16px, 4vw, 22px)', boxShadow: '0 24px 60px rgba(0,0,0,0.35)', color: '#0F172A' }}
          >
            {/* Top row: ONE CONNECTED SPACE + ANDROID APP pill */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontSize: 'clamp(10px, 2.8vw, 12px)', fontWeight: 700, letterSpacing: '0.22em', lineHeight: 1.7, color: '#7C8DB0', textTransform: 'uppercase' }}>
                One connected<br />space
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '7px clamp(10px, 3vw, 14px)', borderRadius: 999, background: '#E7FBF1', border: '1px solid #A7EBC8', color: '#047857', fontSize: 'clamp(10px, 2.8vw, 12px)', fontWeight: 800, letterSpacing: '0.08em', lineHeight: 1.35, whiteSpace: 'nowrap' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', flexShrink: 0 }} />
                ANDROID APP
              </span>
            </div>

            {/* Orbit: circles + feature chips + center logo */}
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

            {/* Bottom chips row */}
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
                {installPopup === 'wallet'
                  ? 'Download the app and start earning through eligible creator opportunities with your FOCUS Wallet.'
                  : 'Download your files for offline reading in the FocusGram app.'}
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 'clamp(14px, 2.5dvh, 18px)' }}>
                <Link
                  to="/download"
                  onClick={() => { setInstallPopup(null); setMobileNavOpen(false); }}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 'clamp(12px, 3.5vw, 14px) 16px', borderRadius: 999, background: '#7C3AED', color: '#fff', fontSize: 'clamp(14px, 4vw, 15px)', whiteSpace: 'nowrap', fontWeight: 700, textDecoration: 'none', boxSizing: 'border-box' }}
                >
                  <Download size={18} />
                  Install the app
                </Link>
                <button
                  type="button"
                  onClick={() => setInstallPopup(null)}
                  style={{ padding: 'clamp(12px, 3.5vw, 14px) clamp(16px, 5vw, 22px)', borderRadius: 999, background: 'transparent', border: '1px solid #CBD5E1', color: '#0F172A', fontSize: 'clamp(14px, 4vw, 15px)', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
                >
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
