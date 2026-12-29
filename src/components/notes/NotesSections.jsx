import React from 'react';
import Link from 'next/link';

/**
 * Structural sections for Notes Arena, adapted (not copied) from a
 * verb-led, numbered-journey reference pattern and customised to
 * FocusGram: light, soft corners, mobile-first, real data only.
 * Copy describes only what the product actually does — no invented
 * counts, institutions or outcomes.
 */

const css = `
  .ns-section{margin:0 0 48px}
  .ns-eyebrow{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--green,#0e9f6e);margin:0 0 8px}
  .ns-title{font-family:var(--font-display,inherit);font-size:clamp(22px,4vw,30px);font-weight:800;line-height:1.15;color:var(--text);margin:0 0 8px}
  .ns-sub{color:var(--sub);font-size:14.5px;line-height:1.6;margin:0 0 20px;max-width:640px}
  .ns-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
  .ns-grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
  .ns-card{background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:22px}
  .ns-num{font-size:13px;font-weight:800;color:var(--green,#0e9f6e);letter-spacing:.08em;margin-bottom:12px}
  .ns-card h3{font-size:16px;font-weight:750;color:var(--text);margin:0 0 6px;line-height:1.35}
  .ns-card p{font-size:13.5px;line-height:1.6;color:var(--sub);margin:0}
  .ns-contrast{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .ns-contrast .ns-card ul{margin:10px 0 0;padding-left:18px;color:var(--sub);font-size:13.5px;line-height:1.9}
  .ns-contrast .is-library{border-color:var(--green,#0e9f6e)}
  .ns-dual{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .ns-dual a{display:block;text-decoration:none;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:24px;transition:border-color .2s,transform .2s}
  .ns-dual a:hover{border-color:var(--green,#0e9f6e);transform:translateY(-2px)}
  .ns-dual h3{font-size:18px;font-weight:800;color:var(--text);margin:0 0 6px}
  .ns-dual p{font-size:13.5px;color:var(--sub);line-height:1.6;margin:0 0 14px}
  .ns-cta{font-size:13px;font-weight:800;color:var(--green,#0e9f6e)}
  .ns-empty{border:1.5px dashed var(--border);border-radius:20px;padding:28px 22px;text-align:center;color:var(--sub);background:var(--surface)}
  .ns-empty h3{color:var(--text);font-size:16px;margin:0 0 6px}
  .ns-empty p{font-size:13.5px;line-height:1.6;margin:0 auto 14px;max-width:440px}
  .ns-empty a{font-weight:800;color:var(--green,#0e9f6e);text-decoration:none;font-size:13.5px}
  .ns-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 24px}
  .ns-step{border:1px solid var(--border);border-radius:16px;padding:14px 16px;background:var(--s2,#f6faf8)}
  .ns-step b{display:block;font-size:13.5px;color:var(--text);margin:4px 0 2px}
  .ns-step span{font-size:12.5px;color:var(--sub);line-height:1.5}
  @media(max-width:900px){.ns-grid4{grid-template-columns:repeat(2,1fr)}}
  @media(max-width:680px){.ns-grid,.ns-contrast,.ns-dual,.ns-steps{grid-template-columns:1fr}.ns-grid4{grid-template-columns:1fr}.ns-card,.ns-dual a{padding:18px}}
`;

export function NotesBenefitTrio() {
  const items = [
    ['Find it by college', 'Material is organised under the college and university it belongs to, so you start from your own campus instead of a random feed.'],
    ['Find it by department', 'Browse fields and topics when you know the subject but not the exact title of the notes or paper you need.'],
    ['Reuse what helped', 'Notes, PYQs, cheatsheets and lab manuals uploaded by learners stay searchable for the next person who needs them.'],
  ];
  return (
    <section className="ns-section" aria-labelledby="ns-benefits">
      <style>{css}</style>
      <p className="ns-eyebrow">Why Notes Arena</p>
      <h2 className="ns-title" id="ns-benefits">One library, organised the way you study</h2>
      <div className="ns-grid">
        {items.map(([t, d]) => (
          <div className="ns-card" key={t}><h3>{t}</h3><p>{d}</p></div>
        ))}
      </div>
    </section>
  );
}

export function NotesJourney() {
  const steps = [
    ['01', 'Upload', 'Add a PDF or link — notes, a PYQ, a cheatsheet or a lab manual.'],
    ['02', 'Classify', 'Tag it with college, department, subject and semester so it can be found again.'],
    ['03', 'Discover', 'Search by title, subject or college, or browse the directory and departments.'],
    ['04', 'Reuse', 'Open the material, revise from it, and upload your own version for the next learner.'],
  ];
  return (
    <section className="ns-section" aria-labelledby="ns-journey">
      <style>{css}</style>
      <p className="ns-eyebrow">How it works</p>
      <h2 className="ns-title" id="ns-journey">From one upload to everyone&apos;s library</h2>
      <div className="ns-grid4">
        {steps.map(([n, t, d]) => (
          <div className="ns-card" key={n}><div className="ns-num">{n} / 04</div><h3>{t}</h3><p>{d}</p></div>
        ))}
      </div>
    </section>
  );
}

export function NotesContrast() {
  return (
    <section className="ns-section" aria-labelledby="ns-contrast">
      <style>{css}</style>
      <p className="ns-eyebrow">The difference</p>
      <h2 className="ns-title" id="ns-contrast">Scattered files, or one library?</h2>
      <div className="ns-contrast">
        <div className="ns-card">
          <h3>Scattered everywhere</h3>
          <ul>
            <li>Notes buried in chat threads and drive folders</li>
            <li>No idea which college or semester a file is for</li>
            <li>The same PYQ forwarded again every exam season</li>
          </ul>
        </div>
        <div className="ns-card is-library">
          <h3>In Notes Arena</h3>
          <ul>
            <li>Every material sits under its college and department</li>
            <li>Searchable by subject, semester and type</li>
            <li>One link you can share instead of re-forwarding files</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export function NotesDualPath() {
  return (
    <section className="ns-section" aria-labelledby="ns-paths">
      <style>{css}</style>
      <h2 className="ns-title" id="ns-paths">What do you want to do?</h2>
      <p className="ns-sub">Looking for material, or have something that helped you? Both paths start here.</p>
      <div className="ns-dual">
        <Link href="/notes/colleges">
          <h3>Browse material</h3>
          <p>Start from your college or university directory, or search across all of Notes Arena.</p>
          <span className="ns-cta">Browse colleges →</span>
        </Link>
        <Link href="/notes/upload">
          <h3>Upload material</h3>
          <p>Share notes, PYQs or a cheatsheet and classify it so others from your college can find it.</p>
          <span className="ns-cta">Upload material →</span>
        </Link>
      </div>
    </section>
  );
}

export function NotesEmptyState({ title, body, href, cta }) {
  return (
    <div className="ns-empty">
      <style>{css}</style>
      <h3>{title}</h3>
      <p>{body}</p>
      {href && cta ? <Link href={href}>{cta} →</Link> : null}
    </div>
  );
}

export function UploadSteps() {
  const steps = [
    ['01 · Upload', 'Add your PDF file or a Drive / YouTube / GitHub link.'],
    ['02 · Classify', 'Pick college, department, subject and semester.'],
    ['03 · Publish', 'It appears in the library for learners to find and reuse.'],
  ];
  return (
    <div className="ns-steps" aria-label="Upload steps">
      <style>{css}</style>
      {steps.map(([t, d]) => (
        <div className="ns-step" key={t}><div className="ns-num" style={{ marginBottom: 0 }}>{t.split(' ')[0]}</div><b>{t.split('· ')[1]}</b><span>{d}</span></div>
      ))}
    </div>
  );
}
