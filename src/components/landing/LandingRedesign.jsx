'use client';
import { useEffect, useRef, useState } from 'react';
import { FEED_SHOT, NOTES_SHOT, QUICK_SHOT } from './shots';

const GRAD = 'linear-gradient(92deg,#22C3EE 0%,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6 100%)';
const INK = '#0B0830';

const STEPS = [
  { k: 'Share', t: 'Notes leave the drawer.', d: 'Three students, three notebooks. One tap each, and the notes stop living in a drawer — they enter one shared library.' },
  { k: 'Organise', t: 'Filed where you will find them.', d: 'Subject, chapter, topic. The note is shelved by what it teaches, not by who uploaded it or when.' },
  { k: 'Improve', t: 'Rough becomes readable.', d: 'Handwriting stays, but a clean summary and key points sit with it — the same note, easier to revise at 11 pm.' },
  { k: 'Discover', t: 'Found three ways.', d: 'Search it, get it recommended for your goal, or see it from your own class. One note, three honest paths to it.' },
  { k: 'Learn', t: 'Opened, finished, ticked.', d: 'You read it, you finish the chapter, the progress ring closes. Small proof that today moved.' },
  { k: 'Give back', t: 'Back to the three who shared.', d: 'The improved note returns to the same students — with thanks attached. Knowledge that circulates, grows.' },
];

const BENEFITS = [
  { img: NOTES_SHOT, alt: 'FocusGram Notes screen', k: 'Notes', t: 'The library your class builds', d: 'PDFs and handwritten notes by subject and chapter — read them, save them, revise from them offline.' },
  { img: QUICK_SHOT, alt: 'FocusGram Quick Bites screen', k: 'Quick Bites', t: 'One concept, one short video', d: 'Short videos that teach a single idea at a time, so a five-minute break still moves you forward.' },
  { img: FEED_SHOT, alt: 'FocusGram feed screen', k: 'Deep Bites & Articles', t: 'Depth when the topic asks for it', d: 'Longer videos and step-by-step articles for the chapters that cannot be rushed.' },
];

const FAQS = [
  ['What is FocusGram?', 'A social app built around learning: a feed, Quick Bites, Deep Bites, notes, articles and your study circle — all pointing at your goal instead of away from it.'],
  ['Who is it for?', 'Students in India first — school, college and competitive-exam learners — and anyone who opens their phone to learn one thing and wants to stay with it.'],
  ['Can I upload my own notes?', 'Yes. Upload notes and PDFs so other students can learn from them. Your content stays yours; FocusGram only displays it.'],
  ['Is Creator Studio ready?', 'Creator Studio exists in an early, basic form for uploading and managing content. It is improving, and we describe it honestly as basic today.'],
  ['How do I start?', 'Open FocusGram, pick your goal and subjects, and follow people learning the same things. Your first note or Quick Bite is one tap away.'],
];

function Wordmark() {
  return (
    <a href="/" className="flex items-center gap-2.5 shrink-0" aria-label="FocusGram home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/focusgram_logo.webp" alt="" width={36} height={36} className="rounded-[10px]" />
      <span className="text-[19px] font-bold tracking-tight" style={{ color: INK }}>Focus<span style={{ background: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Gram</span></span>
    </a>
  );
}

function Nav() {
  const [open, setOpen] = useState(false);
  const links = [['Notes', '/notes'], ['Explore', '/explore'], ['Articles', '/articles'], ['Download', '/download']];
  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl border-b border-slate-200/70">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        <Wordmark />
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
          {links.map(([label, href]) => (
            <a key={href} href={href} className="text-[15px] font-medium text-slate-600 hover:text-slate-950 transition-colors">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href="/login" className="hidden sm:inline-flex h-11 items-center px-4 text-[15px] font-semibold text-slate-700 hover:text-slate-950">Log in</a>
          <a href="/register" className="inline-flex h-11 items-center px-5 rounded-xl text-[15px] font-semibold text-white shadow-[0_8px_24px_-8px_rgba(139,61,255,.55)] hover:opacity-95 transition" style={{ background: GRAD }}>Start learning</a>
          <button className="md:hidden h-11 w-11 grid place-items-center rounded-xl border border-slate-200" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
          </button>
        </div>
      </div>
      {open && (
        <nav className="md:hidden border-t border-slate-100 bg-white px-5 py-3" aria-label="Mobile">
          {links.concat([['Log in', '/login']]).map(([label, href]) => (
            <a key={href} href={href} className="block py-3 text-[16px] font-medium text-slate-800 border-b border-slate-50 last:border-0">{label}</a>
          ))}
        </nav>
      )}
    </header>
  );
}

function Phone({ src, alt, className = '' }) {
  return (
    <div className={`relative mx-auto w-[min(300px,78vw)] rounded-[36px] bg-slate-950 p-[10px] shadow-[0_40px_80px_-32px_rgba(11,8,48,.45)] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="block w-full aspect-[340/850] object-cover object-top rounded-[28px]" loading="eager" />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(720px 420px at 18% -8%,rgba(34,195,238,.16),transparent 60%),radial-gradient(760px 460px at 88% 0%,rgba(255,61,166,.13),transparent 60%),linear-gradient(180deg,#FBFCFF 0%,#FFFFFF 70%)' }} />
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8 pt-14 sm:pt-24 pb-16 sm:pb-24 grid lg:grid-cols-[1.05fr_.95fr] gap-14 items-center">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[.14em] text-slate-500">For students across India</p>
          <h1 className="mt-5 text-[42px] leading-[1.04] sm:text-[56px] sm:leading-[1.05] font-semibold tracking-[-0.02em]" style={{ color: INK }}>
            Open your phone to learn. <span style={{ background: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Stay with it.</span>
          </h1>
          <p className="mt-6 max-w-[560px] text-[18px] leading-[1.65] text-slate-600">
            You came for one chapter, one concept, one note. FocusGram keeps the feed, the videos and your study circle pointed at that — so the scroll works for your goal, not against it.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="/register" className="inline-flex h-12 items-center px-7 rounded-xl text-[16px] font-semibold text-white shadow-[0_12px_32px_-10px_rgba(139,61,255,.6)] hover:-translate-y-px transition" style={{ background: GRAD }}>Start learning free</a>
            <a href="/explore" className="inline-flex h-12 items-center px-6 rounded-xl text-[16px] font-semibold text-slate-800 border border-slate-200 bg-white hover:border-slate-300 transition">See what students share</a>
          </div>
          <p className="mt-6 text-[14px] text-slate-500">Notes · Quick Bites · Deep Bites · Articles · Study circle</p>
        </div>
        <div className="relative">
          <div aria-hidden className="absolute inset-x-8 top-10 bottom-0 rounded-[40px]" style={{ background: 'linear-gradient(160deg,rgba(34,195,238,.18),rgba(139,61,255,.16) 55%,rgba(255,61,166,.16))' }} />
          <div className="relative flex items-end justify-center gap-4 sm:gap-6 px-2 pt-8">
            <Phone src={NOTES_SHOT} alt="FocusGram Notes — study notes by subject" className="hidden sm:block w-[210px] translate-y-6 rotate-[-3deg] opacity-95" />
            <Phone src={FEED_SHOT} alt="FocusGram feed — posts from your study circle" />
            <Phone src={QUICK_SHOT} alt="FocusGram Quick Bites — short concept videos" className="hidden sm:block w-[210px] translate-y-6 rotate-[3deg] opacity-95" />
          </div>
          <p className="relative mt-8 text-center text-[13px] text-slate-400">Real screens from the FocusGram app</p>
        </div>
      </div>
    </section>
  );
}

function Benefits() {
  return (
    <section className="mx-auto max-w-[1200px] px-5 sm:px-8 py-16 sm:py-24">
      <p className="text-[12px] font-bold uppercase tracking-[.14em] text-slate-500">Everything points the same way</p>
      <h2 className="mt-4 max-w-[640px] text-[32px] sm:text-[40px] leading-[1.12] font-semibold tracking-[-0.015em]" style={{ color: INK }}>One app for the moment you open your phone to learn something.</h2>
      <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {BENEFITS.map((b) => (
          <article key={b.k} className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_16px_-8px_rgba(11,8,48,.12)] hover:shadow-[0_20px_44px_-20px_rgba(11,8,48,.28)] hover:-translate-y-1 transition duration-300">
            <div className="overflow-hidden rounded-xl bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.img} alt={b.alt} loading="lazy" className="h-[240px] w-full object-cover object-top group-hover:scale-[1.03] transition duration-500" />
            </div>
            <p className="mt-6 text-[12px] font-bold uppercase tracking-[.14em]" style={{ color: '#8B3DFF' }}>{b.k}</p>
            <h3 className="mt-2 text-[20px] font-semibold" style={{ color: INK }}>{b.t}</h3>
            <p className="mt-2 text-[15px] leading-[1.65] text-slate-600">{b.d}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const STUDENTS = [['Aarav', 'Physics notes'], ['Sneha', 'Handwritten revision'], ['Rohan', 'Maths PDF']];

function FlowVisual({ step }) {
  const card = 'rounded-2xl border border-slate-200 bg-white shadow-[0_16px_40px_-20px_rgba(11,8,48,.3)]';
  return (
    <div className="relative h-[420px] sm:h-[460px]" aria-hidden>
      <div className="absolute left-0 right-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full" style={{ background: 'linear-gradient(90deg,rgba(34,195,238,.25),#8B3DFF,rgba(255,61,166,.35))' }} />
      <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-700 ease-out" style={{ left: `${8 + step * 16.8}%` }}>
        <div className="h-5 w-5 rounded-full border-4 border-white shadow-lg" style={{ background: GRAD }} />
      </div>
      {STEPS.map((s, i) => (
        <div key={s.k} className="absolute inset-0 grid place-items-center transition-all duration-500" style={{ opacity: step === i ? 1 : 0, transform: `translateY(${step === i ? 0 : 14}px)`, pointerEvents: 'none' }}>
          {i === 0 && (
            <div className="flex items-center gap-6 sm:gap-10">
              <div className="space-y-3">{STUDENTS.map(([n, w]) => <div key={n} className={`${card} px-4 py-3 w-[190px]`}><p className="text-[14px] font-semibold" style={{ color: INK }}>{n}</p><p className="text-[12px] text-slate-500">{w}</p></div>)}</div>
              <div className={`${card} px-5 py-6 text-center`}><p className="text-[28px]">📓</p><p className="mt-1 text-[13px] font-semibold" style={{ color: INK }}>One library</p></div>
            </div>
          )}
          {i === 1 && (
            <div className={`${card} w-[250px] p-5`}>
              <p className="text-[12px] font-bold uppercase tracking-widest text-slate-400">Filed under</p>
              {[['Subject', 'Physics'], ['Chapter', 'Rotational Motion'], ['Topic', 'Torque & inertia']].map(([a, b]) => (
                <div key={a} className="mt-3 flex justify-between border-b border-slate-100 pb-2 text-[14px]"><span className="text-slate-500">{a}</span><span className="font-semibold" style={{ color: INK }}>{b}</span></div>
              ))}
            </div>
          )}
          {i === 2 && (
            <div className={`${card} w-[260px] p-5 text-center`}>
              <p className="text-[15px] text-slate-500" style={{ fontFamily: 'cursive' }}>rough class notes, arrows everywhere…</p>
              <p className="my-3 text-[22px]" style={{ color: '#8B3DFF' }}>↓</p>
              <p className="text-[15px] font-semibold" style={{ color: INK }}>Clean summary + key points</p>
              <p className="mt-1 text-[13px] text-slate-500">Same note. Easier to revise.</p>
            </div>
          )}
          {i === 3 && (
            <div className="flex gap-3 sm:gap-4">
              {['Search', 'For your goal', 'From your class'].map((p, j) => (
                <div key={p} className={`${card} px-4 py-5 text-center w-[128px] sm:w-[150px] ${j === 1 ? 'ring-2 ring-violet-500' : ''}`}>
                  <p className="text-[14px] font-semibold" style={{ color: INK }}>{p}</p>
                  {j === 1 && <p className="mt-1 text-[12px] font-semibold" style={{ color: '#8B3DFF' }}>Best match</p>}
                </div>
              ))}
            </div>
          )}
          {i === 4 && (
            <div className={`${card} w-[250px] p-6 text-center`}>
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-full text-[30px] text-white" style={{ background: GRAD }}>✓</div>
              <p className="mt-4 text-[16px] font-semibold" style={{ color: INK }}>Chapter completed</p>
              <p className="mt-1 text-[13px] text-slate-500">Progress ring closed for today</p>
            </div>
          )}
          {i === 5 && (
            <div className="flex items-center gap-6 sm:gap-10">
              <div className={`${card} px-5 py-6 text-center`}><p className="text-[28px]">📓</p><p className="mt-1 text-[13px] font-semibold" style={{ color: INK }}>Improved note</p></div>
              <div className="space-y-3">{STUDENTS.map(([n]) => <div key={n} className={`${card} px-4 py-3 w-[190px] flex justify-between`}><span className="text-[14px] font-semibold" style={{ color: INK }}>{n}</span><span className="text-[12px] font-semibold" style={{ color: '#8B3DFF' }}>Thanks ♥</span></div>)}</div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function KnowledgeFlow() {
  const wrapRef = useRef(null);
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
    const update = () => {
      setPinned(mq.matches);
      if (!mq.matches || !wrapRef.current) return;
      const r = wrapRef.current.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      setStep(Math.min(5, Math.floor(p * 6)));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  const go = (i) => {
    if (!pinned || !wrapRef.current) { setStep(i); return; }
    const top = wrapRef.current.offsetTop + (i / 6) * (wrapRef.current.offsetHeight - window.innerHeight) + 4;
    window.scrollTo({ top, behavior: 'smooth' });
  };
  const s = STEPS[step];
  return (
    <section className="bg-[#FAFAFF] border-y border-slate-200/70">
      <div ref={wrapRef} className={pinned ? 'relative h-[320vh]' : 'relative'}>
        <div className={pinned ? 'sticky top-0 flex min-h-screen items-center' : ''}>
          <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 py-16 sm:py-24">
            <p className="text-[12px] font-bold uppercase tracking-[.14em] text-slate-500">How knowledge moves here</p>
            <div className="mt-8 grid lg:grid-cols-[.9fr_1.1fr] gap-10 items-center">
              <div>
                <p className="text-[14px] font-bold tracking-widest" style={{ color: '#8B3DFF' }}>0{step + 1} / 06 — {s.k.toUpperCase()}</p>
                <h2 className="mt-3 text-[32px] sm:text-[40px] leading-[1.12] font-semibold tracking-[-0.015em]" style={{ color: INK }}>{s.t}</h2>
                <p className="mt-4 max-w-[440px] text-[17px] leading-[1.65] text-slate-600">{s.d}</p>
                <div className="mt-8 flex gap-1.5" role="tablist" aria-label="Knowledge flow steps">
                  {STEPS.map((x, i) => (
                    <button key={x.k} onClick={() => go(i)} aria-label={`Step ${i + 1}: ${x.k}`} className="h-1.5 flex-1 max-w-[52px] rounded-full transition-all duration-500" style={{ background: i <= step ? GRAD : '#E2E8F0' }} />
                  ))}
                </div>
                <div className="mt-6 flex gap-2">
                  <button onClick={() => go(Math.max(0, step - 1))} disabled={step === 0} className="h-11 px-5 rounded-xl border border-slate-200 bg-white text-[14px] font-semibold disabled:opacity-40">← Prev</button>
                  <button onClick={() => go(Math.min(5, step + 1))} disabled={step === 5} className="h-11 px-5 rounded-xl border border-slate-200 bg-white text-[14px] font-semibold disabled:opacity-40">Next →</button>
                </div>
                {!pinned && (
                  <ol className="mt-8 space-y-3">
                    {STEPS.map((x, i) => (
                      <li key={x.k}><button onClick={() => setStep(i)} className={`w-full text-left rounded-xl border px-4 py-3 text-[15px] ${i === step ? 'border-violet-300 bg-white font-semibold' : 'border-slate-200 bg-white/60 text-slate-600'}`}>0{i + 1} {x.k} — {x.t}</button></li>
                    ))}
                  </ol>
                )}
              </div>
              <FlowVisual step={step} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Compare() {
  const rows = [
    ['You open the app for one chapter', 'You open it for one chapter — and the chapter is what you see'],
    ['Notes sit in chats, screenshots and drawers', 'Notes live in one library, filed by subject and chapter'],
    ['The scroll decides the next hour', 'Your goal decides what comes next'],
    ['Studying feels like leaving the fun', 'Your study circle is the fun'],
  ];
  return (
    <section className="mx-auto max-w-[1200px] px-5 sm:px-8 py-16 sm:py-24">
      <h2 className="max-w-[620px] text-[32px] sm:text-[40px] leading-[1.12] font-semibold tracking-[-0.015em]" style={{ color: INK }}>Same phone. Same evening. Different direction.</h2>
      <div className="mt-12 grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7">
          <p className="text-[12px] font-bold uppercase tracking-[.14em] text-slate-400">Without FocusGram</p>
          <ul className="mt-5 space-y-4">{rows.map(([a]) => <li key={a} className="flex gap-3 text-[16px] leading-relaxed text-slate-500"><span aria-hidden>—</span>{a}</li>)}</ul>
        </div>
        <div className="rounded-2xl border border-violet-200 p-7" style={{ background: 'linear-gradient(160deg,rgba(34,195,238,.07),rgba(139,61,255,.08) 55%,rgba(255,61,166,.07))' }}>
          <p className="text-[12px] font-bold uppercase tracking-[.14em]" style={{ color: '#8B3DFF' }}>With FocusGram</p>
          <ul className="mt-5 space-y-4">{rows.map(([, b]) => <li key={b} className="flex gap-3 text-[16px] leading-relaxed font-medium" style={{ color: INK }}><span aria-hidden style={{ color: '#8B3DFF' }}>✓</span>{b}</li>)}</ul>
        </div>
      </div>
      <p className="mt-8 text-[14px] text-slate-500">Creator Studio is available in an early, basic form for uploading and managing content — improving in the open, described honestly.</p>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="mx-auto max-w-[760px] px-5 sm:px-8 pb-16 sm:pb-24">
      <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.015em]" style={{ color: INK }}>Questions, answered plainly</h2>
      <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
        {FAQS.map(([q, a], i) => (
          <div key={q}>
            <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[17px] font-semibold" style={{ color: INK }}>
              {q}<span aria-hidden className="text-slate-400 text-[20px]">{open === i ? '−' : '+'}</span>
            </button>
            {open === i && <p className="pb-6 text-[16px] leading-[1.7] text-slate-600">{a}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-[1200px] px-5 sm:px-8 pb-20 sm:pb-28">
      <div className="relative overflow-hidden rounded-[28px] px-6 py-16 sm:p-20 text-center" style={{ background: `linear-gradient(135deg,#0B0830 0%,#241254 55%,#3B1160 100%)` }}>
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(560px 300px at 20% 0%,rgba(34,195,238,.35),transparent 60%),radial-gradient(560px 320px at 85% 100%,rgba(255,61,166,.32),transparent 60%)' }} />
        <div className="relative">
          <h2 className="mx-auto max-w-[620px] text-[32px] sm:text-[44px] leading-[1.12] font-semibold text-white">Your next scroll can point somewhere.</h2>
          <p className="mx-auto mt-5 max-w-[520px] text-[17px] leading-relaxed text-slate-300">Join students building one library of notes, concepts and momentum — together.</p>
          <a href="/register" className="mt-9 inline-flex h-12 items-center px-8 rounded-xl text-[16px] font-semibold text-white shadow-[0_16px_40px_-12px_rgba(255,61,166,.65)] hover:-translate-y-px transition" style={{ background: GRAD }}>Start learning free</a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const cols = [
    ['Product', [['Notes', '/notes'], ['Explore', '/explore'], ['Articles', '/articles'], ['Download', '/download']]],
    ['Company', [['About', '/about'], ['Creator Studio', '/creator'], ['Support', '/support']]],
    ['Resources', [['FAQ', '/faq'], ['Support', '/support'], ['Explore', '/explore']]],
    ['Legal', [['Terms', '/terms'], ['Privacy', '/privacy']]],
  ];
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-14 grid gap-10 md:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-[280px] text-[14px] leading-relaxed text-slate-500">Not Just Social. Social with Focus. Built for students who came to grow.</p>
        </div>
        {cols.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <p className="text-[12px] font-bold uppercase tracking-[.14em] text-slate-400">{title}</p>
            <ul className="mt-4 space-y-3">
              {links.map(([label, href]) => <li key={href}><a href={href} className="text-[15px] text-slate-600 hover:text-slate-950 transition-colors">{label}</a></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-slate-100">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-5 flex flex-wrap gap-3 items-center justify-between text-[13px] text-slate-400">
          <span>© {new Date().getFullYear()} FocusGram</span>
          <span>FOCUS · BUILD · CONNECT</span>
        </div>
      </div>
    </footer>
  );
}

export default function LandingRedesign() {
  return (
    <div className="min-h-screen bg-white font-sans antialiased selection:bg-violet-500 selection:text-white">
      <Nav />
      <main>
        <Hero />
        <Benefits />
        <KnowledgeFlow />
        <Compare />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
