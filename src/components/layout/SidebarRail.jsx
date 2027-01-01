'use client';

import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { OfficialTypeIcon } from '../icons/OfficialIcons';
import { MATERIAL_EXPLORE_PATH, isExploreMaterialLocation } from '../../lib/exploreTab';

const ICONS = {
  home: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive 
        ? "M4 21V10.08l8-4.8 8 4.8V21h-6v-6h-4v6H4z" 
        : "m11.485 2.143-8 4.8-2 1.2a1 1 0 001.03 1.714L3 9.567V20a2 2 0 002 2h5v-8h4v8h5a2 2 0 002-2V9.567l.485.29a1 1 0 001.03-1.714l-2-1.2-8-4.8a1 1 0 00-1.03 0Z"
      }></path>
    </svg>
  ),
  pageview: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive
        ? "M14.12 10.12L12 18l-2.12-7.88L2 8l7.88-2.12L12 2l2.12 7.88L22 12z M12 10.9c-.61 0-1.1.49-1.1 1.1s.49 1.1 1.1 1.1 1.1-.49 1.1-1.1-.49-1.1-1.1-1.1z"
        : "M12 2c5.52 0 10 4.48 10 10s-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2zm0 1c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9zm1.75 4.67l-5.08 2.16-2.16 5.08 5.08-2.16 2.16-5.08zM12 11c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"
      }></path>
    </svg>
  ),
  network: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents:'none',display:'inherit',width:'100%',height:'100%' }} fill="none" stroke="currentColor" strokeWidth={isActive?2.2:1.8}>
      <circle cx="5" cy="6" r="2.4" fill={isActive?'currentColor':'none'}/><circle cx="19" cy="6" r="2.4" fill={isActive?'currentColor':'none'}/><circle cx="12" cy="18" r="2.4" fill={isActive?'currentColor':'none'}/>
      <path d="M7.2 7.2 10.4 16M16.8 7.2 13.6 16M7.4 6h9.2"/>
    </svg>
  ),
  chat_bubble: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive
        ? "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 9H6V9h12v2zm-5 3H6v-2h7v2zm5-6H6V6h12v2z"
        : "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"
      }></path>
    </svg>
  ),
  bookmark: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive
        ? "M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"
        : "M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2zm0 15l-5-2.18L7 18V5h10v13z"
      }></path>
    </svg>
  ),
  notifications: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive
        ? "M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
        : "M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z"
      }></path>
    </svg>
  ),
  notes: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive
        ? "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 14H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z"
        : "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 7h10v2H7zm0 4h10v2H7zm0 4h10v2H7z"
      }></path>
    </svg>
  ),
  create: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive
        ? "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"
        : "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm1-13h-2v4H7v2h4v4h2v-4h4v-2h-4V7z"
      }></path>
    </svg>
  ),
  compass: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive
        ? "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.7 6.3-2 4.7-4.7 2 2-4.7zM12 13a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"
        : "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm3.7-11.7-2 4.7-4.7 2 2-4.7zM12 13a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"
      }></path>
    </svg>
  ),
  settings: () => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.64l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.64l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.64l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.64l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"></path>
    </svg>
  ),
  help: () => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"></path>
    </svg>
  ),
  search: () => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"></path>
    </svg>
  ),
  sparkles: (isActive) => (
    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%' }}>
      <path d={isActive
        ? "M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8zM19 15l.9 3.1L23 19l-3.1.9L19 23l-.9-3.1L15 19l3.1-.9z"
        : "M12 4l1.3 4.7L18 10l-4.7 1.3L12 16l-1.3-4.7L6 10l4.7-1.3zM19 16l.6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6z"
      }></path>
    </svg>
  )
};

export default function SidebarRail({ forceCollapsed = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { unreadNotifications, unreadMessages } = useNotifications();
  const { user } = useAuth();
  // Responsive to available space: enough room -> expanded with names,
  // not enough -> collapsed icons-only rail. Hovering the collapsed rail
  // expands it as an overlay (content does not shift); leaving collapses
  // it again. The toggle pins the user's manual choice, which then wins
  // over the automatic width rule until they toggle again.
  const EXPAND_MIN_WIDTH = 1400;
  const [pinned, setPinned] = useState(() => {
    try {
      const saved = localStorage.getItem('fg-sidebar-pinned');
      if (saved === 'expanded' || saved === 'collapsed') return saved;
    } catch { /* ignore */ }
    return null; // null = automatic, follows screen width
  });
  const [autoCollapsed, setAutoCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < EXPAND_MIN_WIDTH
  );
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const onResize = () => setAutoCollapsed(window.innerWidth < EXPAND_MIN_WIDTH);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Chat-open auto-collapse can be manually expanded via the toggle;
  // override resets when chat closes/opens again.
  const [forceOverride, setForceOverride] = useState(false);
  useEffect(() => { setForceOverride(false); }, [forceCollapsed]);
  const collapsed = (forceCollapsed && !forceOverride) || (!forceCollapsed && (pinned ? pinned === 'collapsed' : autoCollapsed));
  // Hover/focus expansion is overlay-only: the layout offset below stays
  // at the collapsed width, so page content never jumps.
  const hoverExpanded = collapsed && hovering;

  useEffect(() => {
    // Offset always matches the sidebar's visual width, including
    // hover-expansion, so the rail never overlaps page content.
    document.documentElement.style.setProperty('--fg-sidebar-offset', collapsed ? '92px' : '248px'); // hover is overlay-only, content never shifts
    try {
      if (pinned) localStorage.setItem('fg-sidebar-pinned', pinned);
      else localStorage.removeItem('fg-sidebar-pinned');
    } catch { /* ignore */ }
  }, [collapsed, pinned, hovering]);

  const togglePinned = () => {
    setHovering(false);
    if (forceCollapsed) { setForceOverride(collapsed); return; }
    setPinned(collapsed ? 'expanded' : 'collapsed');
  };

  // Grouped like a guide sidebar: primary destinations first, then the
  // personal "You" group, then utility links pinned at the bottom.
  // Only real FocusGram routes; no placeholder entries.
  // Grouped like the latest mobile sidebar (MAIN / EXPLORE / PREFERENCES),
  // adjusted for desktop: primary destinations stay in MAIN, Career and
  // Studio join EXPLORE, Settings/Help sit under PREFERENCES in the footer.
  // Downloads / FOCUS Wallet stay app-only (install popup in the mobile
  // drawer) so the desktop rail never shows a dead destination.
  const navSections = [
    { id: 'main', heading: 'MAIN', items: [
      { id: 'home', path: '/feed', icon: 'home', label: 'Home', short: 'Home' },
      { id: 'explore', path: '/explore', icon: 'pageview', label: 'Explore', short: 'Explore' },
      { id: 'create', path: '/posts/new', icon: 'create', label: 'Create', short: 'Create' },
      { id: 'notes', path: MATERIAL_EXPLORE_PATH, icon: 'notes', official: 'material', label: 'Material', short: 'Material' },
      { id: 'saved', path: '/saved', icon: 'bookmark', label: 'Saved', short: 'Saved' },
      { id: 'network', path: '/network', icon: 'network', label: 'Network', short: 'Network' },
      { id: 'notifications', path: '/notifications', icon: 'notifications', label: 'Notifications', short: 'Alerts' },
    ]},
    { id: 'explore', heading: 'EXPLORE', items: [
      { id: 'career', path: '/career', icon: 'compass', label: 'Career', short: 'Career' },
      { id: 'studio', path: '/creator/dashboard', icon: 'sparkles', label: 'Studio', short: 'Studio' },
    ]},
  ];
  const footerItems = [
    { id: 'settings', path: '/settings', label: 'Settings', icon: 'settings' },
    { id: 'support', path: '/support', label: 'Help', icon: 'help' },
    { id: 'search', path: '/search', label: 'Search', icon: 'search' },
  ];

  return (
    <>
      <style>{`
        .hub-sidebar {
          background: rgba(18, 20, 30, 0.94);
          backdrop-filter: blur(30px);
          -webkit-backdrop-filter: blur(30px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 28px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25), 
                      inset 0 1px 0 rgba(255, 255, 255, 0.12);
          transition: width 0.28s cubic-bezier(0.4, 0, 0.2, 1),
                      box-shadow 0.3s ease,
                      background-color 0.2s ease,
                      padding 0.28s cubic-bezier(0.4, 0, 0.2, 1);
          overflow: hidden;
          width: 224px; /* expanded: mobile-sidebar width, desktop-adjusted */
          padding: 10px 8px;
          align-items: flex-start;
        }
        .hub-sidebar:hover {
          box-shadow: 0 24px 48px rgba(0, 0, 0, 0.35);
          border-color: rgba(255, 255, 255, 0.18);
        }
        body.light-mode .hub-sidebar {
          background: rgba(255, 255, 255, 0.97);
          border: 1px solid rgba(255, 255, 255, 0.5);
          box-shadow: 0 20px 40px rgba(15, 23, 42, 0.08), 
                      inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }
        body.light-mode .hub-sidebar:hover {
          box-shadow: 0 24px 48px rgba(15, 23, 42, 0.12);
        }

        ytd-guide-section-renderer {
          display: block;
          width: 100%;
        }
        
        .hub-sidebar-items {
          display: flex;
          flex-direction: column;
          gap: 2px;
          width: 100%;
        }
        
        ytd-guide-entry-renderer {
          display: block;
          width: 100%;
          box-sizing: border-box;
          padding: 0 4px;
        }
        
        a.yt-simple-endpoint {
          text-decoration: none;
          color: inherit;
          display: block;
          width: 100%;
        }
        
        tp-yt-paper-item {
          display: flex;
          align-items: center;
          width: 100%;
          box-sizing: border-box;
          cursor: pointer;
          transition: background-color 0.15s ease, color 0.15s ease;
          position: relative;
          color: var(--text);
          opacity: 1;
          border: none;
          background: none;
          
          /* Expanded state defaults */
          height: 46px;
          padding: 0 8px 0 6px;
          border-radius: 14px;
          flex-direction: row;
          gap: 10px;
        }
        
        tp-yt-paper-item:hover {
          background-color: rgba(255, 255, 255, 0.08);
          color: var(--text);
          opacity: 1;
        }
        
        body.light-mode tp-yt-paper-item:hover {
          background-color: rgba(0, 0, 0, 0.05);
        }
        
        ytd-guide-entry-renderer[active] tp-yt-paper-item {
          background-color: rgba(255, 255, 255, 0.12);
          color: var(--color-brand-teal);
          opacity: 1;
        }
        
        body.light-mode ytd-guide-entry-renderer[active] tp-yt-paper-item {
          background-color: var(--fg-active-bg, #F1EBFF);
        }
        
        yt-icon {
          /* Lavender icon tile, same treatment as the mobile sidebar */
          width: 36px;
          height: 36px;
          padding: 9px;
          box-sizing: border-box;
          border-radius: var(--fg-radius-tile, 12px);
          background: var(--fg-tile-bg, rgba(139,61,255,0.14));
          color: var(--fg-accent, #7C3AED);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          fill: currentColor;
          color: inherit;
          flex-shrink: 0;
        }
        
        yt-formatted-string.title { flex: 1; min-width: 0;
          font-family: 'Manrope', system-ui, sans-serif;
          font-size: 14.5px;
          font-weight: 600;
          letter-spacing: 0.01em;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          color: inherit;
          transition: opacity 0.2s ease;
        }
        
        ytd-guide-entry-renderer[active] yt-formatted-string.title {
          font-weight: 700;
        }

        .active-indicator {
          position: absolute;
          left: 4px;
          top: 25%;
          width: 4px;
          height: 50%;
          border-radius: 99px;
          background: var(--fg-brand-gradient, linear-gradient(90deg,#FF3DA6,#8B3DFF,#22C3EE));
          transition: opacity 0.2s ease;
        }
        ytd-guide-entry-renderer:not([active]) .active-indicator {
          opacity: 0;
        }

        /* ── Collapsed: icons only (auto on narrow screens, or pinned) ── */
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) {
          width: 68px;
          padding: 10px 4px;
          align-items: center;
        }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) ytd-guide-entry-renderer { padding: 0 2px; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) tp-yt-paper-item {
          flex-direction: column;
          justify-content: center;
          align-items: center;
          height: 56px;
          padding: 5px 2px 4px;
          gap: 2px;
          border-radius: 16px;
        }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) yt-formatted-string.title { display: none; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .active-indicator {
          left: 50%; top: auto; bottom: 4px; width: 16px; height: 3px;
          transform: translateX(-50%);
        }

        /* ── Hover/focus on collapsed rail: expand as overlay ──
           Position is fixed and the content offset stays collapsed-width,
           so nothing in the page shifts. More opaque background keeps
           names readable over the content underneath. */
        .hub-sidebar--hover-expanded {
          width: 224px;
          padding: 10px 8px;
          align-items: flex-start;
          z-index: 120;
          background: rgba(20, 20, 28, 0.92);
          box-shadow: 0 28px 56px rgba(0, 0, 0, 0.45);
        }
        body.light-mode .hub-sidebar--hover-expanded {
          background: rgba(255, 255, 255, 0.96);
          box-shadow: 0 28px 56px rgba(15, 23, 42, 0.22);
        }
        .hub-sidebar-toggle {
          margin-left: auto;
          align-self: center;
          width: 36px; height: 36px;
          border-radius: 50%;
          border: 1px solid rgba(127,127,127,0.25);
          background: transparent;
          color: var(--text);
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          font-size: 16px; line-height: 1;
          flex-shrink: 0;
        }
        .hub-sidebar-toggle:hover { background: rgba(127,127,127,0.12); }
        /* Width behaviour is state-driven (auto < 1400px collapsed,
           >= 1400px expanded with names; toggle pins a manual choice;
           hover expands the collapsed rail as overlay). No forced
           mini-sidebar media query: it fought the pinned/hover states. */

        /* Grouped sections: hairline divider + quiet heading (expanded) */
        .hub-official-tile { padding: 0 !important; background: transparent !important; }
        .hub-sidebar-scroll { overflow-y: auto; overflow-x: hidden; flex: 1; min-height: 0; width: 100%; scrollbar-width: none; }
        .hub-sidebar-scroll::-webkit-scrollbar { display: none; }
        .hub-sidebar-divider { height: 1px; margin: 6px 12px; background: rgba(127,127,127,0.22); border: none; }
        .hub-sidebar-heading { padding: 8px 14px 4px; font-family: 'Manrope', system-ui, sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 0.14em; color: var(--fg-accent, #7C3AED); white-space: nowrap; }
        .hub-sidebar-chevron { margin-left: auto; font-size: 16px; line-height: 1; opacity: 0.45; flex-shrink: 0; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-chevron { display: none; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) yt-icon { width: 34px; height: 34px; padding: 8px; }
        .hub-sidebar-profile { padding: 2px 10px 8px; flex-shrink: 0; width: 100%; box-sizing: border-box; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-profile { padding: 2px 0 8px; display: flex; justify-content: center; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-profile-text { display: none; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-heading { display: none; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-divider { margin: 6px 14px; }
        /* Mini-rail: short stacked label under the icon */
        .hub-rail-short { display: none; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-rail-short {
          display: block; margin-top: 0; font-family: 'Manrope', system-ui, sans-serif;
          font-size: 9px; font-weight: 600; line-height: 1; white-space: nowrap;
          overflow: hidden; text-overflow: ellipsis; max-width: 56px;
        }
        .hub-sidebar-footer { width: 100%; padding: 4px 4px 0; flex-shrink: 0; box-sizing: border-box; }
        .hub-sidebar-footer-row { display: flex; gap: 6px; }
        .hub-sidebar-footer a {
          flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
          min-height: 52px; padding: 6px 2px; box-sizing: border-box; border-radius: 14px;
          font-family: 'Manrope', system-ui, sans-serif; font-size: 11px; font-weight: 700;
          color: var(--text); opacity: 0.92; text-decoration: none; white-space: nowrap;
        }
        .hub-sidebar-footer a:hover { opacity: 1; background: rgba(127,127,127,0.12); }
        .hub-sidebar-footer-icon {
          width: 32px; height: 32px; padding: 8px; box-sizing: border-box; border-radius: 11px;
          background: var(--fg-tile-bg, rgba(139,61,255,0.14)); color: var(--fg-accent, #7C3AED);
          display: inline-flex; align-items: center; justify-content: center; fill: currentColor; flex-shrink: 0;
        }
        .hub-sidebar-bottom { flex-shrink: 0; display: flex; align-items: center; gap: 6px; width: 100%; padding: 4px 4px 0; box-sizing: border-box; }
        .hub-sidebar-legal { display: flex; flex-wrap: wrap; gap: 0 5px; align-items: center; padding: 0 2px; font-size: 10.5px; min-width: 0; flex: 1; }
        .hub-sidebar-legal a { min-height: 36px; padding: 4px 1px; display: inline-flex; align-items: center; white-space: nowrap; color: var(--sub); text-decoration: none; }
        .hub-sidebar-legal a:hover { color: var(--text); }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-footer { display: block; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-footer .hub-sidebar-heading { display: none; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-footer-row { flex-direction: column; gap: 2px; align-items: center; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-footer a { flex: none; width: 52px; min-height: 44px; font-size: 8.5px; gap: 2px; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-footer-icon { width: 28px; height: 28px; padding: 6px; }
        .hub-sidebar yt-icon, .hub-sidebar .yt-icon-shape { overflow: visible !important; }
        .hub-sidebar-bottom { padding-bottom: 46px; } /* expand chevron clears the cookie-consent shield at bottom-left */
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-legal { display: none; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-bottom { justify-content: center; }
        .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) .hub-sidebar-toggle { margin-left: 0; }
        /* Short screens (small monitor / 120% zoom): shrink rows, tiles and
           profile so MAIN + EXPLORE + PREFERENCES all fit, no clipped rows. */
        @media (max-height: 780px) {
          .hub-sidebar { padding: 8px; }
          tp-yt-paper-item { height: 44px; }
          yt-icon { width: 31px; height: 31px; padding: 7px; }
          .hub-sidebar-heading { padding: 5px 14px 2px; }
          .hub-sidebar-divider { margin: 4px 12px; }
          .hub-sidebar-profile { padding: 0 10px 5px; }
          .hub-sidebar-manage { display: none !important; }
          .hub-sidebar-footer a { min-height: 46px; }
          .hub-sidebar-footer-icon { width: 28px; height: 28px; padding: 7px; }
          .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) tp-yt-paper-item { height: 48px; padding: 4px 2px 3px; }
          .hub-sidebar--collapsed:not(.hub-sidebar--hover-expanded) yt-icon { width: 30px; height: 30px; padding: 7px; }
        }
        a.yt-simple-endpoint:focus-visible, .hub-sidebar-footer a:focus-visible, .hub-sidebar-toggle:focus-visible {
          outline: 2px solid var(--color-brand-teal, #8a2bff); outline-offset: 2px; border-radius: 14px;
        }
        @media (prefers-reduced-motion: reduce) {
          .hub-sidebar, tp-yt-paper-item { transition: none !important; }
        }
        @media(max-width: 768px) {
          .hub-sidebar { display: none !important; }
        }
      `}</style>

      <aside
        className={[
          'hub-sidebar',
          collapsed ? 'hub-sidebar--collapsed' : '',
          hoverExpanded ? 'hub-sidebar--hover-expanded' : '',
        ].filter(Boolean).join(' ')}
        role="navigation"
        aria-label="Main navigation"
        onMouseEnter={() => { if (collapsed) setHovering(true); }}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => { if (collapsed) setHovering(true); }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHovering(false); }}
        style={{
          position: 'fixed',
          left: 16,
          top: 'calc(var(--fg-header-h, 94px) + 12px)',
          borderRadius: '28px',
          bottom: 12,
          display: 'flex',
          flexDirection: 'column',
          zIndex: 105,
        }}
      >
        {user && (
          <div className="hub-sidebar-profile">
            <a href={user.username ? `/u/${user.username}` : '/settings'} aria-label="Manage your profile"
              onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); navigate(user.username ? `/u/${user.username}` : '/settings'); }}
              style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'var(--text)', minWidth: 0 }}>
              <span style={{ width: 42, height: 42, borderRadius: '50%', padding: 2, background: 'var(--fg-brand-gradient, linear-gradient(90deg,#FF3DA6,#8B3DFF,#22C3EE))', flexShrink: 0, boxSizing: 'border-box' }}>
                <img src={user.avatar_url || '/default-profile.svg'} alt="" width="38" height="38" loading="lazy"
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', background: 'var(--surface)' }} />
              </span>
              <span className="hub-sidebar-profile-text" style={{ minWidth: 0, flex: 1 }}>
                <span title={user.name || user.username || 'FocusGram'} style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', fontFamily: "'Manrope', system-ui, sans-serif", fontSize: 15, lineHeight: 1.25, fontWeight: 800, overflow: 'hidden', overflowWrap: 'anywhere' }}>{user.name || user.username || 'FocusGram'}</span>
                {user.username && <span style={{ display: 'block', fontSize: 13, color: 'var(--sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>@{user.username}</span>}
                <span className="hub-sidebar-manage" style={{ display: 'inline-block', marginTop: 5, fontSize: 12, fontWeight: 700, color: 'var(--fg-accent, #7C3AED)', border: '1px solid var(--fg-accent, #7C3AED)', borderRadius: 999, padding: '4px 8px', whiteSpace: 'nowrap', maxWidth: '100%', boxSizing: 'border-box' }}>Manage profile →</span>
              </span>
            </a>
          </div>
        )}
        <div className="hub-sidebar-scroll">
        {navSections.map((section, sectionIndex) => (
        <ytd-guide-section-renderer key={section.id} className="style-scope ytd-guide-renderer" guide-persistent-and-visible="">
          {sectionIndex > 0 && <hr className="hub-sidebar-divider" aria-hidden="true" />}
          {section.heading && <div className="hub-sidebar-heading" aria-hidden="true">✦ {section.heading}</div>}
          <div className="hub-sidebar-items style-scope ytd-guide-section-renderer">
            {section.items.map(item => {
              const isActive = item.id === 'notes'
                ? isExploreMaterialLocation(location.pathname, location.search)
                : item.id === 'explore'
                  ? location.pathname === '/explore' && !isExploreMaterialLocation(location.pathname, location.search)
                  : location.pathname === item.path
                    || (item.path !== '/' && location.pathname.startsWith(item.path + '/'));
              return (
                <ytd-guide-entry-renderer
                  key={item.id}
                  class="style-scope ytd-guide-section-renderer"
                  active={isActive ? "" : undefined}
                  is-primary=""
                  line-end-style="none"
                >
                  <a
                    className="yt-simple-endpoint style-scope ytd-guide-entry-renderer"
                    title={item.label}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => {
                      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      if(item.id==='notifications' && window.innerWidth>=900){window.dispatchEvent(new Event('fg:toggle-notifications'));}else navigate(item.path);
                    }}
                    href={item.path}
                  >
                    <tp-yt-paper-item
                      className="style-scope ytd-guide-entry-renderer"
                      style-target="host"
                      aria-hidden="true"
                    >
                      <div className="active-indicator" />
                      <yt-icon className={`guide-icon style-scope ytd-guide-entry-renderer${item.official ? ' hub-official-tile' : ''}`}>
                        <span className="yt-icon-shape style-scope yt-icon ytSpecIconShapeHost">
                          <div style={{ width: '100%', height: '100%', display: 'block', fill: 'currentColor', position: 'relative' }}>
                            {item.official ? <OfficialTypeIcon type={item.official} size={36} style={{ margin: 'auto' }} /> : (ICONS[item.icon] ? ICONS[item.icon](isActive) : null)}
                            {item.id === 'network' && unreadMessages > 0 && (
                              <span className="badge-pop" style={{
                                position: 'absolute', top: -6, right: -8, minWidth: 18, height: 16,
                                background: '#e04242', borderRadius: 999, color: '#fff',
                                fontSize: 9, lineHeight: 1, fontWeight: 800, display: 'flex',
                                alignItems: 'center', justifyContent: 'center', border: '1px solid var(--bg)',
                                padding: '0 4px', boxSizing: 'border-box', zIndex: 10
                              }}>
                                {unreadMessages > 99 ? '99+' : unreadMessages}
                              </span>
                            )}
                            {item.id === 'notifications' && unreadNotifications > 0 && (
                              <span className="badge-pop" style={{
                                position: 'absolute', top: -6, right: -8, minWidth: 18, height: 16,
                                background: '#e04242', borderRadius: 999, color: '#fff',
                                fontSize: 9, lineHeight: 1, fontWeight: 800, display: 'flex',
                                alignItems: 'center', justifyContent: 'center', border: '1px solid var(--bg)',
                                padding: '0 4px', boxSizing: 'border-box', zIndex: 10
                              }}>
                                {unreadNotifications > 99 ? '99+' : unreadNotifications}
                              </span>
                            )}
                          </div>
                        </span>
                      </yt-icon>
                      <yt-formatted-string className="title style-scope ytd-guide-entry-renderer">
                        {item.label}
                      </yt-formatted-string>
                      <span className="hub-rail-short" aria-hidden="true">{item.short}</span>
                      <span className="hub-sidebar-chevron" aria-hidden="true">›</span>
                    </tp-yt-paper-item>
                  </a>
                </ytd-guide-entry-renderer>
              );
            })}
          </div>
        </ytd-guide-section-renderer>
        ))}
        </div>
        <div className="hub-sidebar-footer">
          <div className="hub-sidebar-heading" aria-hidden="true">✦ PREFERENCES</div>
          <div className="hub-sidebar-footer-row">
          {footerItems.map(item => (
            <a key={item.id} href={item.path} className={item.id === 'search' ? 'hub-sidebar-search' : undefined}
              aria-label={item.id === 'support' ? 'Help & Support' : item.label}
              aria-current={(location.pathname === item.path || location.pathname.startsWith(item.path + '/')) ? 'page' : undefined}
              onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); navigate(item.path); }}>
              <span className="hub-sidebar-footer-icon" aria-hidden="true">{ICONS[item.icon] ? ICONS[item.icon](false) : null}</span>
              <span>{item.label}</span>
            </a>
          ))}
          </div>
        </div>
        <div className="hub-sidebar-bottom">
          <div className="hub-sidebar-legal">
            <a href="/privacy" onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey) return; e.preventDefault(); navigate('/privacy'); }}>Privacy policy</a>
            <span aria-hidden="true">|</span>
            <a href="/terms" onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey) return; e.preventDefault(); navigate('/terms'); }}>Terms of Service</a>
          </div>
          <button
            type="button"
            className="hub-sidebar-toggle"
            onClick={togglePinned}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? '›' : '‹'}
          </button>
        </div>
      </aside>
    </>
  );
}