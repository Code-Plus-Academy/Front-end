import React from 'react';
import Link from 'next/link';

/**
 * Structural sections for Notes Arena, adapted (not copied) from a
 * Tron-reference landing pattern (ticker, hairlines, numbered tiles) and customised to
 * FocusGram: light, soft corners, mobile-first, real data only.
 * Copy describes only what the product actually does — no invented
 * counts, institutions or outcomes.
 */

const css = `
  .ns-section{margin:0 0 56px}
  .ns-eyebrow{font-size:11px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--sub);margin:0 0 10px}
  .ns-title{font-family:var(--font-display,inherit);font-size:clamp(1.7rem,3.6vw,2.6rem);font-weight:900;line-height:1.05;letter-spacing:-.03em;text-transform:uppercase;color:var(--text);margin:0 0 24px;max-width:720px}
  .ns-sub{color:var(--sub);font-size:14.5px;line-height:1.6;margin:-12px 0 24px;max-width:640px}
  .ns-grid{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--border);border-left:1px solid var(--border)}
  .ns-grid4{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--border);border-left:1px solid var(--border)}
  .ns-card{background:var(--surface);border-right:1px solid var(--border);border-bottom:1px solid var(--border);border-radius:0;padding:26px 24px;position:relative}
  .ns-card:before{content:'';position:absolute;top:0;left:0;width:34px;height:3px;background:linear-gradient(92deg,#22c3ee,#8b3dff,#ff3da6)}
  .ns-num{font-size:12px;font-weight:800;color:var(--sub);letter-spacing:.16em;margin-bottom:28px}
  .ns-card h3{font-size:17px;font-weight:800;color:var(--text);margin:0 0 8px;line-height:1.3}
  .ns-card p{font-size:13.5px;line-height:1.65;color:var(--sub);margin:0}
  .ns-contrast{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--border)}
  .ns-contrast .ns-card{border:0}
  .ns-contrast .ns-card ul{margin:12px 0 0;padding-left:18px;color:var(--sub);font-size:13.5px;line-height:1.9}
  .ns-contrast .is-library{background:#0b0830}
  .ns-contrast .is-library h3{color:#fff}
  .ns-contrast .is-library ul{color:rgba(255,255,255,.78)}
  .ns-dual{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--border);border-left:1px solid var(--border)}
  .ns-dual a{display:block;text-decoration:none;background:var(--surface);border-right:1px solid var(--border);border-bottom:1px solid var(--border);padding:30px 26px;transition:background .2s}
  .ns-dual a:hover{background:var(--s2)}
  .ns-dual h3{font-family:var(--font-display,inherit);font-size:24px;font-weight:850;letter-spacing:-.02em;color:var(--text);margin:0 0 8px}
  .ns-dual p{font-size:13.5px;color:var(--sub);line-height:1.65;margin:0 0 16px}
  .ns-cta{font-size:13px;font-weight:800;color:var(--text);border-bottom:2px solid #8b3dff;padding-bottom:2px}
  .ns-empty{border:1.5px dashed var(--border);border-radius:14px;padding:28px 22px;text-align:center;color:var(--sub);background:var(--surface);margin-bottom:56px}
  .ns-empty h3{color:var(--text);font-size:16px;margin:0 0 6px}
  .ns-empty p{font-size:13.5px;line-height:1.6;margin:0 auto 14px;max-width:440px}
  .ns-empty a{font-weight:800;color:var(--text);text-decoration:none;font-size:13.5px;border-bottom:2px solid #8b3dff}
  .ns-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 24px}
  .ns-step{border:1px solid var(--border);border-radius:12px;padding:14px 16px;background:var(--s2,#f6faf8)}
  .ns-step b{display:block;font-size:13.5px;color:var(--text);margin:4px 0 2px}
  .ns-step span{font-size:12.5px;color:var(--sub);line-height:1.5}
  @media(max-width:900px){.ns-grid4{grid-template-columns:repeat(2,1fr)}}
  @media(max-width:680px){.ns-grid,.ns-contrast,.ns-dual,.ns-steps{grid-template-columns:1fr}.ns-grid4{grid-template-columns:1fr}.ns-grid,.ns-grid4,.ns-dual{border-left:0}.ns-card,.ns-dual a{border-right:0;padding:22px 2px}.ns-contrast .ns-card{padding:22px 18px}}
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
        {items.map(([t, d], i) => (
          <div className="ns-card" key={t}><div className="ns-num">0{i + 1} / 03</div><h3>{t}</h3><p>{d}</p></div>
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
