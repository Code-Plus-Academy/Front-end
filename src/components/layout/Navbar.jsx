'use client';

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { useState, useRef, useEffect } from 'react';
import { Home, Compass, BookOpen, MessageCircle, Bookmark, Bell, X, Sparkles, Menu, Settings, LogOut } from 'lucide-react';
import UserMenuDropdown from './UserMenuDropdown';
import FocusGramBrand from '../brand/FocusGramBrand';
import NotesArenaBrand from '../brand/NotesArenaBrand';
const logoDark = '/cpa-logo-name-dark.png';
const logoLight = '/cpa-logo-name-light.png';
const cpaIconDark = '/cpa-icon-dark.png';
const cpaIconLight = '/cpa-icon-light.png';
import api from '../../api/axios';
import { getGraphQLSearchSuggestions } from '../../api/graphql';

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
  const dropRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const isSearchPage = location.pathname.includes('/explore=SEARCH') || (location.pathname === '/search' || location.pathname.includes('/explore/search'));
  const isExplorePage = location.pathname === '/explore';
  const isNotesPage = location.pathname.startsWith('/notes') || location.pathname.startsWith('/resources');

  // Mobile-only slide-out drawer for main app nav (Home/Explore/Notes Arena/etc),
  // since the desktop SidebarRail is hidden below 768px. Opened by tapping the
  // brand logo while on a Notes Arena page on a small screen.
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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

  // Esc closes the drawer; body scroll locks while it is open
  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMobileNavOpen(false); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileNavOpen]);

  const mobileNavItems = [
    { id: 'home', path: user ? '/feed' : '/', icon: Home, label: 'Home' },
    { id: 'career', path: '/career', icon: Compass, label: 'Career' },
    { id: 'studio', path: '/creator/dashboard', icon: Sparkles, label: 'Studio' },
    { id: 'explore', path: '/explore', icon: Compass, label: 'Explore' },
    { id: 'notes', path: '/notes', icon: BookOpen, label: 'Notes Arena' },
    { id: 'messages', path: '/network', icon: MessageCircle, label: 'Messages', badge: unreadMessages },
    { id: 'saved', path: '/saved', icon: Bookmark, label: 'Saved' },
    { id: 'notifications', path: '/notifications', icon: Bell, label: 'Notifications', badge: unreadNotifications },
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchValue.trim()) {
      setShowSuggestions(false);
      navigate('/search?q=' + encodeURIComponent(searchValue.trim()));
    }
  };


  const searchParams = new URLSearchParams(location.search);
  const initialQ = searchParams.get('q') || '';
  const [searchValue, setSearchValue] = useState(initialQ);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionsRef = useRef(null);

  useEffect(() => {
    const qVal = new URLSearchParams(location.search).get('q') || '';
    setSearchValue(qVal);
  }, [location.search]);

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!searchValue || searchValue.trim().length < 1) {
      setSuggestions([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      try {
        let list;
        try {
          list = await getGraphQLSearchSuggestions(searchValue);
        } catch (gqlErr) {
          const response = await api.get(`/search/suggest?q=${encodeURIComponent(searchValue)}`);
          list = response.data;
        }
        setSuggestions(list || []);
      } catch (err) {
        console.error('[Navbar Suggest] Fetch failed:', err);
      }
    }, 200);

    return () => clearTimeout(delayDebounce);
  }, [searchValue]);

  // Close dropdown on Escape key
  useEffect(() => {
    if (!dropOpen) return;
    const onEsc = (e) => { if (e.key === 'Escape') setDropOpen(false); };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [dropOpen]);

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <>
      <style>{`
        .glass-nav-explore { background: color-mix(in srgb, var(--surface) 90%, transparent); backdrop-filter: blur(20px); border-bottom: 1px solid var(--border); border-radius: 40vw; margin: 15px; }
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
        @media(max-width: 768px) {
          .cpa-main-nav { gap: 6px !important; margin-left: 4px !important; }
          .cpa-main-nav a { padding: 4px 8px !important; background: rgba(255, 255, 255, 0.08) !important; border-radius: 9999px !important; font-size: 11px !important; }
          .nav-hide-mobile { display: none !important; }
          .nav-show-mobile { display: flex !important; }
          .glass-nav-explore { padding: 0 10px !important; margin: 8px !important; }
          .nav-hide-mobile-on-explore { display: none !important; }
        }
      `}</style>

      <nav className="glass-nav-explore gradient-border" style={{ position: 'fixed', top: 0, margin: 15, left: 0, right: 0, borderRadius: '40vw', height: 64, zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flexShrink: 1 }}>
          {/* Mobile menu button — opens the left slide-in sidebar */}
          <button
            type="button"
            className="nav-show-mobile"
            aria-label="Open navigation menu"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen(true)}
            style={{ display: 'none', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, flexShrink: 0, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', cursor: 'pointer', padding: 0 }}
          >
            <Menu size={20} />
          </button>
          {/* Brand Logo — always goes home */}
          <div
            role="link"
            aria-label="FocusGram home"
            style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', minWidth: 0, flexShrink: 1 }}
            onClick={() => navigate(isNotesPage ? '/notes' : (user ? '/feed' : '/'))}
          >
            {isNotesPage ? (
              <NotesArenaBrand size={44} wordmarkHeight={35} showSubtitle={false} />
            ) : (
              <FocusGramBrand size={46} showSubtitle={false} />
            )}
          </div>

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
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname === (user ? '/feed' : '/') ? '#a855f7' : 'var(--sub)',
                  fontWeight: 600,
                  fontSize: 13.5,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <Home size={15} />
                <span>Home</span>
              </Link>

              <Link
                to="/career"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: location.pathname.startsWith('/career') ? '#a855f7' : 'var(--sub)',
                  fontWeight: 600,
                  fontSize: 13.5,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                }}
              >
                <Compass size={15} />
                <span>Career</span>
              </Link>

              <Link
                to="/creator/dashboard"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: 'var(--sub)',
                  fontWeight: 600,
                  fontSize: 13.5,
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>

          {/* Search Bar - Visible on Explore and Search page */}
          {(isExplorePage || isSearchPage) && (
            <div ref={suggestionsRef} style={{ position: 'relative', width: 320 }} className="nav-hide-mobile">
              <div className="ytSearchboxComponentInputContainer">
                <div className="ytSearchboxComponentInputBox ytSearchboxComponentInputBoxDark">
                  <form onSubmit={handleSearchSubmit} className="ytSearchboxComponentSearchForm">
                    <input
                      className="ytSearchboxComponentInput yt-searchbox-input title"
                      name="search_query"
                      type="text"
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck="false"
                      placeholder="Search"
                      value={searchValue}
                      onChange={e => {
                        setSearchValue(e.target.value);
                        setShowSuggestions(true);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                    />
                  </form>
                </div>
                <button
                  type="submit"
                  onClick={handleSearchSubmit}
                  aria-label="Search"
                  className="ytSearchboxComponentSearchButton ytSearchboxComponentSearchButtonDark"
                  title="Search"
                >
                  <span className="ytIconWrapperHost">
                    <span className="yt-icon-shape">
                      <svg xmlns="http://www.w3.org/2000/svg" height="20" viewBox="0 0 24 24" width="20" style={{ pointerEvents: 'none', display: 'inherit', width: '100%', height: '100%', fill: 'currentColor' }}>
                        <path d="M11 2a9 9 0 105.641 16.01.966.966 0 00.152.197l3.5 3.5a1 1 0 101.414-1.414l-3.5-3.5a1 1 0 00-.197-.153A8.96 8.96 0 0020 11a9 9 0 00-9-9Zm0 2a7 7 0 110 14 7 7 0 010-14Z"></path>
                      </svg>
                    </span>
                  </span>
                </button>
              </div>


              {showSuggestions && suggestions.length > 0 && (
                <div className="search-suggestions-dropdown" style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  left: 0,
                  right: 0,
                  minWidth: 420,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.15)',
                  padding: '8px 0',
                  zIndex: 1000,
                  display: 'flex',
                  flexDirection: 'column',
                  maxHeight: 480,
                  overflowY: 'auto'
                }}>
                  {suggestions.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      onClick={() => {
                        setShowSuggestions(false);
                        if (item.type === 'text') {
                          setSearchValue(item.text);
                        }
                        navigate(item.targetUrl);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 16px',
                        cursor: 'pointer',
                        transition: 'background 0.2s',
                      }}
                      className="search-suggestion-item"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', minWidth: 0, flex: 1 }}>
                        <span className="material-symbols-rounded" style={{
                          fontSize: 18,
                          color: 'var(--sub)',
                          marginRight: 12,
                          flexShrink: 0
                        }}>
                          {item.type === 'profile' ? 'person' : (item.type === 'note' ? 'description' : 'search')}
                        </span>
                        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                          <span style={{
                            fontSize: 14,
                            fontWeight: 500,
                            color: 'var(--text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {item.text}
                          </span>
                          {(item.type === 'profile' || item.type === 'note') && item.subtext && (
                            <span style={{
                              fontSize: 12,
                              color: 'var(--sub)',
                              marginTop: 1
                            }}>
                              {item.subtext}
                            </span>
                          )}
                        </div>
                      </div>

                      {item.type === 'profile' && item.avatar_url && (
                        <img
                          src={item.avatar_url}
                          alt=""
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            marginLeft: 12,
                            flexShrink: 0
                          }}
                        />
                      )}

                      {item.type === 'video' && item.thumbnail_url && (
                        <img
                          src={item.thumbnail_url}
                          alt=""
                          style={{
                            width: 48,
                            height: 28,
                            borderRadius: 4,
                            objectFit: 'cover',
                            marginLeft: 12,
                            flexShrink: 0
                          }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mobile Search Icon */}
          {isExplorePage && (
            <Link to="/search" className="nav-show-mobile" style={{ display: 'none', position: 'relative' }}>
              <button className="hub-icon-action">
                <span className="material-symbols-rounded" style={{ fontSize: 22, fontVariationSettings: "'FILL' 0, 'wght' 400" }}>search</span>
              </button>
            </Link>
          )}


          {!mounted ? (
            <div style={{ minWidth: 80, height: 36 }} />
          ) : user ? (
            <>
              {/* Notifications - Hidden on Notes Arena navbar */}
              {!isNotesPage && (
                <Link to="/notifications" style={{ position: 'relative' }}>
                  <button className="hub-icon-action" style={{ position: 'relative' }}>
                    <span className="material-symbols-rounded" style={{ fontSize: 22, fontVariationSettings: "'FILL' 0, 'wght' 400" }}>notifications</span>
                    {unreadNotifications > 0 && (
                      <span className="badge-pop" style={{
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
                </Link>
              )}

              {/* Avatar dropdown — hidden on mobile only on the Explore page, where the
                  search icon already takes up the space; visible on mobile everywhere else. */}
              <div ref={dropRef} className={isExplorePage ? 'nav-hide-mobile-on-explore' : ''} style={{ position: 'relative' }}>
                <button onClick={() => setDropOpen(v => !v)} aria-expanded={dropOpen} aria-haspopup="true" style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'transparent',
                  border: '1px solid ' + (dropOpen ? 'rgba(208,188,255,0.4)' : 'transparent'),
                  borderRadius: 'var(--r-md)',
                  padding: '4px',
                  cursor: 'pointer', transition: 'all 0.2s',
                }}>
                  <img
                    src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`}
                    alt={user.name}
                    style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', border: '1px solid rgba(208,188,255,0.2)' }}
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
              background: 'rgba(0,0,0,0.45)',
              zIndex: 199,
              opacity: mobileNavOpen ? 1 : 0,
              pointerEvents: mobileNavOpen ? 'auto' : 'none',
              transition: 'opacity 0.25s ease',
            }}
          />
          <aside
            role="navigation"
            aria-label="Main app navigation"
            aria-hidden={!mobileNavOpen}
            style={{
              position: 'fixed',
              top: 0,
              bottom: 0,
              left: 0,
              width: 300,
              maxWidth: '85vw',
              boxSizing: 'border-box',
              overflowY: 'auto',
              paddingTop: 'max(16px, env(safe-area-inset-top))',
              paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
              background: 'var(--surface)',
              borderRight: '1px solid var(--border)',
              zIndex: 200,
              transform: mobileNavOpen ? 'translateX(0)' : 'translateX(-100%)',
              transition: 'transform 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
              display: 'flex',
              flexDirection: 'column',
              paddingLeft: 12,
              paddingRight: 12,
              boxShadow: mobileNavOpen ? '20px 0 40px rgba(0,0,0,0.25)' : 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '4px 8px 14px', gap: 8 }}>
              {user ? (
                <Link
                  to={user.username ? `/u/${user.username}` : '/feed'}
                  onClick={() => setMobileNavOpen(false)}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, textDecoration: 'none', color: 'var(--text)' }}
                >
                  <img
                    src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username || 'focusgram'}`}
                    alt=""
                    style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '2px solid var(--border)' }}
                  />
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 16, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name || user.username || 'FocusGram'}</span>
                    {user.username && (
                      <span style={{ display: 'block', fontSize: 13, color: 'var(--sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>@{user.username}</span>
                    )}
                  </span>
                </Link>
              ) : (
                <FocusGramBrand size={36} showSubtitle={true} />
              )}
              <button
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                style={{ background: 'none', border: 'none', color: 'var(--sub)', cursor: 'pointer', padding: 6, display: 'flex', flexShrink: 0 }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {mobileNavItems.map(({ id, path, icon: Icon, label, badge }) => {
                const isActive = location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
                return (
                  <Link
                    key={id}
                    to={path}
                    onClick={() => setMobileNavOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: '12px 14px',
                      borderRadius: 12,
                      fontSize: 14,
                      fontWeight: 600,
                      color: isActive ? 'var(--green)' : 'var(--text)',
                      background: isActive ? 'var(--green-dim)' : 'transparent',
                      textDecoration: 'none',
                      position: 'relative',
                    }}
                  >
                    <Icon size={20} style={{ flexShrink: 0 }} />
                    <span>{label}</span>
                    {!!badge && badge > 0 && (
                      <span style={{
                        marginLeft: 'auto',
                        minWidth: 18,
                        height: 18,
                        padding: '0 5px',
                        borderRadius: 9,
                        background: '#e04242',
                        color: '#fff',
                        fontSize: 10,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>

            <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {user ? (
                <>
                  <Link
                    to="/settings"
                    onClick={() => setMobileNavOpen(false)}
                    style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', borderRadius: 12, fontSize: 14, fontWeight: 600, color: location.pathname.startsWith('/settings') ? 'var(--green)' : 'var(--text)', background: location.pathname.startsWith('/settings') ? 'var(--green-dim)' : 'transparent', textDecoration: 'none' }}
                  >
                    <Settings size={20} style={{ flexShrink: 0 }} />
                    <span>Settings</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => { setMobileNavOpen(false); logout(); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', borderRadius: 12, fontSize: 14, fontWeight: 600, color: '#e04242', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                  >
                    <LogOut size={20} style={{ flexShrink: 0 }} />
                    <span>Log out</span>
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileNavOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 14px', borderRadius: 12, fontSize: 14, fontWeight: 700, color: 'var(--text)', border: '1px solid var(--border)', textDecoration: 'none' }}>Log in</Link>
                  <Link to="/register" onClick={() => setMobileNavOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 14px', borderRadius: 12, fontSize: 14, fontWeight: 700, color: '#fff', background: '#7C3AED', textDecoration: 'none' }}>Sign up</Link>
                </>
              )}
            </div>
          </aside>
        </>
      )}
    </>
  );
}