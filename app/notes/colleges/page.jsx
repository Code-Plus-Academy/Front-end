import React from 'react';
import Link from 'next/link';
import { searchCollegesPage } from '../../../src/lib/supabaseContent';
import { INDIAN_STATES, normalizeInstitutionType, normalizeState } from '../../../src/lib/collegeSearch';
import InstitutionLogo from '../../../src/components/notes/InstitutionLogo';
import { NotesEmptyState } from '../../../src/components/notes/NotesSections';

export const metadata = {
  title: 'Colleges & Universities Directory | Notes Arena',
  description: 'Search colleges and universities in Notes Arena and open the study material, previous year papers and notes organised under each institution.',
  robots: { index: true, follow: true },
};

const PAGE_SIZE = 24;
const TYPES = [
  ['all', 'All'],
  ['university', 'Universities'],
  ['college', 'Colleges'],
  ['institute', 'Institutes'],
];

function pageHref({ q, type, state, page }) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (type && type !== 'all') params.set('type', type);
  if (state) params.set('state', state);
  if (page > 1) params.set('page', String(page));
  const qs = params.toString();
  return qs ? `/notes/colleges?${qs}` : '/notes/colleges';
}

export default async function CollegesPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const q = String(sp.q || '').trim().slice(0, 100);
  const type = normalizeInstitutionType(sp.type);
  const state = normalizeState(sp.state);
  const page = Math.max(1, Number.parseInt(sp.page, 10) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  let result = { colleges: [], total: null, has_more: false };
  try {
    result = await searchCollegesPage({ q, limit: PAGE_SIZE, offset, institutionType: type, state });
  } catch (err) {
    console.error('Failed fetching colleges page:', err.message);
  }
  const colleges = result.colleges || [];
  const total = result.total;
  const totalPages = total != null ? Math.max(1, Math.ceil(total / PAGE_SIZE)) : null;
  const windowPages = totalPages
    ? Array.from({ length: totalPages }, (_, i) => i + 1).filter(
        (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2
      )
    : [];

  return (
    <>
      <style>{`
        .colleges-header{margin-bottom:24px}
        .colleges-eyebrow{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--green,#0e9f6e);margin:0 0 8px}
        .colleges-title{font-family:var(--font-display);font-size:clamp(26px,5vw,34px);font-weight:800;color:var(--text);margin:0 0 8px;line-height:1.15}
        .colleges-subtitle{color:var(--sub);font-size:15px;line-height:1.6;margin:0;max-width:640px}
        .directory-tools{background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:16px;margin-bottom:20px}
        .directory-search{display:flex;flex-wrap:wrap;gap:10px}
        .directory-search input{flex:1 1 220px;min-width:0;padding:13px 16px;border:1px solid var(--border);border-radius:14px;background:var(--s2,#f6faf8);color:var(--text);font-size:15px}
        .directory-search select{flex:0 1 210px;min-width:0;padding:13px 14px;border:1px solid var(--border);border-radius:14px;background:var(--s2,#f6faf8);color:var(--text);font-size:15px}
        .directory-search button{padding:13px 20px;border:none;border-radius:14px;background:var(--green,#0e9f6e);color:#fff;font-weight:800;font-size:14px;cursor:pointer}
        .type-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
        .type-chip{padding:7px 14px;border-radius:999px;border:1px solid var(--border);color:var(--sub);font-size:13px;font-weight:700;text-decoration:none;background:var(--surface)}
        .type-chip.is-active{background:var(--green,#0e9f6e);border-color:var(--green,#0e9f6e);color:#fff}
        .directory-count{font-size:13px;color:var(--sub);margin:0 0 16px}
        .directory-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
        .directory-card{background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:22px;min-height:168px;display:flex;flex-direction:column;justify-content:space-between;transition:border-color .25s,transform .25s,box-shadow .25s;height:100%}
        .directory-card:hover{border-color:var(--green);transform:translateY(-2px);box-shadow:0 10px 24px rgba(0,180,216,.08)}
        .inst-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
        .inst-chip{font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:var(--s2,#eef6ff);color:var(--sub);border:1px solid var(--border);text-transform:capitalize}
        .inst-chip.type{background:linear-gradient(135deg,#22c3ee,#8b3dff);color:#fff;border:none}
        .card-college-name{font-size:16px;font-weight:700;line-height:1.4;color:var(--text);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:0}
        .directory-pagination{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin:28px 0 8px}
        .directory-pagination a,.directory-pagination span{padding:9px 14px;border-radius:12px;border:1px solid var(--border);font-size:13.5px;font-weight:700;color:var(--sub);text-decoration:none;background:var(--surface)}
        .directory-pagination .is-current{background:var(--green,#0e9f6e);border-color:var(--green,#0e9f6e);color:#fff}
        .directory-pagination .is-disabled{opacity:.45}
        @media(max-width:560px){.directory-grid{grid-template-columns:1fr}.directory-search button{padding:13px 14px}}
      `}</style>

      <header className="colleges-header">
        <p className="colleges-eyebrow">Notes Arena directory</p>
        <h1 className="colleges-title">Find your college or university</h1>
        <p className="colleges-subtitle">Search the directory, open your institution, and reach the material organised under it.</p>
      </header>

      <div className="directory-tools">
        <form className="directory-search" method="get" action="/notes/colleges" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Search by college, university or place…" aria-label="Search colleges and universities" />
          {type !== 'all' ? <input type="hidden" name="type" value={type} /> : null}
          <select name="state" defaultValue={state} aria-label="Filter by state">
            <option value="">All states</option>
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button type="submit">Search</button>
        </form>
        <nav className="type-chips" aria-label="Filter by institution type">
          {TYPES.map(([value, label]) => (
            <Link key={value} href={pageHref({ q, type: value, state, page: 1 })} className={`type-chip${type === value ? ' is-active' : ''}`} aria-current={type === value ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <p className="directory-count" aria-live="polite">
        {total != null
          ? `${total.toLocaleString()} institution${total === 1 ? '' : 's'}${q ? ` matching “${q}”` : ''}${state ? ` in ${state}` : ''}${totalPages > 1 ? ` · page ${page} of ${totalPages}` : ''}`
          : `${colleges.length} institution${colleges.length === 1 ? '' : 's'} on this page${state ? ` in ${state}` : ''}`}
      </p>

      {colleges.length === 0 ? (
        <NotesEmptyState
          title={q ? `No institution matches “${q}”${state ? ` in ${state}` : ''}` : state ? `No institutions listed in ${state} yet` : 'No institutions listed yet'}
          body="Try a shorter search, clear the type or state filter, or request that your college or university be added to the directory."
          href="/notes/colleges/add"
          cta="Request addition"
        />
      ) : (
        <div className="directory-grid">
          {colleges.map((c) => (
            <Link key={c.id} href={`/notes/colleges/${c.slug}`} style={{ textDecoration: 'none' }}>
              <div className="directory-card">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                  <InstitutionLogo name={c.name} logo_url={c.logo_url} size={56} radius={14} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className="card-college-name">{c.name}</h3>
                    <div className="inst-meta">
                      <span className="inst-chip type">{c.institution_type || 'College / University'}</span>
                      {(c.district || c.state || c.location) && <span className="inst-chip">{[c.district, c.state].filter(Boolean).join(', ') || c.location}</span>}
                      {c.verified && <span className="inst-chip">✓ Verified</span>}
                      {c.offered_count > 0 && <span className="inst-chip">{c.offered_count} courses</span>}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--sub)', fontWeight: 500, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                  <span>{c.university && c.university !== c.name ? c.university : 'View material'}</span>
                  <span className="material-symbols-rounded" style={{ fontSize: 18, color: 'var(--green)' }}>arrow_right_alt</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {(page > 1 || result.has_more) && (
        <nav className="directory-pagination" aria-label="Directory pages">
          {page > 1 ? (
            <Link href={pageHref({ q, type, state, page: page - 1 })}>← Previous</Link>
          ) : (
            <span className="is-disabled">← Previous</span>
          )}
          {windowPages.map((p, i) => (
            <React.Fragment key={p}>
              {i > 0 && windowPages[i - 1] < p - 1 ? <span aria-hidden="true">…</span> : null}
              {p === page ? (
                <span className="is-current" aria-current="page">{p}</span>
              ) : (
                <Link href={pageHref({ q, type, state, page: p })}>{p}</Link>
              )}
            </React.Fragment>
          ))}
          {result.has_more ? (
            <Link href={pageHref({ q, type, state, page: page + 1 })}>Next →</Link>
          ) : (
            <span className="is-disabled">Next →</span>
          )}
        </nav>
      )}

      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-start' }}>
        <Link href="/notes/colleges/add" className="btn-secondary" style={{ padding: '8px 16px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="material-symbols-rounded" style={{ fontSize: 18 }}>add</span>
          Can&apos;t find your college / university? Request Addition
        </Link>
      </div>
    </>
  );
}
