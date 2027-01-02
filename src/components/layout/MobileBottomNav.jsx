import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useImmersiveChrome } from '../../context/ImmersiveChromeContext';
import { useNotifications } from '../../context/NotificationContext';

const T = {
  primary: '#D0BCFF',
  primaryC: '#7A00FF',
  secondary: '#00C1FD',
  outlineV: '#64748b', // slate-500
};
const FONT_LABEL = '"Inter", sans-serif';

const TABS = [
  { icon: 'home', label: 'Home', route: '/feed', key: 'home' },
  { icon: 'pageview', label: 'Explore', route: '/explore', key: 'explore' },
  { special: true, key: 'spacer' },
  { icon: 'hub', label: 'Network', route: '/network', key: 'network' },
  { icon: 'account_circle', label: 'Profile', route: null, key: 'profile' },
];

export default function MobileBottomNav() {
  const [mounted, setMounted] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [shrunk, setShrunk] = useState(false);
  const lastScroll = useRef(0);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { chromeVisible } = useImmersiveChrome();
  const { unreadMessages } = useNotifications();
  const avatarUrl = user?.avatar_url || user?.avatarUrl || user?.profile_picture || user?.profilePicture || null;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  // Scroll behaviour (video reference): scrolling down shrinks/hides the
  // floating nav, scrolling up or reaching the top brings it back full size.
  // Capture phase catches inner scrollers too (Network list scrolls inside
  // its own container, not the window).
  useEffect(() => {
    const onScroll = (e) => {
      const t = e.target;
      const y = t === document ? window.scrollY : (t.scrollTop || 0);
      const dy = y - lastScroll.current;
      if (y < 24) setShrunk(false);
      else if (dy > 6) setShrunk(true);
      else if (dy < -6) setShrunk(false);
      lastScroll.current = y;
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', onScroll, { capture: true });
  }, []);

  if (!mounted || !user) return null;

  // Hide bottom nav inside active chat conversation so composer & modals have full screen
  const isInsideChat =
    location.pathname.startsWith('/direct/') ||
    (location.pathname === '/network' && (location.search.includes('dm=') || location.search.includes('new=')));
  if (isInsideChat) return null;

  const currentPath = location.pathname;

  // Portal to body: Network's transformed/full-height container otherwise
  // anchors position:fixed to itself, so the nav stops floating there.
  return createPortal(
    <div data-network-floating-nav="true" data-nav-shrunk={shrunk ? "true" : "false"} 
      className="mobile-bottom-nav" data-floating-bottom-nav="true" 
        style={{ 
          position: 'fixed', 
          bottom: 'calc(20px + env(safe-area-inset-bottom))', 
          left: 20,
          right: 20,
          maxWidth: 480,
          marginInline: 'auto',
          boxSizing: 'border-box',
          zIndex: 110,
          opacity: chromeVisible ? (shrunk ? 0.92 : 1) : 0,
          visibility: chromeVisible ? 'visible' : 'hidden',
          transform: !chromeVisible ? 'translateY(120%)' : shrunk ? 'translateY(14px) scale(0.92)' : 'translateY(0) scale(1)',
          pointerEvents: chromeVisible ? 'auto' : 'none',
          transition: 'transform 0.35s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.25s ease',
        }}
      >
        <nav aria-label="Primary" style={{
          position: 'relative',
          width: '100%',
          background: 'color-mix(in srgb, var(--surface) 82%, transparent)',
          backdropFilter: 'blur(24px)', 
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid var(--border)',
          boxShadow: '0 18px 44px rgba(15, 23, 42, 0.22), 0 4px 14px rgba(122,0,255,0.10), inset 0 1px 0 rgba(255,255,255,0.55)',
          display: 'flex', 
          justifyContent: 'space-around', 
          alignItems: 'center',
          padding: '9px 12px',
          borderRadius: 999,
          boxSizing: 'border-box',
          minWidth: 0,
        }}>
          {/* Floating Post Button - Center overlapping */}
          <div style={{ position: 'absolute', top: -16, left: '50%', transform: 'translateX(-50%)', zIndex: 120 }}>
            <button
              type="button"
              aria-label="Create post"
              onClick={() => navigate('/posts/new')}
              style={{
                width: 48, height: 48, borderRadius: '50%',
                background: `linear-gradient(135deg, ${T.primaryC}, ${T.secondary})`,
                border: '3px solid var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(122,0,255,0.4)', color: '#fff', cursor: 'pointer',
                transition: 'transform 0.15s'
              }}
              onPointerDown={e => e.currentTarget.style.transform = 'scale(0.94)'}
              onPointerUp={e => e.currentTarget.style.transform = 'scale(1)'}
              onPointerLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <Plus size={22} strokeWidth={2.5} />
            </button>
          </div>

          {TABS.map((item) => {
            if (item.special) return <div key={item.key} style={{ width: 48, flex: '0 0 48px' }} />;

            const route = item.key === 'profile' ? (user?.username ? `/u/${user.username}` : '/settings') : item.route;
            const active = item.key === 'profile'
              ? currentPath.startsWith('/u/')
              : currentPath === item.route || (item.key === 'home' && currentPath === '/feed');

             const showBadge = item.key === 'network' && unreadMessages > 0;

             return (
               <button
                 key={item.key}
                 aria-label={item.label}
                 aria-current={active ? 'page' : undefined}
                 onClick={() => navigate(route)}
                 style={{
                   display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                   background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px', flex: '1 1 0', minWidth: 0,
                   color: active ? T.secondary : T.outlineV, transition: 'color 0.2s', zIndex: 105,
                   position: 'relative'
                 }}
               >
                 <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: 26, minWidth: 44, padding: '2px 12px', borderRadius: 999, background: active ? 'color-mix(in srgb, #00C1FD 14%, transparent)' : 'transparent', transition: 'background-color 0.2s ease' }}>
                   {item.key === 'profile' && avatarUrl && !avatarFailed ? (
                     <img
                       key={avatarUrl}
                       src={avatarUrl}
                       alt=""
                       width={26}
                       height={26}
                       onError={() => setAvatarFailed(true)}
                       style={{
                         width: 26, height: 26, borderRadius: '50%', objectFit: 'cover', display: 'block',
                         border: active ? `2px solid ${T.secondary}` : '2px solid var(--border)',
                         boxSizing: 'border-box',
                       }}
                     />
                   ) : (
                     <span className="material-symbols-rounded"
                       style={{ fontSize: 24, fontVariationSettings: `'FILL' ${active ? 1 : 0}, 'wght' 400` }}>
                       {item.icon}
                     </span>
                   )}
                   {showBadge && (
                     <span className="badge-pop" style={{
                       position: 'absolute', top: -3, right: -4, minWidth: 14, height: 14,
                       background: '#e04242', borderRadius: '50%', color: '#fff',
                       fontSize: 7.5, fontWeight: 700, display: 'flex',
                       alignItems: 'center', justifyContent: 'center', border: '1.5px solid var(--surface)',
                       padding: '0 2px'
                     }}>
                       {unreadMessages > 99 ? '99+' : unreadMessages}
                     </span>
                   )}
                 </div>
                 <span style={{
                   fontFamily: FONT_LABEL, fontSize: 10,
                   color: active ? T.secondary : T.outlineV,
                   letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: shrunk ? 0 : 3, fontWeight: active ? 700 : 500, maxHeight: shrunk ? 0 : 14, opacity: shrunk ? 0 : 1, overflow: 'hidden', transition: 'all 0.3s ease'
                 }}>
                   {item.label}
                 </span>
               </button>
             );
          })}
        </nav>
      </div>,
    document.body
  );
}
