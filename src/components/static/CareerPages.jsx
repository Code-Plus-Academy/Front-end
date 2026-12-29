'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api, { baseApiUrl } from '@/src/api/axios';
import { recordConsivaFormConsent } from '@/src/utils/consivaConsent';
import { useAuth } from '@/src/context/AuthContext';
import {
  ArrowLeft, Briefcase, MapPin, Send, FileText, ShieldCheck, LogIn,
  UserPlus, ChevronDown, ChevronUp, MessageSquare, CheckCircle2, Clock,
  XCircle, AlertCircle, Lock,
} from 'lucide-react';

// Career area (PR #96 preview only) — grid environment the founder liked,
// customised to FocusGram after his 2026-12-25 feedback: gradient navy
// instead of royal blue, softer corners, section-orbit hero art with the
// real logo, copy in FocusGram's voice, clean open-role rows.
// No invented testimonials, CEO video, values, photos or roles: sections
// without real FocusGram content use honest basic-stage copy or are omitted.
// All existing career logic/APIs/flows are preserved from the previous
// app/career pages and CareerPage (StaticGroupA).

const INK = '#1F2430', LINE = '#E8E2F2', PAPER = '#FFFBF4';
const MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';
const GRAD = 'linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)';
const CSS = `
.cg *{box-sizing:border-box}.cg a{text-decoration:none;color:inherit}
.cg-frame{max-width:1440px;margin:0 auto;border-left:1px solid ${LINE};border-right:1px solid ${LINE}}
.cg-gridbg{background-image:linear-gradient(to right,rgba(31,36,48,.075) 1px,transparent 1px),linear-gradient(to bottom,rgba(31,36,48,.04) 1px,transparent 1px);background-size:calc(100%/12) 100%,100% 96px}
.cg-eyebrow{font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7A6AA0}
.cg-h1{font-size:64px;line-height:1.04;letter-spacing:-.03em;font-weight:600;margin:0}
.cg-h2{font-size:34px;letter-spacing:-.02em;font-weight:600;margin:0}
.cg-card{background:#fff;border:1px solid ${LINE};border-radius:18px;padding:28px}
.cg-pill{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border:1px solid ${LINE};border-radius:99px;background:#fff;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;color:${INK}}
.cg-pill[aria-pressed="true"]{background:${GRAD};color:#fff;border-color:transparent}
.cg-chip{display:inline-block;padding:5px 12px;border:1px solid ${LINE};border-radius:99px;font-size:12.5px;background:#fff;margin:0 6px 6px 0}
.cg-input,.cg-select{width:100%;padding:14px 18px;border:1px solid ${LINE};border-radius:14px;font-size:16px;background:#fff;color:${INK};font-family:inherit}
.cg-select{appearance:none;-webkit-appearance:none;padding-right:44px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236D28D9' stroke-width='2.4'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 16px center;cursor:pointer}
.cg-input:focus,.cg-select:focus{outline:2px solid #8B3DFF;outline-offset:1px;border-color:#8B3DFF}
.cg-label{display:block;font-family:${MONO};font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#555;margin-bottom:8px}
.cg-btn{display:inline-flex;align-items:center;gap:8px;padding:15px 30px;border-radius:16px;background:${GRAD};color:#fff!important;font-weight:700;border:0;cursor:pointer;font-size:16px;font-family:inherit}
.cg-btn:disabled{opacity:.6;cursor:not-allowed}
.cg-btn-ghost{display:inline-flex;align-items:center;gap:8px;padding:15px 30px;border-radius:16px;border:1px solid ${LINE};background:#fff;font-weight:700;color:#6D28D9!important;cursor:pointer;font-family:inherit;font-size:16px}
.cg-wordmark-svg{height:clamp(20px,2vw,24px);width:auto;display:block;flex-shrink:0}
.cg-footlink{display:block;padding:7px 0;font-size:15px;color:#333;transition:all .15s}.cg-footlink:hover{color:#6D28D9;transform:translateX(4px)}
.cg-footer-mobile{display:none}
.cg-acc{border-bottom:1px solid ${LINE}}.cg-acc>button{width:100%;display:flex;justify-content:space-between;gap:16px;padding:20px 4px;background:none;border:0;font:inherit;font-weight:700;cursor:pointer;text-align:left;color:${INK}}
/* Polygon career: cut-corner blue block + stepped top edge */
.cg-blue{background:radial-gradient(720px 420px at 10% -12%,rgba(34,195,238,.34),transparent 60%),radial-gradient(720px 460px at 94% 114%,rgba(255,61,166,.28),transparent 60%),linear-gradient(155deg,#131A4A,#1B1050 52%,#2A0A4A);color:#fff;border-radius:36px;position:relative;overflow:hidden}
.cg-blue::after{content:'';position:absolute;inset:0;background-image:linear-gradient(to right,rgba(255,255,255,.055) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.04) 1px,transparent 1px);background-size:96px 100%,100% 96px;pointer-events:none}
.cg-blue>*{position:relative;z-index:1}
.cg-blue .cg-eyebrow{color:#9FD8FF}
.cg-play{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:15px;background:${GRAD};flex:none;box-shadow:0 14px 34px rgba(139,61,255,.4)}
.cg-play::before{content:'';width:0;height:0;border-top:8px solid transparent;border-bottom:8px solid transparent;border-left:13px solid #fff;margin-left:3px}
.cg-sect{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:99px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.28);font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#EAF2FF}
.cg-sect i{width:7px;height:7px;border-radius:50%;background:${GRAD};flex:none}
.cg-numrow{display:grid;grid-template-columns:64px 1fr 1.2fr;gap:20px;padding:26px 0;border-top:1px solid rgba(255,255,255,.28);align-items:baseline}
.cg-numrow:first-of-type{border-top:0}
.cg-role{display:grid;grid-template-columns:1fr auto;gap:8px 24px;padding:28px 4px;border-top:1px solid ${LINE};align-items:baseline;transition:all .15s}
a.cg-role:hover,.cg-role:hover{background:#fff;border-radius:20px;padding-left:18px;padding-right:18px;box-shadow:inset 4px 0 0 #8B3DFF}
.cg-role-loc{font-family:${MONO};font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#555;text-align:right;white-space:nowrap}
.cg-hero{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center}
.cg-hero-art{border-radius:32px;background:radial-gradient(520px 340px at 88% -14%,rgba(34,195,238,.42),transparent 60%),radial-gradient(520px 380px at 4% 116%,rgba(255,61,166,.36),transparent 60%),linear-gradient(155deg,#131A4A,#1B1050 55%,#2A0A4A);color:#fff;padding:44px;min-height:340px;display:flex;flex-direction:column;justify-content:flex-end;gap:16px;position:relative;overflow:hidden}
.cg-hero-art::after{content:'';position:absolute;inset:0;background-image:linear-gradient(to right,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.045) 1px,transparent 1px);background-size:72px 100%,100% 72px;pointer-events:none}
.cg-hero-art>*{position:relative;z-index:1}
.cg-dash{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:24px;align-items:start}
.cg-msg{max-width:78%;width:fit-content;padding:12px 16px;border-radius:16px;margin-bottom:12px;line-height:1.55}
@media(max-width:1023px){.cg-footer-cols{grid-template-columns:repeat(3,1fr)!important}.cg-footer-top{grid-template-columns:1fr!important}.cg-dash{grid-template-columns:1fr}}
@media(max-width:900px){.cg-blue{padding:56px 26px 48px!important;border-radius:28px}.cg-hero-art{padding:30px 26px;border-radius:26px}.cg-h1{font-size:40px}.cg-h2{font-size:28px}.cg-pad{padding-left:20px!important;padding-right:20px!important}.cg-nav{display:none!important}.cg-hero{grid-template-columns:1fr}.cg-hero-art{min-height:220px;padding:28px}.cg-numrow{grid-template-columns:44px 1fr}.cg-numrow p:last-child{grid-column:2}.cg-role{grid-template-columns:1fr}.cg-role-loc{text-align:left}}
@media(max-width:640px){.cg-footer-cols{display:none!important}.cg-footer-mobile{display:block}.cg-card{padding:22px}}
`;

const FOOT_COLS = [
  ['Product', [['Feed', '/feed'], ['Explore', '/explore'], ['Quick Bites', '/shorts'], ['Deep Bites', '/videos'], ['Material', '/notes'], ['Articles', '/articles']]],
  ['Explore', [['Material library', '/notes'], ['Explore topics', '/explore'], ['Search', '/search'], ['Community', '/network'], ['FAQ', '/faq']]],
  ['Create / Studio', [['Creator Studio', '/creator'], ['Share your material', '/register'], ['Download the app', '/download'], ['Start free', '/register']]],
  ['Learn & Support', [['Help Centre', '/help'], ['FAQ', '/faq'], ['Contact support', '/support'], ['Download help', '/download']]],
  ['Company', [['About FocusGram', '/about'], ['Builders', '/builders'], ['Career', '/career'], ['Instagram — @_focusgram', 'https://www.instagram.com/_focusgram'], ['Download', '/download']]],
  ['Legal', [['Legal hub', '/legal'], ['Terms', '/terms'], ['Privacy', '/privacy'], ['Cookie policy', '/cookie-policy'], ['Copyright', '/copyright-policy'], ['Grievance Officer', '/legal/grievance-officer']]],
];

function SiteFooter() {
  const [open, setOpen] = useState(0);
  return (
    <footer style={{ background: '#fff', borderTop: `1px solid ${LINE}` }}>
      <div className="cg-gridbg" style={{ backgroundColor: '#fff' }}>
        <div className="cg-footer-top" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', borderBottom: `1px solid ${LINE}` }}>
          <div className="cg-pad" style={{ padding: '64px 48px' }}>
            <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}><img src="/focusgram_logo.webp" alt="" width={38} height={38} style={{ borderRadius: 11 }} /><img src="/focusgram-logo.svg" alt="FocusGram" className="cg-wordmark-svg" loading="lazy" /></a>
            <p style={{ fontSize: 16, lineHeight: 1.65, color: '#333', maxWidth: 380, marginTop: 20 }}>Not Just Social. Social with Focus. Built for everyone who came to grow — posts, material and people pointing the same way.</p>
            <p style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a href="https://www.instagram.com/_focusgram" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 20px', border: `1px solid ${LINE}`, borderRadius: 99, fontFamily: MONO, fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', background: '#fff' }}>Instagram — @_focusgram</a>
              <a href="/download" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 20px', border: `1px solid ${LINE}`, borderRadius: 99, fontFamily: MONO, fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', background: '#fff' }}>Get the app</a>
            </p>
          </div>
          <div className="cg-pad" style={{ padding: '64px 48px', borderLeft: `1px solid ${LINE}` }}>
            <p className="cg-eyebrow">Start today</p>
            <p style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-.02em', margin: '16px 0 0' }}>Your next scroll can point somewhere.</p>
            <form action="/register" method="get" style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
              <input type="email" name="email" placeholder="Your email" aria-label="Your email" style={{ flex: '1 1 220px', height: 54, padding: '0 20px', border: `1px solid ${LINE}`, borderRadius: 16, fontSize: 16, background: '#fff', color: INK }} />
              <button type="submit" style={{ height: 54, cursor: 'pointer', padding: '0 28px', border: 0, borderRadius: 16, background: GRAD, color: '#fff', fontWeight: 700 }}>Start free</button>
            </form>
            <p style={{ fontSize: 13, color: '#666', marginTop: 14 }}>Free to start. Your content stays yours.</p>
          </div>
        </div>
        <div className="cg-footer-cols" style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', borderBottom: `1px solid ${LINE}` }}>
          {FOOT_COLS.map(([title, links], i) => (
            <nav key={title} aria-label={title} style={{ padding: '48px 28px 56px', borderLeft: i ? `1px solid ${LINE}` : 'none' }}>
              <p className="cg-eyebrow">{title}</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '20px 0 0' }}>{links.map(([l, h]) => (<li key={l + h}><a className="cg-footlink" href={h}>{l}</a></li>))}</ul>
            </nav>
          ))}
        </div>
        <div className="cg-footer-mobile">
          {FOOT_COLS.map(([title, links], i) => (
            <div key={title} className="cg-acc">
              <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} style={{ padding: '20px 24px' }}>{title}<span aria-hidden>{open === i ? '−' : '+'}</span></button>
              {open === i && <ul style={{ listStyle: 'none', padding: '0 24px 20px', margin: 0 }}>{links.map(([l, h]) => (<li key={l + h}><a className="cg-footlink" href={h} style={{ fontSize: 16, padding: '10px 0' }}>{l}</a></li>))}</ul>}
            </div>
          ))}
        </div>
        <div className="cg-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', padding: '24px 48px', fontFamily: MONO, fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', color: '#555' }}>
          <span>© {new Date().getFullYear()} FocusGram</span><span>FOCUS · BUILD · CONNECT</span>
          <span><a href="/legal">Legal</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/terms">Terms</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/privacy">Privacy</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/cookie-policy">Cookies</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/help">Help</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/support">Support</a></span>
        </div>
      </div>
    </footer>
  );
}

const NAV = [['About', '/about'], ['Builders', '/builders'], ['Contributors', '/contributors'], ['Collaborate', '/partners'], ['Resources', '/resources'], ['Career', '/career']];
export function CareerShell({ children }) {
  return (
    <div className="cg" style={{ background: PAPER, color: INK, fontFamily: 'Inter,system-ui,sans-serif' }}>
      <style>{CSS}</style>
      <div className="cg-frame">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 64, padding: '0 24px', borderBottom: `1px solid ${LINE}`, background: '#fff' }}>
          <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}><img src="/focusgram_logo.webp" alt="" width={34} height={34} style={{ borderRadius: 10 }} /><img src="/focusgram-logo.svg" alt="FocusGram" className="cg-wordmark-svg" loading="eager" /></a>
          <nav className="cg-nav" style={{ display: 'flex', gap: 24, fontFamily: MONO, fontSize: 12, letterSpacing: '.14em', textTransform: 'uppercase' }}>
            {NAV.map(([l, h]) => <a key={h} href={h}>{l}</a>)}
          </nav>
        </header>
        {children}
        <SiteFooter />
      </div>
    </div>
  );
}
export function CareerSection({ children, style }) {
  return <section className="cg-pad" style={{ padding: '56px 64px', ...style }}>{children}</section>;
}
function BackLink({ href = '/career', label = 'Back to all roles' }) {
  return (
    <p style={{ margin: '0 0 28px' }}>
      <a href={href} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#6D28D9', fontSize: 15 }}>
        <ArrowLeft size={16} /> {label}
      </a>
    </p>
  );
}

const FG_SECTIONS = ['Feed', 'Explore', 'Quick Bites', 'Deep Bites', 'Material', 'Articles', 'Network'];
function HeroArt({ eyebrow, title, body, children }) {
  return (
    <div className="cg-hero-art">
      <p style={{ display: 'flex', alignItems: 'center', gap: 14, margin: 0 }}>
        <span className="cg-play" aria-hidden />
        <span className="cg-eyebrow" style={{ color: '#9FD8FF' }}>{eyebrow}</span>
      </p>
      <p style={{ fontSize: 30, fontWeight: 600, letterSpacing: '-.02em', lineHeight: 1.22, margin: 0 }}>{title}</p>
      {body && <p style={{ fontSize: 15.5, lineHeight: 1.65, margin: 0, color: '#DCE9FF' }}>{body}</p>}
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: 0 }}>
        {FG_SECTIONS.map((label) => <span key={label} className="cg-sect"><i />{label}</span>)}
      </p>
      {children}
    </div>
  );
}

const STATUS_INT_MAP = { 0: 'draft', 1: 'draft', 2: 'upcoming', 3: 'open', 4: 'closed' };
const normalizeStr = (val, fallback = '') => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return STATUS_INT_MAP[val] || String(val);
  if (typeof val === 'object') return val.name || val.value || val.label || val.status || fallback;
  return String(val);
};
const safeStatus = (val, fallback = 'open') => normalizeStr(val, fallback).toLowerCase().trim() || fallback;
const asList = (v) => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);

/* ---------------- Career list (/career) ----------------
   Polygon career hero + blue block + numbered rows + open-role rows.
   Employee/CEO/values/photo sections omitted — FocusGram has no such
   content to show honestly yet; blue block carries basic-stage truth and
   the numbered rows describe the real application process instead. */
const extractSkills = (pos) => {
  if (Array.isArray(pos.skills) && pos.skills.length > 0) return pos.skills.slice(0, 4);
  if (typeof pos.skills === 'string' && pos.skills.trim()) return pos.skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4);
  return [];
};

export function CareerListPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('POSITIONS');
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterType, setFilterType] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [myApplications, setMyApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [appStatusFilter, setAppStatusFilter] = useState('ALL');
  const [savedPositionIds, setSavedPositionIds] = useState(() => {
    if (typeof window !== 'undefined') {
      try { return JSON.parse(localStorage.getItem('cpa_saved_positions') || '[]'); } catch { return []; }
    }
    return [];
  });

  const fetchPositions = async () => {
    try {
      setLoading(true); setError(null);
      const res = await api.get('/career/positions');
      setPositions(res.data?.positions || []);
    } catch (err) {
      if (err.response?.status === 404) setPositions([]);
      else { console.warn('Backend positions endpoint error:', err.message); setError('Unable to load positions right now. Please try again.'); setPositions([]); }
    } finally { setLoading(false); }
  };
  useEffect(() => { fetchPositions(); }, []);
  useEffect(() => {
    if (!user) return;
    setAppsLoading(true);
    api.get('/career/my-applications', { params: { candidate_id: user.id, email: user.email } })
      .then((res) => setMyApplications(res.data?.applications || []))
      .catch((err) => console.warn('Failed fetching candidate applications:', err.message))
      .finally(() => setAppsLoading(false));
  }, [user]);

  const toggleSavePosition = (posId, e) => {
    e.preventDefault(); e.stopPropagation();
    const updated = savedPositionIds.includes(posId)
      ? savedPositionIds.filter((id) => id !== posId) : [...savedPositionIds, posId];
    setSavedPositionIds(updated);
    if (typeof window !== 'undefined') localStorage.setItem('cpa_saved_positions', JSON.stringify(updated));
  };

  const filteredPositions = useMemo(() => positions.filter((p) => {
    const pStatus = safeStatus(p.status, 'open');
    if (pStatus === 'draft') return false;
    const matchesStatus = statusFilter === 'ALL' ? true
      : statusFilter === 'open' ? pStatus === 'open'
      : statusFilter === 'upcoming' ? pStatus === 'upcoming'
      : ['closed', 'archived'].includes(pStatus);
    const pType = (p.type || '').toUpperCase();
    const matchesType = filterType === 'ALL' ? true
      : filterType === 'INTERN' ? pType.includes('INTERN')
      : filterType === 'FULLTIME' ? pType.includes('FULL') || pType.includes('CORE')
      : pType.includes('CONTRACT') || pType.includes('PART');
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || (p.title || '').toLowerCase().includes(q)
      || (p.department || '').toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q);
    return matchesStatus && matchesType && matchesSearch;
  }), [positions, statusFilter, filterType, searchQuery]);
  const savedPositions = positions.filter((p) => savedPositionIds.includes(p.id));
  const filteredMyApplications = myApplications.filter((app) => {
    if (appStatusFilter === 'ALL') return true;
    if (appStatusFilter === 'OFFER') return app.status === 'approved' || app.offer_status === 'sent';
    if (appStatusFilter === 'CERTIFICATE') return (app.documents || []).some((d) => d.document_type === 'certificate');
    if (appStatusFilter === 'ACTIVE') return ['applied', 'screening', 'interview'].includes(app.status);
    if (appStatusFilter === 'REJECTED') return app.status === 'rejected';
    return true;
  });

  const roleRow = (pos) => {
    const st = safeStatus(pos.status, 'open');
    const isUpcoming = st === 'upcoming';
    const isClosed = st === 'closed' || st === 'archived';
    const hasApplied = myApplications.some((a) => a.position_id === pos.id);
    const isSaved = savedPositionIds.includes(pos.id);
    const skills = extractSkills(pos);
    return (
      <div key={pos.id} className="cg-role">
        <div>
          <p className="cg-eyebrow" style={{ margin: 0 }}>{isUpcoming ? 'Opening Soon' : isClosed ? 'Closed' : 'Open Role'}{pos.department ? ` · ${pos.department}` : ''}</p>
          <h3 style={{ fontSize: 26, letterSpacing: '-.02em', margin: '8px 0 6px', fontWeight: 600 }}>
            <a href={`/career/${pos.id}`}>{pos.title}</a>
          </h3>
          {pos.description && <p style={{ fontSize: 15, lineHeight: 1.65, color: '#444', margin: '0 0 10px', maxWidth: 680 }}>{pos.description}</p>}
          {skills.length > 0 && <p style={{ margin: '0 0 10px' }}>{skills.map((s) => <span key={s} className="cg-chip">{s}</span>)}</p>}
          {hasApplied && <p style={{ fontSize: 14, fontWeight: 700, color: '#6D28D9', margin: '0 0 10px' }}>You have applied for this role</p>}
          <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>
            <a className={isClosed ? 'cg-btn-ghost' : 'cg-btn'} href={`/career/${pos.id}`} style={{ padding: '12px 24px', fontSize: 15 }}>
              {hasApplied ? 'View Application' : isUpcoming ? 'Notify When Open' : isClosed ? 'Role Closed' : 'Apply for Position'}
            </a>
            <button className="cg-pill" aria-pressed={isSaved} onClick={(e) => toggleSavePosition(pos.id, e)}>
              {isSaved ? 'Saved' : 'Save'}
            </button>
          </p>
        </div>
        <p className="cg-role-loc">
          {pos.location || 'Remote'}{pos.type ? <><br />{pos.type}</> : null}
          {pos.experience_level ? <><br />{pos.experience_level}</> : null}
        </p>
      </div>
    );
  };

  return (
    <CareerShell>
      <section className="cg-gridbg cg-pad" style={{ padding: '72px 64px 64px', borderBottom: `1px solid ${LINE}` }}>
        <div className="cg-hero">
          <div>
            <p className="cg-eyebrow">Build with FocusGram</p>
            <h1 className="cg-h1" style={{ marginTop: 16 }}>Help build the feed<br />with direction</h1>
            <p style={{ fontSize: 18, lineHeight: 1.6, maxWidth: 560, marginTop: 20 }}>
              We are building a focused social media platform for everyone. Hiring and internships are at a very basic stage today — when a role is open, it is listed here, and only here.
            </p>
            <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
              <a className="cg-btn" href="#open-roles">See what&apos;s open</a>
              <a className="cg-btn-ghost" href="/builders">Who is building it</a>
            </p>
          </div>
          <HeroArt eyebrow="What you would build"
            title="One feed, seven sections, pointed at growth"
            body="For everyone who came to grow — your work would sit inside the sections people open every day." />
        </div>
      </section>

      <div className="cg-pad" style={{ padding: '0 64px' }}>
        <div className="cg-blue" style={{ padding: '84px 64px 72px' }}>
          <p className="cg-eyebrow">Where we are</p>
          <h2 className="cg-h2" style={{ margin: '14px 0 16px', maxWidth: 640 }}>Early, small, and building in the open</h2>
          <p style={{ fontSize: 17, lineHeight: 1.7, maxWidth: 680, margin: 0, color: '#E4EBFF' }}>
            There is no large hiring machine here yet. Roles open one at a time, applications are read by the people building FocusGram, and your application page keeps the conversation, tasks and documents in one place.
          </p>
          <div style={{ marginTop: 40 }}>
            {[
              ['01', 'Apply in minutes', 'Sign in, add your details and a resume or portfolio link. That is the whole form.'],
              ['02', 'One page for everything', 'Status, messages from the team and any assigned tasks live on your application page.'],
              ['03', 'Papers stay with you', 'Offer letters and certificates, when issued, appear right beside your application.'],
              ['04', 'Nothing open today?', 'Contribute on GitHub, or tell the builders what you would love to work on.'],
            ].map(([n, title, body]) => (
              <div key={n} className="cg-numrow">
                <p style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '.14em', margin: 0, color: '#9FD8FF' }}>{n}</p>
                <p style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>{title}</p>
                <p style={{ fontSize: 15.5, lineHeight: 1.65, margin: 0, color: '#DCE9FF' }}>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <CareerSection style={{ paddingTop: 64 }}>
        <div id="open-roles" style={{ scrollMarginTop: 24 }}>
          <p className="cg-eyebrow">Open now</p>
          <h2 className="cg-h2" style={{ margin: '12px 0 28px' }}>What&apos;s open right now</h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 32 }}>
          {[['POSITIONS', 'Roles'], ['MY_APPLICATIONS', 'My Applications'], ['SAVED', 'Saved Roles']].map(([id, label]) => (
            <button key={id} className="cg-pill" aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>{label}</button>
          ))}
        </div>

        {activeTab === 'POSITIONS' && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'end', marginBottom: 12 }}>
              <div style={{ flex: '1 1 300px' }}>
                <label className="cg-label" htmlFor="cg-c-search">Search roles</label>
                <input id="cg-c-search" className="cg-input" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by role, tech, or dept…" />
              </div>
              <div style={{ flex: '0 1 220px' }}>
                <label className="cg-label" htmlFor="cg-c-type">Filter by type</label>
                <select id="cg-c-type" className="cg-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                  <option value="ALL">All types</option><option value="INTERN">Internship</option>
                  <option value="FULLTIME">Full-time / Core</option><option value="CONTRACT">Contract / Part-time</option>
                </select>
              </div>
              <div style={{ flex: '0 1 220px' }}>
                <label className="cg-label" htmlFor="cg-c-status">Filter by status</label>
                <select id="cg-c-status" className="cg-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">All statuses</option><option value="open">Open</option>
                  <option value="upcoming">Opening soon</option><option value="closed">Closed</option>
                </select>
              </div>
            </div>
            {loading ? <p style={{ fontSize: 16 }}>Loading roles…</p>
              : error ? (
                <div className="cg-card" style={{ maxWidth: 640 }}>
                  <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>Something went wrong</h3>
                  <p style={{ color: '#444', lineHeight: 1.65 }}>{error}</p>
                  <button className="cg-btn" onClick={fetchPositions}>Try Again</button>
                </div>
              ) : filteredPositions.length === 0 ? (
                <div className="cg-card" style={{ maxWidth: 640 }}>
                  <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>No open positions found</h3>
                  <p style={{ color: '#444', lineHeight: 1.65, margin: 0 }}>No roles match the selected filter right now. Check back soon or browse all openings.</p>
                </div>
              ) : <div style={{ borderBottom: `1px solid ${LINE}` }}>{filteredPositions.map(roleRow)}</div>}
          </>
        )}

        {activeTab === 'MY_APPLICATIONS' && (
          !user ? (
            <div className="cg-card" style={{ maxWidth: 640 }}>
              <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>Sign In Required</h3>
              <p style={{ color: '#444', lineHeight: 1.65 }}>Sign in to your Code Plus Academy account to view your application progress, recruiter tasks, offer letters, and certificates.</p>
              <p style={{ marginTop: 18 }}><a className="cg-btn" href="/login?redirectTo=/career">Log In Now</a></p>
            </div>
          ) : appsLoading ? <p style={{ fontSize: 16 }}>Loading your candidate applications...</p>
          : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                {[['ALL', 'All'], ['ACTIVE', 'Active'], ['OFFER', 'Offers'], ['CERTIFICATE', 'Certificates'], ['REJECTED', 'Rejected']].map(([id, label]) => (
                  <button key={id} className="cg-pill" aria-pressed={appStatusFilter === id} onClick={() => setAppStatusFilter(id)}>{label}</button>
                ))}
              </div>
              {filteredMyApplications.length === 0 ? (
                <div className="cg-card" style={{ maxWidth: 640 }}>
                  <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>No applications under this status</h3>
                  <p style={{ color: '#444', lineHeight: 1.65 }}>You haven&apos;t submitted any candidate applications matching this filter.</p>
                  <button className="cg-btn" onClick={() => setActiveTab('POSITIONS')}>Explore Open Roles</button>
                </div>
              ) : (
                <div style={{ borderBottom: `1px solid ${LINE}` }}>
                  {filteredMyApplications.map((app) => (
                    <div key={app.id} className="cg-role">
                      <div>
                        <p className="cg-eyebrow" style={{ margin: 0 }}>{app.status || 'Application'}</p>
                        <h3 style={{ fontSize: 24, margin: '8px 0 6px', fontWeight: 600 }}>{app.position_title || 'Position'}</h3>
                        <p style={{ color: '#555', fontSize: 14, margin: '0 0 12px' }}>
                          {app.position_department} • Applied on {new Date(app.applied_at || app.created_at).toLocaleDateString()}
                        </p>
                        <p style={{ display: 'flex', flexWrap: 'wrap', gap: 14, margin: 0, fontWeight: 700, fontSize: 14.5 }}>
                          <a href={`/career/applications/${app.id}`} style={{ color: '#6D28D9' }}>Recruiter Chat & Tasks →</a>
                          {(app.documents || []).map((d, i) => d.pdf_url || d.url ? (
                            <a key={i} href={d.pdf_url || d.url} target="_blank" rel="noreferrer" style={{ color: '#6D28D9' }}>
                              {d.document_type === 'certificate' ? 'Download Certificate PDF' : 'Download Offer Letter PDF'}
                            </a>
                          ) : null)}
                        </p>
                      </div>
                      <p className="cg-role-loc">{app.status || ''}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )
        )}

        {activeTab === 'SAVED' && (
          savedPositions.length === 0 ? (
            <div className="cg-card" style={{ maxWidth: 640 }}>
              <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>No saved roles</h3>
              <p style={{ color: '#444', lineHeight: 1.65 }}>Save a role from the list and it will wait for you here.</p>
              <button className="cg-btn" onClick={() => setActiveTab('POSITIONS')}>Explore Roles</button>
            </div>
          ) : <div style={{ borderBottom: `1px solid ${LINE}` }}>{savedPositions.map(roleRow)}</div>
        )}

        <div style={{ marginTop: 56 }}>
          <p className="cg-eyebrow">Questions</p>
          <div style={{ marginTop: 16, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 18, padding: '4px 28px' }}>
            {[
              ['Is hiring open right now?', 'Only roles listed above are open. Hiring and internships are at a very basic stage today, so there may be no open role at times — check back here.'],
              ['How do I track my application?', 'Sign in, then open My Applications above to see your application progress, recruiter tasks, offer letters, and certificates.'],
              ['Want to contribute without a role?', 'Explore the project on GitHub and tell us what you would like to work on, or meet the people building FocusGram.'],
            ].map(([q, a], i, arr) => (
              <div key={q} style={{ padding: '20px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${LINE}` }}>
                <p style={{ fontWeight: 700, margin: '0 0 6px' }}>{q}</p>
                <p style={{ color: '#444', lineHeight: 1.65, margin: 0, maxWidth: 760 }}>{a}</p>
              </div>
            ))}
          </div>
          <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
            <a className="cg-btn-ghost" href="https://github.com/Code-Plus-Academy">Contribute on GitHub</a>
            <a className="cg-btn-ghost" href="/builders">Meet the Builders</a>
          </p>
        </div>
      </CareerSection>
    </CareerShell>
  );
}

/* ---------------- Position + apply (/career/[positionId]) ----------------
   Logic preserved; invented fallback description/responsibilities/perks,
   default openings and default "Unpaid" removed — only API fields show. */
function SpecBlock({ title, items, text }) {
  const list = asList(items);
  if (!list.length && !text) return null;
  return (
    <div>
      <h4 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '.04em' }}>{title}</h4>
      {text && <p style={{ fontSize: 15.5, color: '#444', lineHeight: 1.7, margin: 0 }}>{text}</p>}
      {list.length > 0 && (
        <ul style={{ fontSize: 15.5, color: '#444', lineHeight: 1.7, margin: 0, paddingLeft: 20 }}>
          {list.map((r, i) => <li key={i} style={{ marginBottom: 6 }}>{r}</li>)}
        </ul>
      )}
    </div>
  );
}

export function CareerPositionPage() {
  const { positionId } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [position, setPosition] = useState(null);
  const [showSpecs, setShowSpecs] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({ candidateName: '', candidateEmail: '', candidatePhone: '', resumeUrl: '' });
  const [existingApp, setExistingApp] = useState(null);

  useEffect(() => { if (positionId) fetchPositionDetails(); }, [positionId]);
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        candidateName: prev.candidateName || user.display_name || user.name || user.username || '',
        candidateEmail: user.email || prev.candidateEmail || '',
        candidatePhone: prev.candidatePhone || user.phone || '',
      }));
      if (positionId) {
        api.get('/career/my-applications', { params: { candidate_id: user.id, email: user.email } })
          .then((res) => {
            const found = (res.data?.applications || []).find((a) => a.position_id === positionId);
            if (found) setExistingApp(found);
          })
          .catch(() => {});
      }
    }
  }, [user, positionId]);

  const fetchPositionDetails = async () => {
    try {
      setLoading(true); setError(null);
      const res = await api.get(`/career/positions/${positionId}`);
      setPosition(res.data?.position || res.data);
    } catch (err) {
      console.error('Failed to load position:', err);
      setError('Position not found or currently closed.');
      setPosition(null);
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!user) { setFormError('You must be logged in to Code Plus Academy to submit an application.'); return; }
    if (!formData.candidateName.trim() || !formData.candidateEmail.trim() || !formData.resumeUrl.trim()) {
      setFormError('Please complete all required fields.'); return;
    }
    try {
      setSubmitting(true);
      const payload = {
        candidateId: user.id,
        positionId,
        candidateName: formData.candidateName.trim(),
        candidateEmail: formData.candidateEmail.trim(),
        candidatePhone: formData.candidatePhone.trim(),
        resumeUrl: formData.resumeUrl.trim(),
      };
      const res = await api.post('/career/applications', payload);
      void recordConsivaFormConsent({
        formType: 'career_application',
        formLabel: 'Job Application',
        consentText: 'I agree to the terms and conditions.',
        consentGiven: true,
        fieldsDisclosed: ['candidateName', 'candidateEmail', 'candidatePhone', 'resumeUrl'],
      });
      const application = res.data;
      const appId = application.id || application.application_id;
      if (appId) router.push(`/career/applications/${appId}`);
      else setFormError('Application submitted but no ID returned. Please check dashboard.');
    } catch (err) {
      console.error('Application submission failed:', err);
      setFormError(err.response?.data?.error || 'Failed to submit application. Please check your connection.');
    } finally { setSubmitting(false); }
  };

  const st = position ? safeStatus(position.status) : 'open';
  const statusLabel = st === 'open' ? 'Actively Hiring' : st === 'upcoming' ? 'Position Opening Soon' : 'Position Closed';
  const pay = position?.stipend || position?.salary;
  const openings = position?.openings || position?.capacity;
  const hasSpecs = Boolean(position?.responsibilities || position?.requirements || position?.perks);

  return (
    <CareerShell>
      <section className="cg-gridbg cg-pad" style={{ padding: '56px 64px 48px', borderBottom: `1px solid ${LINE}` }}>
        <BackLink />
        {loading ? (
          <><p className="cg-eyebrow">Career</p><h1 className="cg-h1" style={{ marginTop: 16 }}>Loading role…</h1></>
        ) : error || !position ? (
          <>
            <p className="cg-eyebrow">Career</p>
            <h1 className="cg-h1" style={{ marginTop: 16 }}>Position unavailable</h1>
            <p style={{ fontSize: 18, lineHeight: 1.6, maxWidth: 620, marginTop: 20 }}>{error || 'The requested position could not be found.'}</p>
            <p style={{ marginTop: 28 }}><a className="cg-btn" href="/career">Explore Available Roles</a></p>
          </>
        ) : (
          <div className="cg-hero">
            <div>
              <p className="cg-eyebrow">{position.type || 'Role'} · {statusLabel}</p>
              <h1 className="cg-h1" style={{ marginTop: 16 }}>{position.title}</h1>
              <p style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 24, fontSize: 15, color: '#444' }}>
                {position.department && <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><Briefcase size={16} color="#6D28D9" /> {position.department}</span>}
                <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><MapPin size={16} color="#6D28D9" /> {position.location || 'Remote'}</span>
                {openings ? <span>{openings} Openings</span> : null}
                {pay ? <span>{pay}</span> : null}
              </p>
            </div>
            <HeroArt eyebrow="This role at FocusGram"
              title="Read by the builders, not a hiring machine">
              <p style={{ margin: 0 }}><a href="#apply" style={{ background: '#fff', color: '#6D28D9', fontWeight: 800, padding: '14px 26px', borderRadius: 14, display: 'inline-block' }}>Apply below</a></p>
            </HeroArt>
          </div>
        )}
      </section>

      {!loading && position && (
        <CareerSection>
          <div style={{ display: 'grid', gap: 24, maxWidth: 920 }}>
            <div className="cg-card">
              <p className="cg-eyebrow">01 · The role</p>
              <h2 className="cg-h2" style={{ margin: '12px 0 16px' }}>About the role</h2>
              {position.description
                ? <p style={{ fontSize: 16.5, lineHeight: 1.7, color: '#444', margin: 0 }}>{position.description}</p>
                : <p style={{ fontSize: 16.5, lineHeight: 1.7, color: '#444', margin: 0 }}>Details for this role are shared during the application conversation.</p>}
              {hasSpecs && (
                <>
                  <button type="button" onClick={() => setShowSpecs(!showSpecs)} aria-expanded={showSpecs}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '14px 18px', borderRadius: 14, background: '#F3EEFC', border: `1px solid ${LINE}`, color: '#6D28D9', fontWeight: 700, fontSize: 15, cursor: 'pointer', marginTop: 24, fontFamily: 'inherit' }}>
                    <span>{showSpecs ? 'Hide Full Role Specifications' : 'Show Role Specs, Key Responsibilities & Requirements'}</span>
                    {showSpecs ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {showSpecs && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingTop: 24, marginTop: 8 }}>
                      <SpecBlock title="Key Responsibilities" items={position.responsibilities} />
                      <SpecBlock title="Requirements & Qualifications" items={position.requirements} />
                      <SpecBlock title="What You Will Gain" items={position.perks} />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="cg-card" id="apply" style={{ scrollMarginTop: 24 }}>
              <p className="cg-eyebrow">02 · Apply</p>
              {existingApp ? (
                <div style={{ marginTop: 16 }}>
                  <h2 className="cg-h2" style={{ margin: '0 0 12px' }}>Application already submitted</h2>
                  <p style={{ fontSize: 16, color: '#444', lineHeight: 1.65, maxWidth: 560 }}>
                    You have already submitted an application for <strong>{position.title}</strong> on {new Date(existingApp.applied_at || existingApp.created_at).toLocaleDateString()}.
                  </p>
                  <p style={{ marginTop: 20 }}>
                    <a className="cg-btn" href={`/career/applications/${existingApp.id}`}><ShieldCheck size={17} /> Open Application Dashboard & Chat</a>
                  </p>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'baseline', marginTop: 12 }}>
                    <h2 className="cg-h2">Application details</h2>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#666' }}><ShieldCheck size={15} /> Encrypted Submission</span>
                  </div>

                  {!user && (
                    <div style={{ background: '#F3EEFC', border: `1px solid ${LINE}`, borderRadius: 16, padding: 24, marginTop: 24 }}>
                      <h3 style={{ fontSize: 19, margin: '0 0 8px' }}>Sign in required to apply</h3>
                      <p style={{ fontSize: 15, color: '#444', lineHeight: 1.65, maxWidth: 560, margin: 0 }}>
                        You must be signed in to your Code Plus Academy account to apply for positions, submit your resume, and track application status.
                      </p>
                      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 18 }}>
                        <a className="cg-btn" href={`/login?next=/career/${positionId}`}><LogIn size={16} /> Log In</a>
                        <a className="cg-btn-ghost" href={`/register?next=/career/${positionId}`}><UserPlus size={16} /> Create Account</a>
                      </p>
                    </div>
                  )}

                  {formError && (
                    <p role="alert" style={{ padding: '14px 18px', borderRadius: 14, background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: 15, marginTop: 24 }}>{formError}</p>
                  )}

                  <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 24 }}>
                    {[
                      ['Full Name', 'candidateName', 'text', 'e.g. Alex Morgan', true],
                      ['Email Address', 'candidateEmail', 'email', 'alex@example.com', true],
                      ['Phone Number (Optional)', 'candidatePhone', 'tel', '+91 98765 43210', false],
                      ['Resume / Portfolio Link', 'resumeUrl', 'url', 'https://drive.google.com/resume.pdf or GitHub profile', true],
                    ].map(([label, key, type, placeholder, required]) => (
                      <div key={key}>
                        <label className="cg-label" htmlFor={`cg-${key}`}>{label}{required ? ' *' : ''}</label>
                        <input id={`cg-${key}`} type={type} placeholder={placeholder} required={required}
                          value={formData[key]} onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                          className="cg-input" />
                      </div>
                    ))}
                    {st === 'open' && (
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 14, lineHeight: 1.5, cursor: 'pointer' }}>
                        <input type="checkbox" name="consent" required style={{ marginTop: 3, flexShrink: 0 }} />
                        <span>I agree to the terms and conditions.</span>
                      </label>
                    )}
                    <button type="submit" disabled={submitting || st !== 'open'} className="cg-btn"
                      style={{ justifyContent: 'center', minHeight: 54, width: '100%' }}>
                      {submitting ? 'Submitting Application…'
                        : st === 'upcoming' ? 'Applications Opening Soon'
                        : st !== 'open' ? 'Applications Closed'
                        : <><span>Submit Application</span><Send size={17} /></>}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </CareerSection>
      )}
    </CareerShell>
  );
}

/* ---------------- Application dashboard (/career/applications/[id]) ----------------
   Logic preserved (details, messages + SSE stream, tasks, send).
   Invented fallback title/specs/openings/status removed. */
function statusBadge(status) {
  let s = 'APPLIED';
  if (typeof status === 'number') {
    s = ({ 0: 'APPLIED', 1: 'APPLIED', 2: 'IN_REVIEW', 3: 'INTERVIEW', 4: 'APPROVED', 5: 'REJECTED' })[status] || 'APPLIED';
  } else if (status) s = String(status).toUpperCase();
  const map = {
    APPROVED: ['Approved', '#047857', '#ECFDF5', CheckCircle2],
    REJECTED: ['Rejected', '#B91C1C', '#FEF2F2', XCircle],
    INTERVIEW: ['Interview Scheduled', '#1D4ED8', '#EFF6FF', MessageSquare],
    IN_REVIEW: ['In Review', '#B45309', '#FFFBEB', AlertCircle],
  };
  const [label, color, bg, Icon] = map[s] || ['Applied', '#6D28D9', '#F3EEFC', Clock];
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 99, background: bg, color, fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>
      <Icon size={16} /> {label}
    </span>
  );
}
function MetaBlock({ label, children }) {
  return (
    <div style={{ marginTop: 16 }}>
      <p className="cg-eyebrow" style={{ margin: '0 0 4px' }}>{label}</p>
      <div style={{ fontSize: 15.5, color: '#333', lineHeight: 1.55 }}>{children}</div>
    </div>
  );
}

export function CareerApplicationPage() {
  const { applicationId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [application, setApplication] = useState(null);
  const [position, setPosition] = useState(null);
  const [showPosDetails, setShowPosDetails] = useState(false);
  const [messages, setMessages] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (applicationId && user) {
      fetchApplicationDetails();
      fetchMessageHistory();
      fetchTasks();
      const cleanupStream = setupSSEStream();
      return () => { if (cleanupStream) cleanupStream(); };
    } else if (!authLoading && !user) setLoading(false);
  }, [applicationId, user, authLoading]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const fetchApplicationDetails = async () => {
    try {
      setLoading(true); setError(null);
      const res = await api.get(`/career/applications/${applicationId}`);
      const appObj = res.data?.application || res.data;
      setApplication(appObj);
      const posId = appObj?.position_id || appObj?.positionId;
      if (posId) {
        try {
          const posRes = await api.get(`/career/positions/${posId}`);
          setPosition(posRes.data?.position || posRes.data);
        } catch (pErr) { console.warn('Failed fetching position details:', pErr); }
      } else if (appObj?.position) setPosition(appObj.position);
    } catch (err) {
      console.error('Failed to fetch application:', err);
      setError('Application not found or session expired.');
      setApplication(null);
    } finally { setLoading(false); }
  };
  const fetchMessageHistory = async () => {
    try {
      const res = await api.get(`/career/applications/${applicationId}/messages`);
      setMessages(res.data.messages || []);
    } catch (err) { console.error('Failed to fetch messages:', err); }
  };
  const fetchTasks = async () => {
    try {
      const res = await api.get(`/career/applications/${applicationId}/tasks`);
      setTasks(res.data.tasks || []);
    } catch (err) { console.error('Failed to fetch tasks:', err); }
  };
  const setupSSEStream = () => {
    try {
      const streamUrl = `${baseApiUrl}/career/applications/${applicationId}/messages/stream`;
      const eventSource = new EventSource(streamUrl);
      eventSource.onmessage = (event) => {
        try {
          const incomingMsg = JSON.parse(event.data);
          setMessages((prev) => (prev.some((m) => m.id === incomingMsg.id) ? prev : [...prev, incomingMsg]));
        } catch (e) { console.error('Error parsing SSE payload:', e); }
      };
      return () => eventSource.close();
    } catch (err) { console.error('Failed to connect to message stream:', err); }
  };
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    try {
      setSending(true);
      const res = await api.post(`/career/applications/${applicationId}/messages`, { body: draft.trim(), senderId: 'candidate-id' });
      setMessages((prev) => [...prev, res.data]);
      setDraft('');
    } catch (err) { console.error('Failed to send message:', err); }
    finally { setSending(false); }
  };

  const pay = position?.stipend || position?.salary;
  const hasSpecs = Boolean(position?.description || position?.responsibilities || position?.requirements || position?.perks);

  return (
    <CareerShell>
      <section className="cg-gridbg cg-pad" style={{ padding: '56px 64px 48px', borderBottom: `1px solid ${LINE}` }}>
        <BackLink label="Back to Careers" />
        <p className="cg-eyebrow">Career · Application</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 16 }}>
          <div>
            <h1 className="cg-h1">Candidate dashboard</h1>
            <p style={{ fontSize: 15, color: '#555', marginTop: 14 }}>Application ID: <code style={{ color: '#6D28D9', fontWeight: 700 }}>{applicationId}</code></p>
          </div>
          {application && statusBadge(application.status)}
        </div>
      </section>

      <CareerSection>
        {loading ? <p style={{ fontSize: 16 }}>Loading candidate dashboard…</p>
        : !user ? (
          <div className="cg-card" style={{ maxWidth: 640 }}>
            <p style={{ margin: '0 0 16px' }}><span style={{ display: 'inline-flex', padding: 14, borderRadius: '50%', background: '#F3EEFC', color: '#6D28D9' }}><Lock size={26} /></span></p>
            <h2 className="cg-h2" style={{ margin: '0 0 12px' }}>Candidate authentication required</h2>
            <p style={{ color: '#444', lineHeight: 1.65 }}>Please log in to your Code Plus Academy account to view your application status, tracking updates, and recruiter messages.</p>
            <p style={{ marginTop: 20 }}><a className="cg-btn" href={`/login?redirectTo=/career/applications/${applicationId}`}><LogIn size={16} /> Log In to Access Dashboard</a></p>
          </div>
        ) : error || !application ? (
          <div className="cg-card" style={{ maxWidth: 640 }}>
            <h2 className="cg-h2" style={{ margin: '0 0 12px' }}>Application unavailable</h2>
            <p style={{ color: '#444', lineHeight: 1.65 }}>{error || 'The requested application status could not be retrieved.'}</p>
            <p style={{ marginTop: 20 }}><a className="cg-btn" href="/career">Return to Career Hub</a></p>
          </div>
        ) : (
          <div className="cg-dash">
            <div style={{ display: 'grid', gap: 24, minWidth: 0 }}>
              {tasks.length > 0 && (
                <div className="cg-card">
                  <p className="cg-eyebrow">01 · Tasks</p>
                  <h2 className="cg-h2" style={{ margin: '12px 0 20px' }}>Assigned intern tasks</h2>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {tasks.map((task) => (
                      <div key={task.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center', padding: '16px 18px', border: `1px solid ${LINE}`, borderRadius: 14, background: '#FFFBF4' }}>
                        <div>
                          <p style={{ fontWeight: 700, margin: 0 }}>{task.title}</p>
                          <p style={{ color: '#666', fontSize: 14, margin: '4px 0 0' }}>Progress: {task.progress || 0}%</p>
                        </div>
                        <span className="cg-chip" style={{ margin: 0 }}>{task.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="cg-card">
                <p className="cg-eyebrow">02 · Messages</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'baseline', marginTop: 12 }}>
                  <h2 className="cg-h2">Direct admin messenger</h2>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 700, color: '#047857' }}>
                    <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', display: 'inline-block' }} /> Live stream
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', maxHeight: 480, overflowY: 'auto', padding: '24px 4px 8px' }}>
                  {messages.length === 0 ? (
                    <p style={{ color: '#666', lineHeight: 1.65 }}>No messages exchanged yet. Send a message to contact the hiring team.</p>
                  ) : messages.map((m, idx) => {
                    const sRole = m.sender_role || m.senderRole || m.role;
                    const isAdmin = typeof sRole === 'string' ? sRole.toUpperCase() === 'ADMIN' : false;
                    return (
                      <div key={m.id || idx} className="cg-msg"
                        style={{
                          alignSelf: isAdmin ? 'flex-start' : 'flex-end',
                          background: isAdmin ? '#F3EEFC' : GRAD,
                          color: isAdmin ? INK : '#fff',
                          border: isAdmin ? `1px solid ${LINE}` : 'none',
                        }}>
                        <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', opacity: .75, margin: '0 0 4px' }}>{isAdmin ? 'Hiring Admin' : 'You'}</p>
                        <p style={{ margin: 0 }}>{m.body}</p>
                        {m.created_at && (
                          <p style={{ fontSize: 12, opacity: .7, margin: '6px 0 0', textAlign: 'right' }}>
                            {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', borderTop: `1px solid ${LINE}`, paddingTop: 20 }}>
                  <input type="text" placeholder="Type a message or reply to the team…" value={draft}
                    onChange={(e) => setDraft(e.target.value)} className="cg-input" style={{ flex: '1 1 260px' }} aria-label="Message" />
                  <button type="submit" disabled={sending || !draft.trim()} className="cg-btn">Send <Send size={16} /></button>
                </form>
              </div>
            </div>

            <aside style={{ display: 'grid', gap: 24, minWidth: 0 }}>
              <div className="cg-card">
                <p className="cg-eyebrow">Application</p>
                <h2 style={{ fontSize: 24, letterSpacing: '-.02em', margin: '12px 0 0' }}>Application details</h2>
                <MetaBlock label="Applicant name"><strong>{application.candidate_name || 'Applicant'}</strong></MetaBlock>
                <MetaBlock label="Submission date">{application.applied_at ? new Date(application.applied_at).toLocaleDateString() : 'Recently'}</MetaBlock>
                {application.resume_url && (
                  <MetaBlock label="Document attachment">
                    <a href={application.resume_url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontWeight: 700, color: '#6D28D9' }}>
                      <FileText size={16} /> View Submitted Resume
                    </a>
                  </MetaBlock>
                )}
                {application.notes && (
                  <MetaBlock label="Admin review notes"><p style={{ margin: 0, lineHeight: 1.65 }}>{application.notes}</p></MetaBlock>
                )}
                {(application.documents || []).length > 0 && (
                  <MetaBlock label="Documents">
                    <span style={{ display: 'grid', gap: 8 }}>
                      {application.documents.map((d, i) => d.pdf_url || d.url ? (
                        <a key={i} href={d.pdf_url || d.url} target="_blank" rel="noreferrer" style={{ fontWeight: 700, color: '#6D28D9' }}>
                          {d.document_type === 'certificate' ? 'Download Certificate PDF' : 'Download Offer Letter PDF'}
                        </a>
                      ) : null)}
                    </span>
                  </MetaBlock>
                )}
              </div>

              <div className="cg-card">
                <p className="cg-eyebrow">Position</p>
                <h2 style={{ fontSize: 24, letterSpacing: '-.02em', margin: '12px 0 0', display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Briefcase size={20} color="#6D28D9" /> Position information
                </h2>
                <MetaBlock label="Title"><strong>{position?.title || application.position_title || 'Position'}</strong></MetaBlock>
                {position?.department && <MetaBlock label="Department">{position.department}</MetaBlock>}
                {position?.type && <MetaBlock label="Employment type">{position.type}</MetaBlock>}
                <MetaBlock label="Location">{position?.location || 'Remote'}</MetaBlock>
                {pay && <MetaBlock label="Stipend / Salary">{pay}</MetaBlock>}
                {position?.openings ? <MetaBlock label="Openings">{position.openings}</MetaBlock> : null}
                {position?.status && <MetaBlock label="Status">{normalizeStr(position.status)}</MetaBlock>}
                {hasSpecs && (
                  <>
                    <button type="button" onClick={() => setShowPosDetails(!showPosDetails)} aria-expanded={showPosDetails}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '12px 16px', borderRadius: 14, background: '#F3EEFC', border: `1px solid ${LINE}`, color: '#6D28D9', fontWeight: 700, fontSize: 14, cursor: 'pointer', marginTop: 20, fontFamily: 'inherit' }}>
                      <span>{showPosDetails ? 'Hide Full Specs' : 'Show Role Specs & Requirements'}</span>
                      {showPosDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    {showPosDetails && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingTop: 20 }}>
                        <SpecBlock title="About the Role" text={position.description} />
                        <SpecBlock title="Key Responsibilities" items={position.responsibilities} />
                        <SpecBlock title="Requirements & Qualifications" items={position.requirements} />
                        <SpecBlock title="What You Will Gain" items={position.perks} />
                      </div>
                    )}
                  </>
                )}
              </div>
            </aside>
          </div>
        )}
      </CareerSection>
    </CareerShell>
  );
}
