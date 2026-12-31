'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import api from '../api/axios';
import { articlePath, contentPath } from '../lib/contentLinks';
import { getGraphQLSearch, getGraphQLSuggestedCreators } from '../api/graphql';
import { shortcutLabel, deriveTrendingTopics, deriveSuggestedTopics, formatPostCount, mergeSuggestions, extractVideoSuggestions, searchItemRelevance, normalizeSuggestionsResponse } from '../lib/searchDiscovery';
import { useTheme } from '../context/ThemeContext';
import { DARK as D, LIGHT as L } from '../styles/tokens';
import { useAuth } from '../context/AuthContext';
import { TopProfileCard, PeopleCard } from '../components/people/PeopleCards';
import { INPUT_LIMITS, clampInput } from '../lib/inputLimits';
import { OfficialTypeIcon } from '../components/icons/OfficialIcons';
import VideoCard from '../components/videos/VideoCard';
import VideoDiscoveryBlock from '../components/videos/VideoDiscoveryBlock';
import { ShortCard } from '../components/videos/VideoShortsRow';
import NoteCard from '../components/notes/NoteCard';
import PostCard from '../components/posts/PostCard';
import LazyImage from '../components/common/LazyImage';
import {
  Search,
  SlidersHorizontal,
  X,
  Clock,
  Flame,
  Users,
  Sparkles,
  ChevronRight,
  User,
  Hash,
  Tag,
  Code,
  Brain,
  Check,
  BadgeCheck,
  LayoutGrid,
  Images,
  Play,
  History,
  UserCheck,
} from 'lucide-react';

function useT() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const base = isDark ? D : L;
  return {
    isDark,
    bg: isDark ? '#0B0F19' : '#F8F9FE',
    card: isDark ? '#151E2E' : '#FFFFFF',
    cardBorder: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.85)',
    cardHover: isDark ? '#1C2638' : '#F8FAFC',
    text: isDark ? '#F8FAFC' : '#0F172A',
    sub: isDark ? '#94A3B8' : '#64748B',
    muted: isDark ? '#64748B' : '#94A3B8',
    border: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.9)',
    purple: '#7A00FF',
    blue: '#0EA5E9',
    gradient: 'linear-gradient(135deg, #7A00FF 0%, #0EA5E9 100%)',
    purpleTint: isDark ? 'rgba(122, 0, 255, 0.15)' : '#F3E8FF',
    shadowSm: isDark ? '0 4px 20px rgba(0,0,0,0.35)' : '0 2px 10px rgba(0, 0, 0, 0.02)',
    shadowMd: isDark ? '0 10px 30px rgba(0,0,0,0.45)' : '0 4px 20px rgba(0, 0, 0, 0.04)',
  };
}

// Filter pills (founder order). Quick/Deep/Material/Articles use exact
// official FocusGram icons; backend section enums: Quick='shorts',
// Deep='videos'/'more_videos', Material='notes'.
const SEARCH_TABS = [
  { id: 'All', label: 'All', icon: LayoutGrid },
  { id: 'People', label: 'People', icon: Users },
  { id: 'Posts', label: 'Posts', icon: Images },
  { id: 'QuickBites', label: 'Quick Bites', official: 'quick' },
  { id: 'DeepBites', label: 'Deep Bites', official: 'deep' },
  { id: 'Notes', label: 'Material', official: 'material' },
  { id: 'Articles', label: 'Articles', official: 'articles' },
  { id: 'Topics', label: 'Topics', icon: Hash },
  { id: 'Tags', label: 'Tags', icon: Tag },
  { id: 'Mentors', label: 'Mentors', icon: UserCheck },
];
const TAB_PARAM = { All: 'all', People: 'people', Posts: 'posts', QuickBites: 'quick_bites', DeepBites: 'deep_bites', Notes: 'material', Articles: 'articles', Topics: 'topics', Tags: 'tags', Mentors: 'mentors' };
const TAB_FROM_PARAM = Object.fromEntries(Object.entries(TAB_PARAM).map(([k, v]) => [v, k]));



// Utility for formatting view counts, time, and article covers
function timeAgo(date) {
  if (!date) return '';
  const m = Math.floor((Date.now() - new Date(date)) / 60000);
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  if (m < 43200) return `${Math.floor(m / 1440)}d ago`;
  return `${Math.floor(m / 43200)}mo ago`;
}

// -------------------------------------------------------------
// Article Search Card (Horizontal layout matching design)
// -------------------------------------------------------------
// Shared article card styles (injected once)
const ARTICLE_CARD_CSS = `
  .article-card-cover {
    width: 120px;
    min-height: 90px;
    border-radius: 12px;
    overflow: hidden;
    flex-shrink: 0;
    position: relative;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
    background: linear-gradient(145deg, #1a1060, #0a0830);
  }
  .article-card-title {
    font-size: 15px;
    font-weight: 800;
    margin: 4px 0 6px 0;
    color: var(--txt);
    font-family: 'Geist', sans-serif;
    line-height: 1.35;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .article-card-desc {
    font-size: 12px;
    color: var(--txt2);
    font-family: 'Inter', sans-serif;
    line-height: 1.5;
    margin-bottom: 8px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  @media (max-width: 768px) {
    .article-card-cover {
      width: 80px !important;
      min-height: 80px !important;
      border-radius: 10px !important;
    }
    .article-card-title {
      font-size: 13px !important;
      margin: 2px 0 4px 0 !important;
    }
    .article-card-desc {
      display: none !important;
    }
  }
`;

function ArticleSearchCard({ article, t }) {
  const navigate = useNavigate();
  const type = article.page_type || 'standard-article';
  const isProject = type === 'project-showcase';
  const fallbackGrad = isProject
    ? 'linear-gradient(145deg, #002a38, #001520)'
    : 'linear-gradient(145deg, #1a1060, #0a0830)';

  let thumbnail = article.cover_image || article.og_image_url;
  if (!thumbnail) {
    const blocks = typeof article.content_blocks === 'string'
      ? (() => { try { return JSON.parse(article.content_blocks); } catch { return []; } })()
      : article.content_blocks || [];
    for (const b of blocks) {
      if (b?.src?.startsWith('http')) { thumbnail = b.src; break; }
      if (b?.url?.startsWith('http')) { thumbnail = b.url; break; }
      if (b?.html || b?.content) {
        const match = (b.html || b.content).match(/src=["'](http[^"']+)["']/);
        if (match) { thumbnail = match[1]; break; }
      }
    }
  }

  // Determine tag text
  let tagText = 'CONCEPTS';
  if (isProject) tagText = 'PROJECT';
  else if (type === 'tutorial') tagText = 'TUTORIAL';
  else if (article.tags && article.tags.length > 0) tagText = article.tags[0].toUpperCase();
  else if (article.category) tagText = article.category.toUpperCase();

  // Estimate read time
  const wordCount = (article.content || '').split(/\s+/).length || 150;
  const readTime = Math.max(2, Math.ceil(wordCount / 200));

  // Fallback icon letter from title
  const fallbackLetter = (article.title || 'A')[0].toUpperCase();

  return (
    <div
      onClick={() => { const path = articlePath(article); if (path) navigate(path); }}
      style={{
        display: 'flex', gap: 14, padding: '14px 0', background: 'transparent',
        borderBottom: `1px solid ${t.border}`, cursor: 'pointer',
        transition: 'opacity 0.2s',
      }}
      onMouseEnter={e => { e.currentTarget.style.opacity = 0.92; }}
      onMouseLeave={e => { e.currentTarget.style.opacity = 1; }}
    >
      {/* Thumbnail */}
      <div className="article-card-cover">
        {thumbnail ? (
          <LazyImage 
            src={thumbnail}
            alt={article.title || 'Article'}
            responsive={true}
            sizes="120px"
            skeletonColor={isProject ? '#002a38' : '#1a1060'}
            fallbackIcon={isProject ? '📂' : '📄'}
            fallbackBackground={fallbackGrad}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
          />
        ) : (
          <div style={{
            width: '100%', height: '100%', minHeight: 90,
            background: fallbackGrad,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, color: 'rgba(255,255,255,0.5)',
            fontFamily: "'Geist',sans-serif", fontWeight: 800
          }}>
            {fallbackLetter}
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Category Tag */}
        <span style={{
          fontSize: 9,
          fontWeight: 800,
          color: t.purple,
          letterSpacing: '0.08em',
          fontFamily: "'JetBrains Mono', monospace"
        }}>
          {tagText}
        </span>

        {/* Title */}
        <h3 className="article-card-title">
          {article.title}
        </h3>

        {/* Description */}
        <div className="article-card-desc">
          {article.description || article.excerpt || ''}
        </div>

        {/* Meta Row & Bookmark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 'auto', width: '100%' }}>
          <span style={{ fontSize: 11, color: t.muted, fontFamily: "'Inter', sans-serif" }}>
            By {article.author_name || article.creator_username || 'Toppers Academy'} • {readTime} min read
          </span>
          
          <span 
            className="material-symbols-rounded" 
            style={{ 
              fontSize: 18, 
              color: t.muted, 
              cursor: 'pointer', 
              marginLeft: 'auto',
              padding: '0 4px'
            }} 
            onClick={e => { e.stopPropagation(); }}
          >
            bookmark
          </span>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// Search Page Component
// -------------------------------------------------------------
export default function SearchPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  
  const searchParams = new URLSearchParams(location.search);
  const initialQuery = searchParams.get('q') || '';
  
  const [query, setQuery] = useState(initialQuery);
  const [inputVal, setInputVal] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState(() => TAB_FROM_PARAM[searchParams.get('tab')] || 'All');
  const tabRefs = useRef({});
  const selectTab = useCallback((tabId) => {
    setActiveTab(tabId);
    const params = new URLSearchParams(location.search);
    if (tabId === 'All') params.delete('tab'); else params.set('tab', TAB_PARAM[tabId]);
    navigate(`/search${params.toString() ? `?${params.toString()}` : ''}`, { replace: true });
  }, [location.search, navigate]);
  useEffect(() => {
    tabRefs.current[activeTab]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeTab]);
  const [isFocused, setIsFocused] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  // Typing suggestions dropdown (YouTube-style): real data only.
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestData, setSuggestData] = useState({ suggestions: [], videos: [] });
  const [highlight, setHighlight] = useState(-1);
  const suggestSeq = useRef(0);
  const searchWrapRef = useRef(null);
  
  // Recent Searches state (strictly loaded from localStorage without artificial defaults)
  const [recentSearches, setRecentSearches] = useState([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('focusgram_recent_searches');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const saveRecentSearch = useCallback((newQuery) => {
    const trimmed = (newQuery || '').trim();
    if (!trimmed || trimmed.length < 2) return;
    setRecentSearches(prev => {
      const filtered = prev.filter(q => q.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 8);
      try {
        localStorage.setItem('focusgram_recent_searches', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const removeRecentSearch = (itemToRemove) => {
    setRecentSearches(prev => {
      const updated = prev.filter(item => item !== itemToRemove);
      try {
        localStorage.setItem('focusgram_recent_searches', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const clearAllRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem('focusgram_recent_searches');
    } catch {}
  };

  // Popular mentors: real suggested creators only — no hardcoded fallback profiles.
  const [mentors, setMentors] = useState([]);
  const [mentorsLoading, setMentorsLoading] = useState(true);
  const [mentorsError, setMentorsError] = useState(false);
  const [followingMap, setFollowingMap] = useState({});
  // Trending topics: derived from tags on real trending posts (no topics API exists).
  const [trendingTopics, setTrendingTopics] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendingError, setTrendingError] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const users = await getGraphQLSuggestedCreators(16);
        if (!isMounted) return;
        const list = (Array.isArray(users) ? users : []).filter(u => u?.username);
        setMentors(list);
        setFollowingMap(Object.fromEntries(list.map(u => [u.username, Boolean(u.is_following ?? u.isFollowing)])));
        if (list.length === 0) setMentorsError(true);
      } catch {
        if (isMounted) setMentorsError(true);
      } finally {
        if (isMounted) setMentorsLoading(false);
      }
    })();
    (async () => {
      try {
        const res = await api.get('/posts', { params: { limit: 30, sort: 'trending' } });
        if (!isMounted) return;
        const posts = res.data?.posts || res.data?.items || res.data || [];
        setTrendingTopics(deriveTrendingTopics(Array.isArray(posts) ? posts : [], 5));
      } catch {
        if (isMounted) setTrendingError(true);
      } finally {
        if (isMounted) setTrendingLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const suggestedTopics = deriveSuggestedTopics(user, trendingTopics, 6);

  // Debounced live suggestions from real search sections + recent/trending.
  // No autocomplete endpoint exists; mergeSuggestions derives from real
  // result titles/tags only (documented in docs/search-page-redesign.md).
  useEffect(() => {
    const q = inputVal.trim();
    if (!isFocused || q.length < 1) { setSuggestOpen(false); return undefined; }
    // Instant local suggestions (recent + trending) while API loads.
    // Strict relevance: clear previous query's videos immediately —
    // stale videos from an earlier query must never show for a new one.
    setSuggestData({
      suggestions: mergeSuggestions({ query: q, recent: recentSearches, trending: trendingTopics, sections: [] }),
      videos: [],
    });
    setSuggestOpen(true);
    setHighlight(-1);
    if (q.length < 2) { setSuggestLoading(false); return undefined; }
    const seq = ++suggestSeq.current;
    setSuggestLoading(true);
    const timer = setTimeout(async () => {
      try {
        // Primary: backend suggestions endpoint (OpenSearch). Until it
        // is deployed it 404s — that failure is SILENT (no error UI),
        // falling back to strict-relevance local derivation below.
        try {
          const res = await api.get(`/v2/search/suggestions?q=${encodeURIComponent(q)}&limit=8`, { timeout: 2500 });
          if (suggestSeq.current !== seq) return;
          const endpoint = normalizeSuggestionsResponse(res.data, q, 8);
          if (endpoint.suggestions.length || endpoint.videos.length) {
            const recentMatching = mergeSuggestions({ query: q, recent: recentSearches, trending: [], sections: [] });
            const seen = new Set(endpoint.suggestions.map((x) => x.text.toLowerCase()));
            setSuggestData({
              suggestions: [...recentMatching.filter((x) => !seen.has(x.text.toLowerCase())), ...endpoint.suggestions].slice(0, 8),
              videos: endpoint.videos,
            });
            return;
          }
        } catch { /* silent: endpoint not deployed yet */ }
        let data;
        try {
          data = await getGraphQLSearch({ query: q, limit: 8 });
        } catch {
          const res = await api.get(`/search?q=${encodeURIComponent(q)}&limit=8`);
          data = res.data;
        }
        if (suggestSeq.current !== seq) return;
        const sections = data?.sections || [];
        setSuggestData({
          suggestions: mergeSuggestions({ query: q, recent: recentSearches, trending: trendingTopics, sections }),
          videos: extractVideoSuggestions(sections, 5, q),
        });
      } catch {
        if (suggestSeq.current !== seq) return;
        // Silent: matching local suggestions stay, no error UI.
        setSuggestData((prev) => ({ suggestions: prev.suggestions, videos: [] }));
      } finally {
        if (suggestSeq.current === seq) setSuggestLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputVal, isFocused]);

  // Close suggestions on outside click.
  useEffect(() => {
    if (!suggestOpen) return undefined;
    const onDown = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) setSuggestOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [suggestOpen]);

  const suggestItems = [
    ...suggestData.suggestions.map((sug) => ({ type: 'suggestion', ...sug })),
    ...suggestData.videos.map((vid) => ({ type: 'video', ...vid })),
  ];
  const closeSuggest = () => { setSuggestOpen(false); setHighlight(-1); };
  const pickSuggestion = (text) => { closeSuggest(); handleSelectQuery(text); };
  const pickVideo = (vid) => {
    const path = contentPath(vid.kind, vid.item);
    closeSuggest();
    if (path) navigate(path);
  };
  const onSearchKeyDown = (e) => {
    if (!suggestOpen || suggestItems.length === 0) {
      if (e.key === 'Escape') closeSuggest();
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => (h + 1) % suggestItems.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => (h - 1 + suggestItems.length) % suggestItems.length); }
    else if (e.key === 'Enter' && highlight >= 0) {
      e.preventDefault();
      const item = suggestItems[highlight];
      if (item.type === 'video') pickVideo(item); else pickSuggestion(item.text);
    } else if (e.key === 'Escape') { e.preventDefault(); closeSuggest(); }
  };
  const renderSuggestionText = (text) => {
    const q = inputVal.trim();
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (!q || idx < 0) return text;
    if (idx === 0) return <>{text.slice(0, q.length)}<strong>{text.slice(q.length)}</strong></>;
    return <>{text.slice(0, idx)}<strong>{text.slice(idx, idx + q.length)}</strong>{text.slice(idx + q.length)}</>;
  };

  // Cmd/Ctrl+K focuses search; Escape closes filters.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === 'Escape') {
        setShowFilters(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Arriving via header search icon / Cmd+K from another page: ?focus=1
  // autofocuses the (single) search input on this page.
  useEffect(() => {
    if (new URLSearchParams(location.search).get('focus') === '1') {
      const id = requestAnimationFrame(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      });
      return () => cancelAnimationFrame(id);
    }
    return undefined;
  }, [location.search]);

  const handleFollowToggle = async (username) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const isCurrentlyFollowing = !!followingMap[username];
    setFollowingMap(prev => ({ ...prev, [username]: !isCurrentlyFollowing }));
    try {
      if (isCurrentlyFollowing) {
        await api.delete(`/users/${username}/follow`);
      } else {
        await api.post(`/users/${username}/follow`);
      }
    } catch (err) {
      setFollowingMap(prev => ({ ...prev, [username]: isCurrentlyFollowing }));
      console.error('Follow toggle error:', err);
    }
  };

  // Local pagination state
  const [visibleVideoCount, setVisibleVideoCount] = useState(6);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setVisibleVideoCount(window.innerWidth < 1024 ? 6 : 9);
    }
  }, []);
  
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [results, setResults] = useState({ topProfileCard: null, sections: [] });

  // Update when URL changes
  useEffect(() => {
    const q = new URLSearchParams(location.search).get('q') || '';
    if (q !== query) {
      setQuery(q);
      setInputVal(q);
      if (typeof window !== 'undefined') {
        setVisibleVideoCount(window.innerWidth < 1024 ? 6 : 9);
      }
    }
  }, [location.search, query]);

  // Fetch initial search results
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults({ topProfileCard: null, sections: [] });
      return;
    }

    const fetchSearch = async () => {
      setLoading(true);
      try {
        let data;
        try {
          data = await getGraphQLSearch({ query: query.trim(), limit: 12 });
        } catch (gqlErr) {
          console.warn('[SearchPage GraphQL] Falling back to REST:', gqlErr?.message);
          const res = await api.get(`/search?q=${encodeURIComponent(query)}&limit=12`);
          data = res.data;
        }
        // Rank strictly-relevant items first within each section.
        // Nothing is dropped: semantic backend matches and pagination
        // (offset = items.length) stay intact.
        if (data?.sections) {
          const rq = query.trim();
          data = { ...data, sections: data.sections.map((sec) => ({
            ...sec,
            items: [...(sec.items || [])]
              .map((item, i) => ({ item, i, score: searchItemRelevance(rq, item) }))
              .sort((a, b) => b.score - a.score || a.i - b.i)
              .map(({ item }) => item),
          })) };
        }
        setResults(data || { topProfileCard: null, sections: [] });
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSearch();
  }, [query]);

  const handleLoadMoreNetwork = async (sectionType) => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const currentSec = results.sections.find(s => s.type === sectionType || (sectionType === 'videos' && s.type === 'more_videos'));
      const offset = currentSec?.items?.length || 0;
      
      let data;
      try {
        data = await getGraphQLSearch({ query: query.trim(), offset, limit: 12 });
      } catch (gqlErr) {
        console.warn('[SearchPage LoadMore GraphQL] Falling back to REST:', gqlErr?.message);
        const res = await api.get(`/search?q=${encodeURIComponent(query)}&offset=${offset}&limit=12`);
        data = res.data;
      }
      
      if (data?.sections) {
        setResults(prev => {
          const next = { ...prev, sections: prev.sections.map(s => ({ ...s, items: [...s.items] })) };
          data.sections.forEach(newSec => {
            const oldSec = next.sections.find(s => s.type === newSec.type || (newSec.type === 'videos' && s.type === 'more_videos'));
            if (oldSec) {
               oldSec.items = [...oldSec.items, ...newSec.items];
               oldSec.hasMore = newSec.hasMore;
            } else {
               next.sections.push(newSec);
            }
          });
          return next;
        });
      }
      
      if (sectionType === 'videos') {
        setVisibleVideoCount(prev => prev + 12);
      }
    } catch (err) {
      console.error('Load more error:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    const trimmed = inputVal.trim();
    if (trimmed) {
      saveRecentSearch(trimmed);
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleSelectQuery = (selectedQuery) => {
    setInputVal(selectedQuery);
    saveRecentSearch(selectedQuery);
    navigate(`/search?q=${encodeURIComponent(selectedQuery)}`);
  };

  const handleAuthRequired = () => navigate('/login');

  const sectionCard = {
    background: t.card, border: `1px solid ${t.cardBorder}`, borderRadius: 20,
    padding: '20px 22px', boxShadow: t.shadowMd,
  };
  const sectionHead = (Icon, bg, color, title, sub, action) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <div style={{ width: 38, height: 38, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon size={19} color={color} />
        </div>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0, color: t.text, fontFamily: "'Geist', sans-serif" }}>{title}</h2>
          <p style={{ fontSize: 12.5, margin: 0, color: t.sub, fontFamily: "'Inter', sans-serif" }}>{sub}</p>
        </div>
      </div>
      {action}
    </div>
  );
  const seeAll = (tab) => (
    <button type="button" onClick={() => selectTab(tab)} className="search-seeall"
      style={{ background: 'transparent', border: 'none', color: '#4F46E5', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontFamily: "'Inter', sans-serif", flexShrink: 0, minHeight: 44 }}>
      See all <ChevronRight size={15} aria-hidden />
    </button>
  );
  const skeletonRows = (n, h = 52) => (
    <div aria-hidden style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Array.from({ length: n }).map((_, i) => <div key={i} className="search-skeleton" style={{ height: h }} />)}
    </div>
  );

  const renderMentorCard = (mentor) => {
    const username = mentor.username;
    const name = mentor.name || mentor.displayName || username;
    const avatar = mentor.avatar_url || mentor.avatarUrl;
    const isFollowing = !!followingMap[username];
    const isSelf = Boolean(user?.username && user.username === username);
    const bio = mentor.headline || mentor.bio || (Array.isArray(mentor.tech_interests) ? mentor.tech_interests.join(' · ') : '');
    return (
      <article key={mentor.id || username} className="search-mentor-card"
        style={{ background: t.isDark ? 'rgba(255,255,255,0.03)' : '#FFFFFF', border: `1px solid ${t.border}` }}>
        <button type="button" onClick={() => navigate(`/u/${username}`)} aria-label={`View ${name}`}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: '100%', minWidth: 0 }}>
          <span className="search-avatar-ring">
            {avatar
              ? <img src={avatar} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              : <span aria-hidden>{String(name).slice(0, 1).toUpperCase()}</span>}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, maxWidth: '100%', fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Geist', sans-serif" }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
            {(mentor.is_verified || mentor.isVerified) && <BadgeCheck size={15} color="#0EA5E9" aria-label="Verified" style={{ flexShrink: 0 }} />}
          </span>
          <span style={{ fontSize: 12, color: t.sub, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>@{username}</span>
        </button>
        {bio ? <p className="search-mentor-bio" style={{ color: t.sub }}>{bio}</p> : <p className="search-mentor-bio" aria-hidden />}
        {isSelf ? (
          <span style={{ marginTop: 'auto', width: '100%', textAlign: 'center', padding: '9px 0', borderRadius: 9999, background: t.isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9', color: t.sub, fontSize: 13, fontWeight: 600 }}>You</span>
        ) : (
          <button type="button" aria-pressed={isFollowing}
            onClick={() => handleFollowToggle(username)}
            style={{ marginTop: 'auto', width: '100%', minHeight: 40, padding: '9px 0', borderRadius: 9999, cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: "'Inter', sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, border: `1px solid ${t.border}`, background: isFollowing ? t.purpleTint : (t.isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC'), color: isFollowing ? t.purple : t.text }}>
            {isFollowing ? <><Check size={14} aria-hidden /> Following</> : 'Follow'}
          </button>
        )}
      </article>
    );
  };

  const renderDiscoveryDashboard = () => (
    <div className="search-discovery-grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
        <section aria-labelledby="recent-searches-heading" style={sectionCard}>
          {sectionHead(Clock, t.purpleTint, t.purple, 'Recent searches', 'Pick up where you left off',
            recentSearches.length > 0 ? (
              <button type="button" onClick={clearAllRecentSearches} style={{ background: 'transparent', border: 'none', color: '#4F46E5', fontSize: 13, fontWeight: 600, cursor: 'pointer', minHeight: 44 }}>Clear all</button>
            ) : null)}
          <span id="recent-searches-heading" hidden>Recent searches</span>
          {recentSearches.length === 0 ? (
            <div style={{ padding: '26px 16px', textAlign: 'center', borderRadius: 14, border: `1.5px dashed ${t.border}`, background: t.isDark ? 'rgba(255,255,255,0.02)' : '#FAFAFF' }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: t.text }}>Your recent searches will appear here.</p>
              <p style={{ margin: '8px 0 0', fontSize: 13, color: t.sub }}>
                Suggested:{' '}
                {['React', 'Next.js', 'System Design'].map((label, i) => (
                  <span key={label}>
                    {i > 0 && ', '}
                    <button type="button" onClick={() => handleSelectQuery(label)} style={{ background: 'none', border: 'none', padding: 0, color: '#4F46E5', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>{label}</button>
                  </span>
                ))}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
              {recentSearches.map((item) => (
                <span key={item} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '7px 8px 7px 14px', borderRadius: 9999, background: t.isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC', border: `1px solid ${t.border}`, maxWidth: '100%' }}>
                  <button type="button" onClick={() => handleSelectQuery(item)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, color: t.text, fontSize: 13.5, fontWeight: 500, minWidth: 0 }}>
                    <Search size={14} color={t.muted} aria-hidden />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item}</span>
                  </button>
                  <button type="button" aria-label={`Remove ${item} from recent searches`} onClick={() => removeRecentSearch(item)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.muted, display: 'flex', padding: 4 }}>
                    <X size={14} aria-hidden />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>

        <section aria-label="Trending topics" style={sectionCard}>
          {sectionHead(Flame, 'rgba(239,68,68,0.1)', '#EF4444', 'Trending topics', 'What people are searching for right now', seeAll('Topics'))}
          {trendingLoading ? skeletonRows(5) : trendingTopics.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13.5, color: t.sub }}>{trendingError ? 'Trending topics could not be loaded right now.' : 'No trending topics yet — check back soon.'}</p>
          ) : (
            <div>
              {trendingTopics.map((topic, index) => (
                <button key={topic.title} type="button" onClick={() => handleSelectQuery(topic.title)} className="search-topic-row"
                  style={{ borderBottom: index < trendingTopics.length - 1 ? `1px solid ${t.border}` : 'none' }}>
                  <span style={{ width: 26, flexShrink: 0, fontSize: 16, fontWeight: 800, color: '#4F46E5', fontVariantNumeric: 'tabular-nums' }}>{topic.rank}</span>
                  <span style={{ width: 40, height: 40, borderRadius: 12, background: t.purpleTint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Hash size={18} color={t.purple} aria-hidden />
                  </span>
                  <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                    <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: t.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{topic.title}</span>
                    {formatPostCount(topic.postCount) && (
                      <span style={{ display: 'block', fontSize: 12.5, color: t.sub, marginTop: 1 }}>{formatPostCount(topic.postCount)} trending</span>
                    )}
                  </span>
                  <ChevronRight size={18} color={t.muted} aria-hidden style={{ flexShrink: 0 }} />
                </button>
              ))}
            </div>
          )}
        </section>

        <section aria-label="Suggested for you" style={sectionCard}>
          {sectionHead(Sparkles, t.purpleTint, t.purple, 'Suggested for you', 'Based on your activity and interests', seeAll('Tags'))}
          {trendingLoading && suggestedTopics.length === 0 ? skeletonRows(2, 46) : suggestedTopics.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13.5, color: t.sub }}>Suggestions will appear as you explore FocusGram.</p>
          ) : (
            <div className="search-suggested-grid">
              {suggestedTopics.map((item) => (
                <button key={item.title} type="button" onClick={() => handleSelectQuery(item.title)} className="search-suggested-chip"
                  style={{ border: `1px solid ${t.border}`, background: t.isDark ? 'rgba(255,255,255,0.03)' : '#FFFFFF', color: t.text }}>
                  <span style={{ width: 30, height: 30, borderRadius: 9, background: t.purpleTint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Code size={15} color={t.purple} aria-hidden />
                  </span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <aside aria-label="Popular mentors" className="search-mentors-aside" style={sectionCard}>
        {sectionHead(Users, 'rgba(79,70,229,0.1)', '#4F46E5', 'Popular mentors', 'Learn from the experts in the community', seeAll('Mentors'))}
        {mentorsLoading ? (
          <div className="search-mentor-grid" aria-hidden>
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="search-skeleton" style={{ height: 190 }} />)}
          </div>
        ) : mentors.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13.5, color: t.sub }}>{mentorsError ? 'Mentors could not be loaded right now.' : 'No mentors to suggest yet.'}</p>
        ) : (
          <div className="search-mentor-grid">{mentors.slice(0, 16).map(renderMentorCard)}</div>
        )}
      </aside>
    </div>
  );

  // Filter sections by tab when query is active
  const renderSearchResultsContent = () => {
    if (loading) {
      return (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div style={{
            width: 34, height: 34, borderRadius: '50%',
            border: `3px solid ${t.purple}33`, borderTopColor: t.purple,
            animation: 'spin 0.8s linear infinite'
          }} />
        </div>
      );
    }

    if (results.sections.length === 0 && !results.topProfileCard) {
      return (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: t.card,
          borderRadius: 20,
          border: `1px solid ${t.cardBorder}`,
          marginTop: 10,
        }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🔍</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: t.text, fontFamily: "'Geist', sans-serif" }}>
            No results found for "{query}"
          </div>
          <div style={{ fontSize: 13, marginTop: 6, color: t.sub, fontFamily: "'Inter', sans-serif" }}>
            Try checking for typos or searching for different topics.
          </div>
        </div>
      );
    }

    if (activeTab === 'All') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Top Match Profile */}
          {results.topProfileCard && (
            <div style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 14px', color: t.text, fontFamily: "'Geist',sans-serif" }}>
                Top Match
              </h3>
              <TopProfileCard profile={results.topProfileCard} onAuthRequired={handleAuthRequired} />
            </div>
          )}

          {/* Video & Shorts Woven Block */}
          {(() => {
            const videoSec = results.sections.find(s => s.type === 'videos' || s.type === 'more_videos');
            const shortsSec = results.sections.find(s => s.type === 'shorts');
            const allVideos = videoSec?.items || [];
            const allShorts = shortsSec?.items || [];
            
            if (allVideos.length === 0 && allShorts.length === 0) return null;
            
            const visibleVideos = allVideos.slice(0, visibleVideoCount);
            
            return (
              <div key="videos-woven" style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
                <VideoDiscoveryBlock 
                  videos={visibleVideos} 
                  shorts={allShorts} 
                  query={query} 
                  onViewAllVideos={() => { selectTab('Posts'); if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  onViewAllShorts={() => { selectTab('Posts'); if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                />
                {visibleVideoCount < allVideos.length ? (
                  <button onClick={() => setVisibleVideoCount(prev => prev + 6)} style={{
                    width: '100%', padding: 12, background: t.purpleTint, color: t.purple,
                    border: 'none', borderRadius: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'Inter',sans-serif",
                    transition: 'opacity 0.2s', marginTop: 16
                  }}>
                    Load more videos
                  </button>
                ) : videoSec?.hasMore ? (
                  <button onClick={() => handleLoadMoreNetwork('videos')} disabled={loadingMore} style={{
                    width: '100%', padding: 12, background: t.purpleTint, color: t.purple,
                    border: 'none', borderRadius: 12, fontWeight: 600, cursor: loadingMore ? 'default' : 'pointer', fontFamily: "'Inter',sans-serif",
                    transition: 'opacity 0.2s', opacity: loadingMore ? 0.6 : 1, marginTop: 16
                  }}>
                    {loadingMore ? 'Loading...' : 'Load more videos'}
                  </button>
                ) : null}
              </div>
            );
          })()}

          {/* Other Dynamic Sections (People, Articles, Notes, Posts) */}
          {results.sections.filter(s => s.type !== 'videos' && s.type !== 'shorts' && s.type !== 'more_videos').map((sec, i) => {
            if (!sec.items || sec.items.length === 0) return null;

            const sectionTitles = {
              'people': 'People',
              'articles': 'Articles',
              'notes': 'Material',
              'posts': 'Posts'
            };
            const displayTitle = sectionTitles[sec.type] || sec.type;

            const handleViewAll = () => {
              const targetTab = sec.type === 'people'
                ? 'People'
                : (sec.type === 'articles'
                    ? 'Articles'
                    : (sec.type === 'notes' ? 'Notes' : (sec.type === 'posts' ? 'Posts' : 'All')));
              selectTab(targetTab);
              if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
            };

            const renderLoadMoreBtn = () => {
              if (!sec.hasMore) return null;
              return (
                <button onClick={() => handleLoadMoreNetwork(sec.type)} disabled={loadingMore} style={{
                  width: '100%', padding: 12, background: t.purpleTint, color: t.purple,
                  border: 'none', borderRadius: 12, fontWeight: 600, cursor: loadingMore ? 'default' : 'pointer', fontFamily: "'Inter',sans-serif",
                  transition: 'opacity 0.2s', opacity: loadingMore ? 0.6 : 1, marginTop: 16
                }}>
                  {loadingMore ? 'Loading...' : `Load more ${displayTitle.toLowerCase()}`}
                </button>
              );
            };

            if (sec.type === 'people') {
              return (
                <div key={i} style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 6px #10B981' }} />
                      <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: t.text, fontFamily: "'Geist',sans-serif" }}>{displayTitle}</h3>
                    </div>
                    <span 
                      onClick={handleViewAll}
                      style={{ fontSize: 12, fontWeight: 600, color: t.purple, cursor: 'pointer', fontFamily: "'Inter',sans-serif" }}
                    >
                      View all
                    </span>
                  </div>
                  <div className="hide-scrollbar" style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 10, scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}>
                    {sec.items.map(person => <PeopleCard key={person.id} person={person} onAuthRequired={handleAuthRequired} />)}
                  </div>
                  {renderLoadMoreBtn()}
                </div>
              );
            }

            if (sec.type === 'notes') {
              return (
                <div key={i} style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#0EA5E9', boxShadow: '0 0 6px #0EA5E9' }} />
                      <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: t.text, fontFamily: "'Geist',sans-serif" }}>{displayTitle}</h3>
                    </div>
                    <span 
                      onClick={handleViewAll}
                      style={{ fontSize: 12, fontWeight: 600, color: t.purple, cursor: 'pointer', fontFamily: "'Inter',sans-serif" }}
                    >
                      View all
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
                    {sec.items.map(note => <NoteCard key={note.id} note={note} />)}
                  </div>
                  {renderLoadMoreBtn()}
                </div>
              );
            }

            if (sec.type === 'articles' || sec.type === 'posts') {
              return (
                <div key={i} style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#F59E0B', boxShadow: '0 0 6px #F59E0B' }} />
                      <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: t.text, fontFamily: "'Geist',sans-serif" }}>{displayTitle}</h3>
                    </div>
                    <span 
                      onClick={handleViewAll}
                      style={{ fontSize: 12, fontWeight: 600, color: t.purple, cursor: 'pointer', fontFamily: "'Inter',sans-serif" }}
                    >
                      View all
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: sec.type === 'posts' ? 14 : 4 }}>
                    {sec.items.map(entry => (
                      sec.type === 'posts'
                        ? <PostCard key={entry.id} post={entry} refSource="search" />
                        : <ArticleSearchCard key={entry.id} article={entry} t={t} />
                    ))}
                  </div>
                  {renderLoadMoreBtn()}
                </div>
              );
            }

            return null;
          })}
        </div>
      );
    }

    // Specific Tabs Rendering
    const typeMap = { 'Posts': 'posts', 'People': 'people', 'Mentors': 'people', 'Articles': 'articles', 'Notes': 'notes', 'QuickBites': 'shorts', 'DeepBites': 'videos' };
    const tabType = typeMap[activeTab];
    const section = results.sections.find(s => (
      s.type === tabType ||
      (tabType === 'posts' && (s.type === 'videos' || s.type === 'more_videos' || s.type === 'shorts')) ||
      (tabType === 'videos' && s.type === 'more_videos')
    ));
    
    if (!section || !section.items || section.items.length === 0) {
      return (
        <div style={{
          textAlign: 'center',
          padding: '50px 20px',
          background: t.card,
          borderRadius: 20,
          border: `1px solid ${t.cardBorder}`,
          color: t.muted,
          fontFamily: "'Inter', sans-serif",
          fontSize: 14,
        }}>
          No {activeTab.toLowerCase()} found for "{query}".
        </div>
      );
    }

    const renderLoadMoreBtn = () => {
      if (!section.hasMore) return null;
      return (
        <button onClick={() => handleLoadMoreNetwork(section.type)} disabled={loadingMore} style={{
          width: '100%', padding: 12, background: t.purpleTint, color: t.purple,
          border: 'none', borderRadius: 12, fontWeight: 600, cursor: loadingMore ? 'default' : 'pointer', fontFamily: "'Inter',sans-serif",
          transition: 'opacity 0.2s', opacity: loadingMore ? 0.6 : 1, marginTop: 16
        }}>
          {loadingMore ? 'Loading...' : `Load more ${activeTab.toLowerCase()}`}
        </button>
      );
    };

    if (activeTab === 'QuickBites' || activeTab === 'DeepBites') {
      const isQuick = activeTab === 'QuickBites';
      return (
        <div style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px', color: t.text, fontFamily: "'Geist',sans-serif", display: 'flex', alignItems: 'center', gap: 9 }}>
            <OfficialTypeIcon type={isQuick ? 'quick' : 'deep'} size={24} /> {isQuick ? 'Quick Bites' : 'Deep Bites'}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: isQuick ? 'repeat(auto-fill, minmax(150px, 1fr))' : 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
            {section.items.map((item, i) => isQuick
              ? <ShortCard key={item.id} v={item} i={i} fluid onClick={() => navigate(`/shorts/${item.id}`)} />
              : <VideoCard key={item.id} video={item} />)}
          </div>
          {renderLoadMoreBtn()}
        </div>
      );
    }

    if (activeTab === 'Posts') {
      const postsSec = results.sections.find(s => s.type === 'posts');
      const videosSec = results.sections.find(s => s.type === 'videos' || s.type === 'more_videos');
      const allPosts = postsSec?.items || [];
      const allVideos = videosSec?.items || [];
      const visibleVideos = allVideos.slice(0, visibleVideoCount);
      const shortsSec = results.sections.find(s => s.type === 'shorts');
      const allShorts = shortsSec?.items || [];

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {allPosts.length > 0 && (
            <div style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px', color: t.text, fontFamily: "'Geist',sans-serif" }}>
                Posts
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {allPosts.map(post => (
                  <PostCard key={post.id} post={post} refSource="search" />
                ))}
              </div>
            </div>
          )}
          {(allVideos.length > 0 || allShorts.length > 0) && (
            <div style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
              <VideoDiscoveryBlock videos={visibleVideos} shorts={allShorts} query={query} />
              {visibleVideoCount < allVideos.length ? (
                <button onClick={() => setVisibleVideoCount(prev => prev + 6)} style={{
                  width: '100%', padding: 12, background: t.purpleTint, color: t.purple,
                  border: 'none', borderRadius: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'Inter',sans-serif",
                  transition: 'opacity 0.2s', marginTop: 16
                }}>
                  Load more
                </button>
              ) : renderLoadMoreBtn()}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'People' || activeTab === 'Mentors') {
      return (
        <div style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
            {section.items.map(person => <PeopleCard key={person.id} person={person} onAuthRequired={handleAuthRequired} />)}
          </div>
          {renderLoadMoreBtn()}
        </div>
      );
    }

    if (activeTab === 'Notes') {
      return (
        <div style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
            {section.items.map(note => <NoteCard key={note.id} note={note} />)}
          </div>
          {renderLoadMoreBtn()}
        </div>
      );
    }

    if (activeTab === 'Articles') {
      return (
        <div style={{ background: t.card, borderRadius: 20, padding: 18, border: `1px solid ${t.cardBorder}` }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {section.items.map(article => <ArticleSearchCard key={article.id} article={article} t={t} />)}
          </div>
          {renderLoadMoreBtn()}
        </div>
      );
    }

    if (activeTab === 'Topics' || activeTab === 'Tags') {
      return (
        <div style={{ background: t.card, borderRadius: 20, padding: 20, border: `1px solid ${t.cardBorder}` }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px', color: t.text, fontFamily: "'Geist',sans-serif" }}>
            Matching {activeTab}
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {(trendingTopics.length ? trendingTopics.map(topic => topic.title) : suggestedTopics.map(topic => topic.title)).map(tag => (
              <button
                key={tag}
                onClick={() => handleSelectQuery(tag)}
                style={{
                  background: t.isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC',
                  border: `1px solid ${t.border}`,
                  padding: '9px 16px',
                  borderRadius: 9999,
                  color: t.text,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                <Hash size={14} color={t.purple} />
                <span>{tag}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    return null;
  };

  const isQueryActive = query.trim().length >= 2;

  return (
    <div style={{
      minHeight: '100vh',
      background: t.bg,
      color: t.text,
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      padding: '28px clamp(14px, 3vw, 36px) 64px',
      boxSizing: 'border-box',
    }}>
      <Helmet>
        <title>{isQueryActive ? `Search "${query}" | FocusGram` : 'Search & Discover | FocusGram'}</title>
      </Helmet>

      <style>{`
        ${ARTICLE_CARD_CSS}

        @keyframes spin { 100% { transform: rotate(360deg); } }
        
        .hide-scrollbar::-webkit-scrollbar {
          display: none !important;
        }
        .hide-scrollbar {
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }

        .search-inner-container { max-width: 1320px; margin: 0 auto; width: 100%; display: flex; flex-direction: column; }
        .search-discovery-grid { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(340px, 430px); gap: 22px; align-items: start; }
        .search-mentors-aside { position: sticky; top: calc(var(--fg-header-h, 64px) + 148px); max-height: calc(100dvh - var(--fg-header-h, 64px) - 164px); overflow-y: auto; scrollbar-width: thin; }
        .search-mentor-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
        .search-mentor-card { border-radius: 16px; padding: 18px 14px 14px; display: flex; flex-direction: column; align-items: center; text-align: center; min-width: 0; height: 100%; box-sizing: border-box; }
        .search-avatar-ring { width: 60px; height: 60px; border-radius: 50%; padding: 2.5px; background: linear-gradient(135deg,#22C3EE,#8B3DFF,#FF3DA6); display: flex; align-items: center; justify-content: center; margin-bottom: 10px; color: #fff; font-weight: 800; font-size: 22px; overflow: hidden; }
        .search-avatar-ring img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; }
        .search-mentor-bio { font-size: 12px; line-height: 1.45; margin: 6px 0 14px; min-height: 35px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .search-suggested-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .search-suggested-chip { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 14px; cursor: pointer; font-size: 13.5px; font-weight: 600; min-height: 52px; text-align: left; min-width: 0; }
        .search-topic-row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 8px; background: transparent; border: none; cursor: pointer; border-radius: 12px; min-height: 64px; box-sizing: border-box; }
        .search-topic-row:hover, .search-suggested-chip:hover { background: rgba(79,70,229,0.05); }
        .search-skeleton { border-radius: 14px; background: linear-gradient(90deg, rgba(148,163,184,0.14), rgba(148,163,184,0.28), rgba(148,163,184,0.14)); background-size: 200% 100%; animation: searchShimmer 1.4s infinite; }
        @keyframes searchShimmer { to { background-position: -200% 0; } }
        .search-inner-container button:focus-visible, .search-inner-container input:focus-visible { outline: 2px solid #4F46E5; outline-offset: 2px; }
        @media (max-width: 1023px) {
          .search-discovery-grid { grid-template-columns: minmax(0, 1fr); }
          .search-mentors-aside { position: static; max-height: none; overflow: visible; }
          .search-suggested-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 480px) {
          .search-suggested-grid { grid-template-columns: minmax(0, 1fr); }
          .search-mentor-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .search-shortcut-badge { display: none !important; }
        }
        /* Sticky controls: search bar + pills stick just below the fixed
           main header (64px desktop / 58px mobile via --fg-header-h) and
           stay visible while results scroll underneath. */
        .search-sticky-controls { position: sticky; top: var(--fg-header-h, 64px); z-index: 90; background: color-mix(in srgb, ${t.bg} 92%, transparent); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); padding: 14px 0 2px; margin-top: -14px; }
        .search-pills-wrap { position: relative; margin-bottom: 18px; }
        .search-pills-row { display: flex; align-items: center; gap: 8px; overflow-x: auto; padding: 2px; -webkit-overflow-scrolling: touch; overscroll-behavior-x: contain; }
        @media (max-width: 1100px) {
          .search-pills-wrap::before, .search-pills-wrap::after { content: ''; position: absolute; top: 0; bottom: 0; width: 28px; z-index: 1; pointer-events: none; }
          .search-pills-wrap::before { left: 0; background: linear-gradient(90deg, ${t.bg}, transparent); }
          .search-pills-wrap::after { right: 0; background: linear-gradient(270deg, ${t.bg}, transparent); }
        }
        @media (prefers-reduced-motion: reduce) { .search-skeleton { animation: none; } }
        /* Wider desktop: page fills properly, mentors 2 -> 3 -> 4 columns */
        @media (min-width: 1600px) {
          .search-inner-container { max-width: 1560px; }
          .search-discovery-grid { grid-template-columns: minmax(0, 1.45fr) minmax(560px, 680px); }
          .search-mentor-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (min-width: 2100px) {
          .search-inner-container { max-width: 1920px; }
          .search-discovery-grid { grid-template-columns: minmax(0, 1.35fr) minmax(760px, 920px); }
          .search-mentor-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        /* One clear button only: hide native search cancel (double x bug) */
        .search-main-input::-webkit-search-cancel-button, .search-main-input::-webkit-search-decoration { -webkit-appearance: none; appearance: none; display: none; }
        .search-suggest-dropdown { position: absolute; top: calc(100% + 8px); left: 0; right: 0; z-index: 95; border-radius: 18px; overflow-y: auto; max-height: min(70dvh, 560px); padding: 8px; box-sizing: border-box; }
        .search-suggest-row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 8px 12px; border: none; background: transparent; cursor: pointer; border-radius: 12px; text-align: left; box-sizing: border-box; min-width: 0; }
        .search-suggest-row[aria-selected="true"] { background: rgba(79,70,229,0.08); }
        .search-suggest-thumb { position: relative; width: 112px; aspect-ratio: 16/9; border-radius: 10px; overflow: hidden; flex-shrink: 0; background: linear-gradient(145deg,#1a1060,#0a0830); }
        .search-suggest-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .search-suggest-title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        @media (max-width: 480px) { .search-suggest-thumb { width: 88px; } }
      `}</style>

      <div className="search-inner-container">
        <div className="search-sticky-controls">
        {/* 1. SEARCH BAR — TOP PRIORITY (sticky below header) */}
        <form ref={searchWrapRef} onSubmit={(e) => { closeSuggest(); handleSearchSubmit(e); }} style={{ position: 'relative', width: '100%', marginBottom: 12 }}>
          <Search
            size={19}
            style={{
              position: 'absolute',
              left: 18,
              top: '50%',
              transform: 'translateY(-50%)',
              color: isFocused ? t.purple : t.sub,
              pointerEvents: 'none',
              transition: 'color 0.2s ease',
            }}
          />
          <input
            ref={searchInputRef}
            className="search-main-input"
            type="search"
            role="combobox"
            aria-expanded={suggestOpen}
            aria-controls="search-suggestions-listbox"
            aria-activedescendant={highlight >= 0 ? `search-suggest-${highlight}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            onKeyDown={onSearchKeyDown}
            aria-label="Search in FocusGram"
            value={inputVal}
            onChange={e => setInputVal(clampInput(e.target.value, INPUT_LIMITS.searchQuery))}
            maxLength={INPUT_LIMITS.searchQuery}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Search in FocusGram..."
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '15px 150px 15px 50px',
              borderRadius: 9999,
              background: t.card,
              border: `1.5px solid ${isFocused ? t.purple : t.border}`,
              outline: 'none',
              fontSize: '15px',
              fontWeight: 500,
              color: t.text,
              fontFamily: "'Inter', sans-serif",
              boxShadow: isFocused
                ? '0 0 0 3.5px rgba(122, 0, 255, 0.12), 0 8px 24px rgba(122, 0, 255, 0.06)'
                : t.shadowSm,
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />

          <div style={{
            position: 'absolute',
            right: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}>
            {inputVal.trim().length > 0 && (
              <button
                type="button"
                aria-label="Clear search input"
                onClick={() => {
                  setInputVal('');
                  setQuery('');
                  navigate('/search');
                }}
                style={{
                  background: t.isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9',
                  border: 'none',
                  borderRadius: '50%',
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: t.sub,
                  transition: 'all 0.15s ease',
                }}
              >
                <X size={15} />
              </button>
            )}

            <button
              type="button"
              aria-label="Search filters"
              onClick={() => setShowFilters(prev => !prev)}
              style={{
                background: showFilters ? t.purpleTint : 'transparent',
                border: 'none',
                borderRadius: '50%',
                width: 34,
                height: 34,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: showFilters ? t.purple : t.sub,
                transition: 'all 0.15s ease',
              }}
            >
              <SlidersHorizontal size={18} />
            </button>
            <kbd className="search-shortcut-badge" aria-hidden style={{ fontSize: 11.5, fontWeight: 600, color: t.sub, background: t.isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9', border: `1px solid ${t.border}`, borderRadius: 7, padding: '3px 7px', fontFamily: "'Inter', sans-serif", whiteSpace: 'nowrap' }}>
              {shortcutLabel(typeof navigator !== 'undefined' ? navigator.platform : '')}
            </kbd>
          </div>

          {suggestOpen && inputVal.trim().length >= 1 && (
            <div id="search-suggestions-listbox" role="listbox" aria-label="Search suggestions" className="search-suggest-dropdown"
              style={{ background: t.card, border: `1px solid ${t.cardBorder}`, boxShadow: t.shadowMd }}>
              {suggestLoading && suggestItems.length === 0 && (
                <div aria-hidden style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 4 }}>
                  {Array.from({ length: 4 }).map((_, i) => <div key={i} className="search-skeleton" style={{ height: 40 }} />)}
                </div>
              )}
              {suggestData.suggestions.map((sug, i) => (
                <button key={`sug-${sug.text}`} id={`search-suggest-${i}`} type="button" role="option" aria-selected={highlight === i}
                  className="search-suggest-row" onMouseEnter={() => setHighlight(i)} onClick={() => pickSuggestion(sug.text)}
                  style={{ color: t.text, fontSize: 14.5, fontFamily: "'Inter', sans-serif" }}>
                  {sug.source === 'recent'
                    ? <History size={17} color={t.sub} aria-hidden style={{ flexShrink: 0 }} />
                    : <Search size={17} color={t.sub} aria-hidden style={{ flexShrink: 0 }} />}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{renderSuggestionText(sug.text)}</span>
                </button>
              ))}
              {suggestData.videos.length > 0 && (
                <div aria-hidden style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: t.sub, padding: '10px 12px 4px', textTransform: 'uppercase' }}>Videos</div>
              )}
              {suggestData.videos.map((vid, vi) => {
                const i = suggestData.suggestions.length + vi;
                return (
                  <button key={`vid-${vid.kind}-${vid.item?.slug || vid.item?.id || vi}`} id={`search-suggest-${i}`} type="button" role="option" aria-selected={highlight === i}
                    className="search-suggest-row" onMouseEnter={() => setHighlight(i)} onClick={() => pickVideo(vid)}
                    style={{ color: t.text, fontFamily: "'Inter', sans-serif", alignItems: 'flex-start' }}>
                    <span className="search-suggest-thumb">
                      {vid.thumbnail
                        ? <img src={vid.thumbnail} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                        : <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.7)' }}><Play size={20} aria-hidden /></span>}
                      {vid.duration && (
                        <span style={{ position: 'absolute', right: 4, bottom: 4, background: 'rgba(0,0,0,0.78)', color: '#fff', fontSize: 10.5, fontWeight: 600, borderRadius: 5, padding: '1px 5px' }}>{vid.duration}</span>
                      )}
                    </span>
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span className="search-suggest-title" style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}>{vid.title}</span>
                      <span style={{ display: 'block', fontSize: 12, color: t.sub, marginTop: 3 }}>
                        {vid.kind === 'shorts' ? 'Quick Bites' : 'Deep Bites'}{vid.creator ? ` · ${vid.creator}` : ''}
                      </span>
                    </span>
                  </button>
                );
              })}
              {!suggestLoading && suggestItems.length === 0 && (
                <p style={{ margin: 0, padding: '12px', fontSize: 13.5, color: t.sub }}>
                  {`No suggestions for "${inputVal.trim()}" yet.`}
                </p>
              )}
            </div>
          )}
        </form>

        {/* 2. FILTER PILLS — 10, one row desktop, scroll + edge fades compact */}
        <div className="search-pills-wrap">
          <div role="tablist" aria-label="Search filters" className="hide-scrollbar search-pills-row">
            {SEARCH_TABS.map(tab => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  ref={(el) => { tabRefs.current[tab.id] = el; }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectTab(tab.id)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 7,
                    padding: '9px 16px', minHeight: 44, borderRadius: 9999,
                    border: isActive ? '1px solid #4F46E5' : `1px solid ${t.border}`,
                    background: isActive ? '#4F46E5' : t.card,
                    color: isActive ? '#FFFFFF' : t.text,
                    fontSize: '13.5px', fontWeight: 600, cursor: 'pointer',
                    whiteSpace: 'nowrap', flexShrink: 0,
                    boxShadow: isActive ? '0 4px 14px rgba(79, 70, 229, 0.3)' : t.shadowSm,
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  {tab.official ? (
                    <span style={{ display: 'inline-flex', padding: 2, borderRadius: 7, background: isActive ? '#FFFFFF' : 'transparent' }}>
                      <OfficialTypeIcon type={tab.official} size={16} />
                    </span>
                  ) : Icon ? <Icon size={16} color={isActive ? '#FFFFFF' : t.sub} aria-hidden /> : null}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Drawer / Popover if toggled */}
        {showFilters && (
          <div style={{
            background: t.card,
            border: `1px solid ${t.cardBorder}`,
            borderRadius: 18,
            padding: '14px 18px',
            marginBottom: 16,
            boxShadow: t.shadowSm,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            animation: 'fadeIn 0.2s ease',
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: t.text }}>Filter Content:</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['All Time', 'This Week', 'Verified Only'].map((f, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 12,
                    padding: '4px 12px',
                    borderRadius: 9999,
                    background: i === 0 ? t.purpleTint : (t.isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9'),
                    color: i === 0 ? t.purple : t.sub,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        )}

        </div>{/* /search-sticky-controls */}

        {/* 3. MAIN CONTENT AREA */}
        {isQueryActive ? (
          <div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}>
              <h1 style={{
                fontSize: 18,
                fontWeight: 700,
                color: t.text,
                margin: 0,
                fontFamily: "'Geist', sans-serif",
              }}>
                Search results for <span style={{ color: t.purple }}>"{query}"</span>
              </h1>
            </div>
            {renderSearchResultsContent()}
          </div>
        ) : activeTab === 'Mentors' ? (
          <section aria-label="Popular mentors" style={sectionCard}>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: t.text, margin: '0 0 16px', fontFamily: "'Geist', sans-serif" }}>Popular mentors</h1>
            {mentorsLoading ? skeletonRows(3, 120) : mentors.length === 0
              ? <p style={{ margin: 0, fontSize: 13.5, color: t.sub }}>No mentors to suggest yet.</p>
              : <div className="search-mentor-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>{mentors.map(renderMentorCard)}</div>}
          </section>
        ) : (
          <>
            <h1 className="search-visually-hidden" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Search and discover</h1>
            {renderDiscoveryDashboard()}
          </>
        )}
      </div>
    </div>
  );
}
