import React from 'react';
import Link from 'next/link';
import {
  Sparkles,
  FileText,
  Code,
  Cpu,
  Calendar,
  Landmark,
  BookOpen,
  CloudUpload,
  GraduationCap,
  Trophy,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react';
import NoteCard from '../../src/components/notes/NoteCard';
import InstitutionLogo from '../../src/components/notes/InstitutionLogo';
import SearchBar from '../../src/components/notes/SearchBar';
import { NotesBenefitTrio, NotesJourney, NotesContrast, NotesDualPath, NotesEmptyState } from '../../src/components/notes/NotesSections';
import { queryTable, countTable, enrichNotesWithSocialUploaders } from '../../src/lib/supabaseContent';
import { resolveStatCount } from '../../src/lib/notesStats';

// Incremental Static Regeneration (1-hour edge cache with on-demand revalidation)
export const revalidate = 3600;

export const metadata = {
  title: 'Notes Arena — Free Study Material, PYQs & College Notes | FocusGram',
  description: 'Download college question papers, notes, study material, books, lab manuals, and guides from Notes Arena on FocusGram.',
  alternates: {
    canonical: '/notes',
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

async function getHomeData() {
  try {
    // 1. Parallel fetch of notes, colleges, subjects, and stats
    const [supaNotesResult, collegesList, subjectsList, fieldsList] = await Promise.all([
      queryTable(
        'notes',
        'id,title,slug,type,semester,subject_id,college_id,file_url,file_type,upvote_count,download_count,created_at,uploader_id,description',
        { status: 'eq.published', order: 'created_at.desc', limit: '24' }
      ).catch(() => []),
      queryTable(
        'colleges',
        'id,name,slug,university,location,verified,logo_url',
        { order: 'verified.desc,name.asc', limit: '50' }
      ).catch(() => []),
      queryTable(
        'course_subjects',
        'id,name,slug',
        { limit: '200' }
      ).catch(() => []),
      queryTable(
        'notes_fields',
        'id,name,slug,icon',
        { order: 'name.asc', limit: '24' }
      ).catch(() => []),
    ]);

    let supaNotes = supaNotesResult;
    if (!supaNotes || supaNotes.length === 0) {
      supaNotes = await queryTable(
        'notes',
        'id,title,slug,type,semester,subject_id,college_id,file_url,file_type,upvote_count,download_count,created_at,uploader_id,description',
        { order: 'created_at.desc', limit: '24' }
      ).catch(() => []);
    }

    // Build lookup maps
    const collegeMap = {};
    (collegesList || []).forEach(c => { collegeMap[c.id] = c; });

    const subjectMap = {};
    (subjectsList || []).forEach(s => { subjectMap[s.id] = s; });

    let recentNotes = [];
    if (Array.isArray(supaNotes) && supaNotes.length > 0) {
      const formatted = supaNotes.map(n => ({
        ...n,
        college_name: collegeMap[n.college_id]?.name || n.college_name || 'Notes Arena',
        college_logo_url: collegeMap[n.college_id]?.logo_url || n.college_logo_url || null,
        university_name: collegeMap[n.college_id]?.university || n.university_name || null,
        subject_name: subjectMap[n.subject_id]?.name || n.subject_name || 'Study Material',
      }));
      recentNotes = await enrichNotesWithSocialUploaders(formatted);
    }

    let colleges = [];
    if (Array.isArray(collegesList) && collegesList.length > 0) {
      colleges = collegesList.slice(0, 4);
    }

    // Real stats from exact server counts. Counting a fetched array's length
    // is wrong here: PostgREST caps responses at max-rows (1000), so
    // stats.colleges saturated at 1000 for a 1307-row colleges table.
    // countTable reads the exact total from Content-Range instead.
    const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const [notesCount, collegesCount, weeklyCount, allNotesForStats] = await Promise.all([
      countTable('notes').catch(() => null),
      countTable('colleges').catch(() => null),
      countTable('notes', { created_at: `gte.${sevenDaysAgoIso}` }).catch(() => null),
      // Only for the distinct-contributor estimate; no exact distinct count
      // is available over REST without an RPC, so this stays a lower bound
      // once notes exceed the PostgREST row cap.
      queryTable('notes', 'uploader_id').catch(() => []),
    ]);

    const totalNotes = resolveStatCount(notesCount, 0);
    const totalColleges = resolveStatCount(collegesCount, 0);

    const uniqueUploaders = new Set(
      (allNotesForStats || []).map(n => n.uploader_id).filter(Boolean)
    );
    const totalContributors = uniqueUploaders.size;

    const weeklyNotesCount = resolveStatCount(weeklyCount, 0);

    const stats = {
      notes: totalNotes,
      weeklyNotes: weeklyNotesCount,
      colleges: totalColleges,
      contributors: totalContributors,
    };

    return {
      recentNotes: Array.isArray(recentNotes) ? recentNotes : [],
      fields: Array.isArray(fieldsList) ? fieldsList : [],
      colleges: Array.isArray(colleges) ? colleges : [],
      stats,
    };
  } catch (err) {
    console.error('Error fetching Home data:', err);
    return { recentNotes: [], fields: [], colleges: [], stats: { notes: 0, weeklyNotes: 0, colleges: 0, contributors: 0 } };
  }
}

export default async function NotesHomePage() {
  const data = await getHomeData();
  const recentNotes = Array.isArray(data?.recentNotes) ? data.recentNotes : [];
  const fields = Array.isArray(data?.fields) ? data.fields : [];
  const colleges = Array.isArray(data?.colleges) ? data.colleges : [];
  const stats = data?.stats || { notes: 0, weeklyNotes: 0, colleges: 0, contributors: 0 };

  const quickTags = [
    { label: 'PYQ Papers', query: 'PYQ', icon: FileText, colorClass: 'text-indigo-500' },
    { label: 'Computer Science', query: 'Computer Science', icon: Code, colorClass: 'text-indigo-500' },
    { label: 'Engineering', query: 'Engineering', icon: Cpu, colorClass: 'text-purple-500' },
    { label: 'Semester 1', query: 'Semester 1', icon: Calendar, colorClass: 'text-blue-500' },
    { label: 'SPPU', query: 'SPPU', icon: Landmark, colorClass: 'text-indigo-500' },
    { label: 'Reference Books', query: 'Book', icon: BookOpen, colorClass: 'text-indigo-500' },
  ];

  // Popular chips rendered twice for the seamless auto-scroll loop.
  // The duplicate set is aria-hidden and removed from tab order; the
  // first set keeps the real selectable links.
  const popularTagSet = (duplicate = false) => (
    <div
      className={duplicate ? 'nt-tags-set nt-tags-set--dup' : 'nt-tags-set'}
      aria-hidden={duplicate || undefined}
    >
      {quickTags.map((tag) => {
        const TagIcon = tag.icon;
        return (
          <Link
            key={tag.label}
            href={`/notes/search?q=${encodeURIComponent(tag.query)}`}
            className="nt-tag"
            tabIndex={duplicate ? -1 : undefined}
          >
            <TagIcon size={14} className={tag.colorClass} />
            {tag.label}
          </Link>
        );
      })}
    </div>
  );

  // Ticker items rendered twice: the duplicate set makes the mobile
  // auto-scroll loop seamless; it is hidden on desktop/reduced-motion.
  const tickerItems = [
    <span key="arena"><i className="dot" />Notes Arena</span>,
    <span key="resources">Resources <b>{stats.notes}</b></span>,
    <span key="colleges">Colleges indexed <b>{stats.colleges}</b></span>,
    <span key="contributors">Contributors <b>{stats.contributors}</b></span>,
    <span key="weekly">Added this week <b>+{stats.weeklyNotes}</b></span>,
  ];

  return (
    <div className="nt">
      <style>{`
        /* Tron-reference environment, customised to FocusGram:
           off-white field, hairline rules, huge left-aligned type,
           live-stats ticker, numbered ecosystem tiles. Brand gradient
           (cyan->purple->pink) replaces Tron red; corners softened. */
        .nt{--nt-ink:#0b0830;--nt-grad:linear-gradient(92deg,#22c3ee,#3b5bff 38%,#8b3dff 68%,#ff3da6)}
        .nt-ticker{padding:12px 2px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);font-size:12px;letter-spacing:.04em;color:var(--sub);text-transform:uppercase;font-weight:600;margin-bottom:0;overflow:hidden;max-width:100%}
        .nt-ticker-track{display:flex;flex-wrap:wrap;gap:8px 28px}
        .nt-ticker-set{display:contents}
        .nt-ticker-set--dup{display:none}
        .nt-ticker b{color:var(--text);font-size:14px;letter-spacing:0}
        .nt-ticker .dot{width:7px;height:7px;border-radius:50%;background:var(--nt-grad);display:inline-block;margin-right:8px;vertical-align:1px}
        @keyframes nt-ticker-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        /* Mobile (all ratios): single-line ticker that auto-scrolls
           horizontally and loops seamlessly (track holds two identical
           sets; translating -50% lands exactly on the duplicate). */
        @media(max-width:900px){
          .nt-ticker{padding:12px 0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 28px,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,transparent,#000 28px,#000 calc(100% - 28px),transparent)}
          .nt-ticker-track{flex-wrap:nowrap;gap:0;width:max-content;max-width:none;animation:nt-ticker-scroll 22s linear infinite;will-change:transform}
          .nt-ticker:active .nt-ticker-track{animation-play-state:paused}
          .nt-ticker-set{display:flex;flex-wrap:nowrap;gap:28px;padding-right:28px;flex:none}
          .nt-ticker-set--dup{display:flex}
          .nt-ticker-set>span{white-space:nowrap;flex:none}
        }
        @media(max-width:900px) and (prefers-reduced-motion:reduce){
          .nt-ticker{overflow-x:auto;-webkit-mask-image:none;mask-image:none;scrollbar-width:none}
          .nt-ticker::-webkit-scrollbar{display:none}
          .nt-ticker-track{animation:none}
          .nt-ticker-set--dup{display:none}
        }
        .nt-hero{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(300px,.75fr);gap:36px;padding:48px 2px 40px;border-bottom:1px solid var(--border);position:relative;overflow:hidden}
        .nt-hero-copy{min-width:0}
        .nt-eyebrow{font-size:11px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:var(--sub);margin:0 0 14px}
        .nt-eyebrow i{display:inline-block;width:26px;height:3px;background:var(--nt-grad);vertical-align:middle;margin-right:10px;border-radius:99px}
        .nt-title{font-family:var(--font-display,inherit);font-size:clamp(3.4rem,7.6vw,6.6rem);font-weight:900;line-height:.92;letter-spacing:-.045em;text-transform:uppercase;color:var(--text);margin:0 0 18px}
        .nt-title span{display:block}
        .nt-title .accent{background:var(--nt-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}
        .nt-sub{font-size:clamp(1.02rem,1.5vw,1.18rem);line-height:1.55;color:var(--sub);max-width:52ch;margin:0 0 26px}
        .nt-sub strong{color:var(--text);font-weight:750}
        .nt-search{max-width:640px;margin-bottom:16px}
        /* Popular chips: one-line auto-scrolling marquee (two identical
           sets, -50% loop). Chips stay selectable links; scrolling pauses
           on hover, keyboard focus and touch-press so a chip can be
           tapped/clicked accurately. */
        .nt-tags{display:flex;align-items:center;gap:12px;max-width:100%}
        .nt-tags-label{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--sub);flex:none}
        .nt-tags-viewport{overflow:hidden;flex:1;min-width:0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent)}
        .nt-tags-track{display:flex;width:max-content;animation:nt-tags-scroll 26s linear infinite;will-change:transform}
        .nt-tags:hover .nt-tags-track,.nt-tags:focus-within .nt-tags-track,.nt-tags:active .nt-tags-track{animation-play-state:paused}
        .nt-tags-set{display:flex;gap:8px;padding-right:8px;flex:none}
        @keyframes nt-tags-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        .nt-tag{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;min-height:38px;box-sizing:border-box;border:1px solid var(--border);border-radius:999px;font-size:12.5px;font-weight:600;color:var(--text);text-decoration:none;background:var(--surface);white-space:nowrap;flex:none;transition:border-color .2s,transform .2s}
        .nt-tag:hover{border-color:#8b3dff;transform:translateY(-1px)}
        .nt-tag:focus-visible{outline:2px solid #8b3dff;outline-offset:2px}
        @media(prefers-reduced-motion:reduce){
          .nt-tags-viewport{overflow-x:auto;-webkit-mask-image:none;mask-image:none;scrollbar-width:none}
          .nt-tags-viewport::-webkit-scrollbar{display:none}
          .nt-tags-track{animation:none}
          .nt-tags-set--dup{display:none}
        }
        .nt-network{position:relative;min-height:340px;border:1px solid var(--border);border-radius:18px;background:radial-gradient(circle at 70% 20%,rgba(139,61,255,.14),transparent 55%),radial-gradient(circle at 20% 85%,rgba(34,195,238,.14),transparent 55%),var(--surface);overflow:hidden}
        .nt-network:before{content:'';position:absolute;inset:0;background-image:linear-gradient(var(--border) 1px,transparent 1px),linear-gradient(90deg,var(--border) 1px,transparent 1px);background-size:44px 44px;opacity:.35}
        .nt-node{position:absolute;transform:translate(-50%,-50%);text-align:center;z-index:1}
        .nt-node i{display:block;margin:0 auto 6px;border-radius:50%;background:var(--nt-grad);box-shadow:0 0 0 6px rgba(139,61,255,.12)}
        .nt-node b{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--text)}
        .nt-node small{font-size:11px;color:var(--sub)}
        .nt-line{position:absolute;height:1px;background:linear-gradient(90deg,transparent,#8b3dff,transparent);opacity:.55;transform-origin:left center;z-index:0}
        .nt-eco{display:grid;grid-template-columns:repeat(3,1fr);border-left:1px solid var(--border);margin-bottom:8px}
        .nt-eco a{padding:16px 20px 15px;border-right:1px solid var(--border);border-bottom:1px solid var(--border);text-decoration:none;color:var(--text);transition:background .2s;position:relative}
        .nt-eco a:hover{background:var(--s2)}
        .nt-eco .num{font-size:12px;font-weight:800;letter-spacing:.16em;color:var(--sub)}
        .nt-eco h3{font-family:var(--font-display,inherit);font-size:19px;font-weight:850;letter-spacing:-.02em;margin:10px 0 5px;display:flex;justify-content:space-between;align-items:center}
        .nt-eco p{color:var(--sub);font-size:13px;line-height:1.45;margin:0}
        .nt-stats{display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid var(--border);margin-bottom:26px}
        .nt-stat{padding:16px 18px 14px;border-right:1px solid var(--border)}
        .nt-stat:first-child{padding-left:2px}.nt-stat:last-child{border-right:0}
        .nt-stat b{display:block;font-family:var(--font-display,inherit);font-size:clamp(1.6rem,3vw,2.3rem);font-weight:900;letter-spacing:-.03em;line-height:1;color:var(--text)}
        .nt-stat b.accent{background:var(--nt-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}
        .nt-stat span{display:block;margin-top:6px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--sub)}
        .nt-head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin:26px 0 14px}
        .nt-head h2{font-family:var(--font-display,inherit);font-size:clamp(1.7rem,3.6vw,2.6rem);font-weight:900;letter-spacing:-.03em;line-height:1.05;text-transform:uppercase;color:var(--text);margin:0}
        .nt-head .k{font-size:11px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--sub);margin:0 0 10px}
        .nt-all{font-size:13px;font-weight:800;color:var(--text);text-decoration:none;white-space:nowrap;border-bottom:2px solid #8b3dff;padding-bottom:2px}
        .nt-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:26px}
        .nt-chip{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);font-size:13.5px;font-weight:650;text-decoration:none;transition:border-color .2s,transform .2s}
        .nt-chip:hover{border-color:#8b3dff;transform:translateY(-2px)}
        .nt-colleges{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:0;border-top:1px solid var(--border);border-left:1px solid var(--border);margin-bottom:28px}
        .nt-college{padding:14px 16px;border-right:1px solid var(--border);border-bottom:1px solid var(--border);background:var(--surface);height:100%;box-sizing:border-box;transition:background .2s}
        .nt-college:hover{background:var(--s2)}
        .notes-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px;width:100%;box-sizing:border-box}
        @media(max-width:1680px){.notes-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}
        @media(max-width:1360px){.notes-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}}
        @media(max-width:1024px){.nt-hero{grid-template-columns:1fr;gap:28px;padding-top:40px}.nt-network{min-height:260px}.notes-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}}
        @media(max-width:768px){
          .nt-eyebrow{font-size:10.5px;letter-spacing:.16em;margin-bottom:12px}
          .nt-title{font-size:clamp(3rem,15vw,4.3rem);line-height:.92;margin-bottom:16px}
          .nt-sub{font-size:1.02rem;line-height:1.52;max-width:36ch;margin-bottom:22px}
          .nt-hero{padding:30px 0 26px;gap:24px}.nt-network{min-height:220px}
          /* Zigzag tiles (1 left, 2 right, 3 left): narrower cards
             alternate sides and overlap slightly, so the section takes
             noticeably less vertical space than full-width stacking. */
          .nt-eco{display:flex;flex-direction:column;border-left:0;padding:10px 0 14px;margin-bottom:0}
          .nt-eco a{width:84%;box-sizing:border-box;border:1px solid var(--border);border-radius:14px;background:var(--surface);padding:12px 15px 11px}
          .nt-eco a:nth-child(odd){align-self:flex-start}
          .nt-eco a:nth-child(even){align-self:flex-end}
          .nt-eco a+a{margin-top:-12px}
          .nt-eco a:nth-child(2){z-index:1}.nt-eco a:nth-child(3){z-index:2}
          .nt-eco .num{font-size:11px}
          .nt-eco h3{font-size:18px;margin:6px 0 4px}
          .nt-eco p{font-size:12.5px;line-height:1.4}
          .nt-stats{grid-template-columns:repeat(4,1fr)}.nt-stat{padding:12px 8px 10px}.nt-stat b{font-size:1.25rem}.nt-stat span{font-size:9px;letter-spacing:.08em}.nt-stat:nth-child(2){border-right:0}.nt-stat:nth-child(odd){padding-left:2px}
          .nt-colleges{grid-template-columns:1fr;border-left:0}.nt-college{border-right:0}
          .notes-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
          .nt-head{align-items:flex-start;flex-direction:column;gap:10px}
        }
        @media(max-width:480px){.notes-grid{grid-template-columns:1fr}}
        @media(max-width:380px){.nt-eyebrow{font-size:10px;letter-spacing:.12em;white-space:nowrap}.nt-eyebrow i{width:20px;margin-right:8px}}
        .nt .ns-section{margin:0 0 26px}
        .nt .ns-title{font-size:clamp(1.35rem,2.6vw,1.9rem);margin:0 0 14px}
        .nt .ns-eyebrow{margin:0 0 7px}
        .nt .ns-card{padding:16px 18px}
        .nt .ns-num{margin-bottom:8px}
        .nt .ns-card h3{font-size:15.5px;margin:0 0 5px}
        .nt .ns-card p{font-size:13px;line-height:1.5}
        .nt .ns-empty{padding:18px;margin-bottom:26px}
        @media(max-width:680px){.nt .ns-card{padding:14px 2px}.nt .ns-section{margin-bottom:22px}}
        @media(prefers-reduced-motion:reduce){.nt-tag,.nt-chip,.nt-eco a{transition:none}}
`}</style>

      {/* Live-stats ticker (Tron pattern, real counts only) */}
      <div className="nt-ticker" aria-label="Notes Arena live statistics">
        <div className="nt-ticker-track">
          <div className="nt-ticker-set">{tickerItems}</div>
          <div className="nt-ticker-set nt-ticker-set--dup" aria-hidden="true">{tickerItems}</div>
        </div>
      </div>

      <header className="nt-hero">
        <div className="nt-hero-copy">
          <p className="nt-eyebrow"><i />Notes Arena · Material library</p>
          <h1 className="nt-title"><span>Material,</span><span className="accent">open to</span><span>everyone.</span></h1>
          <p className="nt-sub">
            <strong>Lecture notes, PYQs, cheatsheets and lab manuals</strong> —
            organised by college, university and department.
          </p>
          <div className="nt-search">
            <SearchBar variant="hero" placeholder="Search notes, PYQs, courses, colleges..." />
          </div>
          <div className="nt-tags">
            <span className="nt-tags-label">Popular</span>
            <div className="nt-tags-viewport">
              <div className="nt-tags-track">
                {popularTagSet()}
                {popularTagSet(true)}
              </div>
            </div>
          </div>
        </div>
        <div className="nt-network" aria-hidden="true">
          <span className="nt-line" style={{ left: '22%', top: '30%', width: '56%', transform: 'rotate(18deg)' }} />
          <span className="nt-line" style={{ left: '24%', top: '72%', width: '52%', transform: 'rotate(-24deg)' }} />
          <span className="nt-line" style={{ left: '50%', top: '18%', width: '34%', transform: 'rotate(64deg)' }} />
          <span className="nt-node" style={{ left: '50%', top: '46%' }}><i style={{ width: 22, height: 22 }} /><b>Material</b><small>notes · PYQs · manuals</small></span>
          <span className="nt-node" style={{ left: '20%', top: '26%' }}><i style={{ width: 13, height: 13 }} /><b>Colleges</b><small>{stats.colleges} indexed</small></span>
          <span className="nt-node" style={{ left: '80%', top: '24%' }}><i style={{ width: 13, height: 13 }} /><b>Departments</b><small>by field &amp; subject</small></span>
          <span className="nt-node" style={{ left: '22%', top: '76%' }}><i style={{ width: 13, height: 13 }} /><b>Contributors</b><small>{stats.contributors} sharing</small></span>
          <span className="nt-node" style={{ left: '79%', top: '74%' }}><i style={{ width: 13, height: 13 }} /><b>Resources</b><small>{stats.notes} in the library</small></span>
        </div>
      </header>

      <section>
        <div className="nt-head">
          <div><p className="k">Institutions</p><h2>Popular<br />colleges</h2></div>
          <Link href="/notes/colleges" className="nt-all">View all →</Link>
        </div>
        {colleges.length === 0 ? (
          <NotesEmptyState title="No colleges listed yet" body="Colleges will appear here as they are added to the directory." href="/notes/colleges" cta="Open the directory" />
        ) : (
          <div className="nt-colleges">
            {colleges.map((c) => (
              <Link key={c.id} href={`/notes/colleges/${c.slug}`} style={{ textDecoration: 'none' }}>
                <div className="nt-college">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 11.5, color: 'var(--sub)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span className="material-symbols-rounded" style={{ fontSize: 13, color: 'var(--dim)' }}>location_on</span>
                      {c.location}
                    </span>
                    {c.verified && (
                      <span className="material-symbols-rounded" style={{ fontSize: 17, color: 'var(--green)' }} title="Verified College">verified</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', marginTop: 9 }}>
                    <InstitutionLogo name={c.name} logo_url={c.logo_url} size={42} radius={10} fontSize={15} style={{ marginRight: 14 }} />
                    <h4 style={{ fontSize: 15, fontWeight: 750, color: 'var(--text)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', margin: 0, lineHeight: 1.35 }}>{c.name}</h4>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--sub)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 9 }}>
                    <span className="material-symbols-rounded" style={{ fontSize: 14, color: 'var(--dim)' }}>account_balance</span>
                    {c.university || 'Autonomous / Affiliated'}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginBottom: 6 }}>
        <div className="nt-head">
          <div><p className="k">Latest in the library</p><h2>Recently<br />added</h2></div>
          <Link href="/notes/search" className="nt-all">Explore all →</Link>
        </div>
        {recentNotes.length === 0 ? (
          <NotesEmptyState title="No material yet" body="Nothing has been uploaded to Notes Arena yet. Be the first to share notes or a PYQ from your college." href="/notes/upload" cta="Upload material" />
        ) : (
          <div className="notes-grid">
            {recentNotes.map((n) => (
              <NoteCard key={n.id} note={n} />
            ))}
          </div>
        )}
      </section>

      {/* Ecosystem tiles */}
      <nav className="nt-eco" aria-label="Notes Arena sections">
        <Link href="/notes/upload">
          <span className="num">01 — Share</span>
          <h3>Upload resource <ArrowUpRight size={22} /></h3>
          <p>Add notes, a PYQ or a cheatsheet for your college.</p>
        </Link>
        <Link href="/notes/colleges">
          <span className="num">02 — Browse</span>
          <h3>Browse colleges <ArrowUpRight size={22} /></h3>
          <p>Open material filed under your college or university.</p>
        </Link>
        <Link href="/contributors">
          <span className="num">03 — People</span>
          <h3>Contributors <ArrowUpRight size={22} /></h3>
          <p>See who shared what helped them.</p>
        </Link>
      </nav>

      <section className="nt-stats" aria-label="Library statistics">
        <div className="nt-stat"><b>{stats.notes}</b><span>Total resources</span></div>
        <div className="nt-stat"><b className="accent">+{stats.weeklyNotes}</b><span>Added this week</span></div>
        <div className="nt-stat"><b>{stats.colleges}</b><span>Colleges indexed</span></div>
        <div className="nt-stat"><b>{stats.contributors}</b><span>Active contributors</span></div>
      </section>

      <NotesBenefitTrio />


      <section style={{ marginBottom: 8 }}>
        <div className="nt-head">
          <div><p className="k">Directory</p><h2>Browse by<br />department</h2></div>
          <Link href="/notes/departments" className="nt-all">All departments →</Link>
        </div>
        {fields.length === 0 ? (
          <NotesEmptyState title="No departments yet" body="Departments will appear here once fields are added to the library." href="/notes/upload" cta="Upload material" />
        ) : (
          <div className="nt-chips">
            {fields.map((f) => (
              <Link key={f.id} href={`/notes/departments/${f.slug}`} className="nt-chip">
                <span className="material-symbols-rounded" style={{ fontSize: 18, color: 'var(--sub)' }}>{f.icon || 'folder'}</span>
                {f.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <NotesJourney />
      <NotesContrast />
      <NotesDualPath />
    </div>
  );
}
