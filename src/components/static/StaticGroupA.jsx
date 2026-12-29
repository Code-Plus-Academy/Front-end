'use client';
import { useEffect, useMemo, useState } from 'react';
import api from '@/src/api/axios';
import toast from 'react-hot-toast';
import { recordConsivaFormConsent } from '@/src/utils/consivaConsent';
import { useAuth } from '@/src/context/AuthContext';
import initialBuildersData from '@/src/data/builders.json';
import { SocialIcon, SocialIconLink, socialLinksFor } from '@/src/components/static/SocialIcons';

// Static pages group A — Polygon-style redesign (PR #96 preview, local only).
// Content/links/APIs preserved from branch feat/landing-redesign-polygon-level
// (f39dda5): src/views/{AboutUs,Builders,Contributors,Partners}.jsx,
// app/career/page.jsx, src/data/builders.json. No invented people, metrics or
// claims. Creator Studio and hiring are described honestly as early/basic.
// HelpLegal.jsx does not export its Shell, so the header/footer below copy its
// structure (same footer columns/social) instead of editing that file.
const INK = '#1F2430', LINE = '#E8E2F2', PAPER = '#FFFBF4';
const MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';
const GRAD = 'linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)';
const CSS = `
.sg *{box-sizing:border-box}.sg a{text-decoration:none;color:inherit}
.sg-frame{max-width:1440px;margin:0 auto;border-left:1px solid ${LINE};border-right:1px solid ${LINE}}
.sg-gridbg{background-image:linear-gradient(to right,rgba(31,36,48,.075) 1px,transparent 1px),linear-gradient(to bottom,rgba(31,36,48,.04) 1px,transparent 1px);background-size:calc(100%/12) 100%,100% 96px}
.sg-eyebrow{font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7A6AA0}
.sg-h1{font-size:64px;line-height:1.04;letter-spacing:-.03em;font-weight:600;margin:0}
.sg-h2{font-size:34px;letter-spacing:-.02em;font-weight:600;margin:0}
.sg-card{display:block;background:#fff;border:1px solid ${LINE};border-radius:18px;padding:28px;transition:all .2s ease}
a.sg-card:hover{border-color:#C9B8F2;transform:translateY(-3px);box-shadow:0 16px 40px rgba(139,61,255,.12)}
.sg-cols{display:grid;gap:20px}.sg-3{grid-template-columns:repeat(3,1fr)}.sg-4{grid-template-columns:repeat(4,1fr)}.sg-2{grid-template-columns:repeat(2,1fr)}
.sg-pill{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border:1px solid ${LINE};border-radius:99px;background:#fff;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;color:${INK}}
.sg-pill[aria-pressed="true"]{background:${GRAD};color:#fff;border-color:transparent}
.sg-chip{display:inline-block;padding:5px 12px;border:1px solid ${LINE};border-radius:99px;font-size:12.5px;background:#fff;margin:0 6px 6px 0}
.sg-input,.sg-select,.sg-textarea{width:100%;padding:14px 18px;border:1px solid ${LINE};border-radius:14px;font-size:16px;background:#fff;color:${INK};font-family:inherit}
.sg-select{appearance:none;-webkit-appearance:none;padding-right:44px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236D28D9' stroke-width='2.4'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 16px center;cursor:pointer}
.sg-input:focus,.sg-select:focus,.sg-textarea:focus{outline:2px solid #8B3DFF;outline-offset:1px;border-color:#8B3DFF}
.sg-label{display:block;font-family:${MONO};font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#555;margin-bottom:8px}
.sg-btn{display:inline-block;padding:15px 30px;border-radius:16px;background:${GRAD};color:#fff!important;font-weight:700;border:0;cursor:pointer;font-size:16px;font-family:inherit}
.sg-btn-ghost{display:inline-block;padding:15px 30px;border-radius:16px;border:1px solid ${LINE};background:#fff;font-weight:700;color:#6D28D9!important}
.sg-acc{border-bottom:1px solid ${LINE}}.sg-acc>button{width:100%;display:flex;justify-content:space-between;gap:16px;padding:20px 4px;background:none;border:0;font:inherit;font-weight:700;cursor:pointer;text-align:left;color:${INK}}
.sg-footlink{display:block;padding:7px 0;font-size:15px;color:#333;transition:all .15s}.sg-footlink:hover{color:#6D28D9;transform:translateX(4px)}
.sg-footer-mobile{display:none}
@media(max-width:1023px){.sg-footer-cols{grid-template-columns:repeat(3,1fr)!important}.sg-footer-top{grid-template-columns:1fr!important}.sg-4{grid-template-columns:repeat(2,1fr)}}
@media(max-width:900px){.sg-detail{grid-template-columns:1fr!important}.sg-h1{font-size:40px}.sg-h2{font-size:28px}.sg-3,.sg-2{grid-template-columns:1fr}.sg-pad{padding-left:20px!important;padding-right:20px!important}.sg-nav{display:none!important}}

.sg-team-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.sg-team-card{background:#fff;border:1px solid ${LINE};border-radius:20px;overflow:hidden;transition:all .2s ease;display:flex;flex-direction:column}
.sg-team-card:hover{border-color:#C9B8F2;transform:translateY(-3px);box-shadow:0 16px 40px rgba(139,61,255,.12)}
.sg-team-photo{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;background:#F3EEFC}
.sg-team-initials{display:flex;width:100%;aspect-ratio:4/5;background:${GRAD};color:#fff;align-items:center;justify-content:center;font-weight:800;font-size:56px}
@media(max-width:1100px){.sg-team-grid{grid-template-columns:repeat(3,1fr)}}
@media(max-width:900px){.sg-team-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:560px){.sg-team-grid{grid-template-columns:1fr}.sg-team-photo,.sg-team-initials{aspect-ratio:16/11}}
/* Polygon Meet-the-team (screenshots 2026-12-25): leadership tag, grid,
   staggered cut-corner cards, name left, round B/W photo right, socials+role
   at the bottom. Softened with the FocusGram gradient. */
.sg-wordmark-svg{height:clamp(20px,2vw,24px);width:auto;display:block;flex-shrink:0}
.sg-team-hero{padding:44px 64px 32px;width:100%}
.sg-team-head{display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:end;width:100%}
.sg-team-tag{display:inline-block;border:1px solid #B9A8DC;padding:5px 10px;font-family:${MONO};font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#555;background:rgba(255,255,255,.7);margin:0 0 12px}
.sg-team-title{display:block;font-size:56px;line-height:1.02;letter-spacing:-.03em;font-weight:600;margin:0}
.sg-team-sub{border-top:1px solid #C9B8F2;padding-top:14px;font-size:21px;line-height:1.35;color:#333;justify-self:end;width:100%;margin:0}
.sg-team-meta{display:flex;flex-wrap:wrap;gap:6px 20px;align-items:baseline;width:100%;margin-top:22px;padding-top:14px;border-top:1px solid ${LINE}}
.sg-team-meta p{margin:0}
.sg-team-sub span{color:#8A7FA8}
.sg-team-grid2{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;padding-bottom:120px}
.sg-team-grid2>*:nth-child(3n+2){transform:translateY(56px)}
.sg-team-grid2>*:nth-child(3n){transform:translateY(112px)}
.sg-team-grid2.sg-team-single{grid-template-columns:minmax(0,760px);justify-content:center;padding-bottom:8px}
.sg-team-grid2.sg-team-single>*{transform:none}
.sg-tcard{position:relative;filter:drop-shadow(0 14px 30px rgba(139,61,255,.10));transition:filter .2s ease}
.sg-tcard:hover{filter:drop-shadow(0 20px 42px rgba(139,61,255,.20))}
.sg-tcard::before{content:"";position:absolute;top:-7px;left:-4px;border:5px solid transparent;border-bottom-color:#8B3DFF;border-left-color:#8B3DFF;z-index:2}
.sg-tcard-border{clip-path:polygon(38px 0,100% 0,100% calc(100% - 38px),calc(100% - 38px) 100%,0 100%,0 38px);background:linear-gradient(135deg,rgba(34,195,238,.55),rgba(139,61,255,.55) 55%,rgba(255,61,166,.55));padding:1px}
.sg-tcard-in{clip-path:polygon(37px 0,100% 0,100% calc(100% - 37px),calc(100% - 37px) 100%,0 100%,0 37px);background:linear-gradient(160deg,#fff 55%,#F6F0FF);padding:34px 36px 30px;min-height:250px;display:flex;flex-direction:column}
.sg-team-single .sg-tcard-in{padding:44px 48px 38px;min-height:320px}
.sg-tcard-top{display:flex;justify-content:space-between;gap:20px;align-items:flex-start}
.sg-tcard-name{font-size:34px;line-height:1.12;letter-spacing:-.02em;font-weight:600;margin:0}
.sg-team-single .sg-tcard-name{font-size:46px}
.sg-tcard-photo{flex:0 0 auto;width:118px;height:118px;border-radius:50%;padding:3px;background:${GRAD}}
.sg-team-single .sg-tcard-photo{width:150px;height:150px}
.sg-tcard-photo img,.sg-tcard-photo span{display:flex;width:100%;height:100%;border-radius:50%;object-fit:cover;filter:grayscale(1);background:#EDE7FA;color:#6D28D9;align-items:center;justify-content:center;font-weight:800;font-size:34px}
.sg-tcard-bottom{display:flex;gap:18px;align-items:flex-end;margin-top:auto;padding-top:34px}
.sg-tcard-socials{display:flex;flex-direction:column;gap:0}
.sg-tcard-socials{position:relative;z-index:2}
.sg-tcard-socials a{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border:1px solid #C9B8F2;border-radius:11px;background:#fff;color:#3B2A6B;margin-top:6px;transition:all .18s ease}
.sg-tcard-socials a:first-child{margin-top:0}
.sg-tcard-socials a:hover,.sg-tcard-socials a:focus-visible{background:${GRAD};border-color:transparent;color:#fff;transform:translateY(-2px);box-shadow:0 10px 22px rgba(139,61,255,.28);outline:none}
/* Whole card opens the expanded builder profile (stretched link);
   social/@handle links sit above it and keep their own destination. */
.sg-tcard-link::after{content:"";position:absolute;inset:0;z-index:1;cursor:pointer}
.sg-tcard:focus-within{filter:drop-shadow(0 20px 42px rgba(139,61,255,.28))}
.sg-tcard-link:focus-visible{outline:none}
.sg-tcard-above{position:relative;z-index:2}
.sg-detail-social{display:flex;align-items:center;gap:12px;font-weight:700;color:#3B2A6B;padding:10px 14px;border:1px solid ${LINE};border-radius:14px;background:#fff;transition:all .18s ease}
.sg-detail-social:hover,.sg-detail-social:focus-visible{border-color:transparent;color:#fff;background:${GRAD};transform:translateY(-1px);outline:none}
.sg-tcard-role{font-size:14.5px;color:#333;margin:0}
.sg-tcard-role small{display:block;font-family:${MONO};font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#7A6AA0;margin-bottom:4px}
.sg-tcard-more{border-top:1px solid ${LINE};margin-top:22px;padding-top:18px;font-size:14.5px;line-height:1.65;color:#444}
@media(max-width:1023px){.sg-team-grid2{grid-template-columns:repeat(2,1fr);padding-bottom:64px}.sg-team-grid2>*:nth-child(3n+2),.sg-team-grid2>*:nth-child(3n){transform:none}.sg-team-grid2>*:nth-child(2n){transform:translateY(44px)}.sg-team-grid2.sg-team-single>*{transform:none}}
@media(max-width:760px){.sg-team-hero{padding:28px 20px 24px}.sg-team-head{grid-template-columns:1fr;gap:14px}.sg-team-tag{margin-bottom:10px}.sg-team-title{font-size:40px}.sg-team-sub{justify-self:start;font-size:18px;padding-top:12px}.sg-team-meta{margin-top:16px;padding-top:12px;gap:4px 14px}.sg-team-grid2{grid-template-columns:1fr;padding-bottom:8px}.sg-team-grid2>*{transform:none!important}.sg-tcard-in,.sg-team-single .sg-tcard-in{padding:28px 24px 24px;min-height:0}.sg-tcard-name,.sg-team-single .sg-tcard-name{font-size:29px}.sg-tcard-photo,.sg-team-single .sg-tcard-photo{width:92px;height:92px}}
@media(max-width:640px){.sg-4{grid-template-columns:1fr}.sg-footer-cols{display:none!important}.sg-footer-mobile{display:block}}
`;

const FOOT_COLS = [
  ['Product', [['Feed', '/feed'], ['Explore', '/explore'], ['Quick Bites', '/shorts'], ['Deep Bites', '/videos'], ['Notes', '/notes'], ['Articles', '/articles']]],
  ['Explore', [['Material library', '/notes'], ['Explore topics', '/explore'], ['Search', '/search'], ['Community', '/network'], ['FAQ', '/faq']]],
  ['Create / Studio', [['Creator Studio', '/creator'], ['Share your notes', '/register'], ['Download the app', '/download'], ['Start learning free', '/register']]],
  ['Learn & Support', [['Help Centre', '/help'], ['FAQ', '/faq'], ['Contact support', '/support'], ['Download help', '/download']]],
  ['Company', [['About FocusGram', '/about'], ['Instagram — @_focusgram', 'https://www.instagram.com/_focusgram'], ['Creator Studio', '/creator'], ['Download', '/download']]],
  ['Legal', [['Legal hub', '/legal'], ['Terms', '/terms'], ['Privacy', '/privacy'], ['Cookie policy', '/cookie-policy'], ['Copyright', '/copyright-policy'], ['Grievance Officer', '/legal/grievance-officer']]],
];

function SiteFooter() {
  const [open, setOpen] = useState(0);
  return (
    <footer style={{ background: '#fff', borderTop: `1px solid ${LINE}` }}>
      <div className="sg-gridbg" style={{ backgroundColor: '#fff' }}>
        <div className="sg-footer-top" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', borderBottom: `1px solid ${LINE}` }}>
          <div className="sg-pad" style={{ padding: '64px 48px' }}>
            <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}><img src="/focusgram_logo.webp" alt="" width={38} height={38} style={{ borderRadius: 11 }} /><img src="/focusgram-logo.svg" alt="FocusGram" className="sg-wordmark-svg" loading="lazy" /></a>
            <p style={{ fontSize: 16, lineHeight: 1.65, color: '#333', maxWidth: 380, marginTop: 20 }}>Not Just Social. Social with Focus. Built for everyone who came to grow — posts, material and people pointing the same way.</p>
            <p style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a href="https://www.instagram.com/_focusgram" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 20px', border: `1px solid ${LINE}`, borderRadius: 99, fontFamily: MONO, fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', background: '#fff' }}>Instagram — @_focusgram</a>
              <a href="/download" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 20px', border: `1px solid ${LINE}`, borderRadius: 99, fontFamily: MONO, fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', background: '#fff' }}>Get the app</a>
            </p>
          </div>
          <div className="sg-pad" style={{ padding: '64px 48px', borderLeft: `1px solid ${LINE}` }}>
            <p className="sg-eyebrow">Start today</p>
            <p style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-.02em', margin: '16px 0 0' }}>Your next scroll can point somewhere.</p>
            <form action="/register" method="get" style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
              <input type="email" name="email" placeholder="Your email" aria-label="Your email" style={{ flex: '1 1 220px', height: 54, padding: '0 20px', border: `1px solid ${LINE}`, borderRadius: 16, fontSize: 16, background: '#fff', color: INK }} />
              <button type="submit" style={{ height: 54, cursor: 'pointer', padding: '0 28px', border: 0, borderRadius: 16, background: GRAD, color: '#fff', fontWeight: 700 }}>Start learning free</button>
            </form>
            <p style={{ fontSize: 13, color: '#666', marginTop: 14 }}>Free to start. Your content stays yours.</p>
          </div>
        </div>
        <div className="sg-footer-cols" style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', borderBottom: `1px solid ${LINE}` }}>
          {FOOT_COLS.map(([title, links], i) => (
            <nav key={title} aria-label={title} style={{ padding: '48px 28px 56px', borderLeft: i ? `1px solid ${LINE}` : 'none' }}>
              <p className="sg-eyebrow">{title}</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '20px 0 0' }}>{links.map(([l, h]) => (<li key={l + h}><a className="sg-footlink" href={h}>{l}</a></li>))}</ul>
            </nav>
          ))}
        </div>
        <div className="sg-footer-mobile">
          {FOOT_COLS.map(([title, links], i) => (
            <div key={title} className="sg-acc">
              <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} style={{ padding: '20px 24px' }}>{title}<span aria-hidden>{open === i ? '−' : '+'}</span></button>
              {open === i && <ul style={{ listStyle: 'none', padding: '0 24px 20px', margin: 0 }}>{links.map(([l, h]) => (<li key={l + h}><a className="sg-footlink" href={h} style={{ fontSize: 16, padding: '10px 0' }}>{l}</a></li>))}</ul>}
            </div>
          ))}
        </div>
        <div className="sg-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', padding: '24px 48px', fontFamily: MONO, fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', color: '#555' }}>
          <span>© {new Date().getFullYear()} FocusGram</span><span>FOCUS · BUILD · CONNECT</span>
          <span><a href="/legal">Legal</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/terms">Terms</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/privacy">Privacy</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/cookie-policy">Cookies</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/help">Help</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/support">Support</a></span>
        </div>
      </div>
    </footer>
  );
}

const NAV = [['About', '/about'], ['Builders', '/builders'], ['Contributors', '/contributors'], ['Collaborate', '/partners'], ['Resources', '/resources'], ['Career', '/career']];
function Shell({ eyebrow, title, sub, hero, children }) {
  return (
    <div className="sg" style={{ background: PAPER, color: INK, fontFamily: 'Inter,system-ui,sans-serif' }}>
      <style>{CSS}</style>
      <div className="sg-frame">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 64, padding: '0 24px', borderBottom: `1px solid ${LINE}`, background: '#fff' }}>
          <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}><img src="/focusgram_logo.webp" alt="" width={34} height={34} style={{ borderRadius: 10 }} /><img src="/focusgram-logo.svg" alt="FocusGram" className="sg-wordmark-svg" loading="eager" /></a>
          <nav className="sg-nav" style={{ display: 'flex', gap: 24, fontFamily: MONO, fontSize: 12, letterSpacing: '.14em', textTransform: 'uppercase' }}>
            {NAV.map(([l, h]) => <a key={h} href={h}>{l}</a>)}
          </nav>
        </header>
        {hero || (
        <section className="sg-gridbg sg-pad" style={{ padding: '80px 64px 56px', borderBottom: `1px solid ${LINE}` }}>
          <p className="sg-eyebrow">{eyebrow}</p>
          <h1 className="sg-h1" style={{ marginTop: 16 }}>{title}</h1>
          <p style={{ fontSize: 18, lineHeight: 1.6, maxWidth: 680, marginTop: 20 }}>{sub}</p>
        </section>)}
        {children}
        <SiteFooter />
      </div>
    </div>
  );
}
function Section({ eyebrow, title, children, style }) {
  return (
    <section className="sg-pad" style={{ padding: '56px 64px', ...style }}>
      {eyebrow && <p className="sg-eyebrow">{eyebrow}</p>}
      {title && <h2 className="sg-h2" style={{ margin: '12px 0 28px' }}>{title}</h2>}
      {children}
    </section>
  );
}
function Accordion({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 18, padding: '4px 28px' }}>
      {items.map(([q, a], i) => (
        <div key={q} className="sg-acc" style={i === items.length - 1 ? { borderBottom: 0 } : undefined}>
          <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><span>{q}</span><span aria-hidden>{open === i ? '−' : '+'}</span></button>
          {open === i && <p style={{ fontSize: 16, lineHeight: 1.7, color: '#444', margin: '0 0 20px', maxWidth: 760 }}>{a}</p>}
        </div>
      ))}
    </div>
  );
}
function CrossBanner({ text, linkLabel, href }) {
  return (
    <div className="sg-pad" style={{ padding: '28px 64px 0' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: '18px 24px' }}>
        <span style={{ fontSize: 15 }}>{text}</span>
        <a href={href} style={{ fontWeight: 700, color: '#6D28D9' }}>{linkLabel} →</a>
      </div>
    </div>
  );
}
function CtaBand({ title, sub, primary, secondary }) {
  return (
    <div style={{ borderRadius: 20, padding: 40, background: GRAD, color: '#fff', display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'space-between', alignItems: 'center' }}>
      <div><h2 style={{ fontSize: 30, margin: 0, letterSpacing: '-.02em' }}>{title}</h2>
        <p style={{ margin: '10px 0 0', fontSize: 16, lineHeight: 1.6, maxWidth: 560 }}>{sub}</p></div>
      <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: 0 }}>
        {primary && <a href={primary[1]} style={{ background: '#fff', color: '#6D28D9', fontWeight: 800, padding: '16px 30px', borderRadius: 16 }}>{primary[0]}</a>}
        {secondary && <a href={secondary[1]} style={{ border: '1px solid rgba(255,255,255,.7)', color: '#fff', fontWeight: 700, padding: '16px 30px', borderRadius: 16 }}>{secondary[0]}</a>}
      </p>
    </div>
  );
}

/* ---------------- About (src/views/AboutUs.jsx) ---------------- */
const ABOUT_FORMATS = [
  ['Quick Bites', 'Short', 'One concept'], ['Deep Bites', 'Long', 'Go deeper'],
  ['Notes', 'Revise', 'PDF & study material'], ['Articles', 'Read', 'Step by step'],
];
const ABOUT_PILLARS = [
  ['Material', 'Material worth keeping', 'Research papers, PDFs and long material shared by people, organised so you can find and revisit them.', '/notes'],
  ['Creator Studio', 'Creator Studio (early)', 'A basic studio, still being built, to upload videos, articles and notes.', '/creator'],
  ['Articles', 'Articles that explain', 'Longer reads that explain a topic step by step, written by creators and experts.', '/explore'],
  ['Feed & Messages', 'Your people', 'A feed and messages built around people and topics you chose, so social time points somewhere.', '/feed'],
];
const ABOUT_VALUES = [
  ['Direction first', 'The scroll should take you closer to your goal, not away from it.'],
  ['Made with everyone', 'Material and resources come from people sharing what helped them.'],
  ['Simple to use', 'Clear screens, readable text and a layout designed for phones first.'],
];
export function AboutPage() {
  return (
    <Shell eyebrow="Who we are" title="Not Just Social. Social with Focus."
      sub="FocusGram is a focused social platform for everyone, built to grow with you. Feed, Quick Bites, Deep Bites, material and articles — with your people around your interests.">
      <Section>
        <div className="sg-cols sg-4">
          {ABOUT_FORMATS.map(([label, value, change]) => (
            <div key={label} className="sg-card">
              <p className="sg-eyebrow">{change}</p>
              <p style={{ fontSize: 32, fontWeight: 600, letterSpacing: '-.02em', margin: '12px 0 4px' }}>{value}</p>
              <p style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', color: '#555', margin: 0 }}>{label}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section eyebrow="What is inside" title="One app, one direction." style={{ paddingTop: 0 }}>
        <div className="sg-cols sg-2">
          {ABOUT_PILLARS.map(([badge, title, desc, href]) => (
            <a key={title} className="sg-card" href={href}>
              <p className="sg-eyebrow">{badge}</p>
              <h3 style={{ fontSize: 24, letterSpacing: '-.02em', margin: '12px 0 8px' }}>{title}</h3>
              <p style={{ fontSize: 15, lineHeight: 1.65, color: '#444', margin: 0 }}>{desc}</p>
              <p style={{ marginTop: 18, fontWeight: 700, color: '#6D28D9' }}>Explore Feature →</p>
            </a>
          ))}
        </div>
      </Section>
      <Section eyebrow="Our mission" title="Built for everyone who wants to grow" style={{ paddingTop: 0 }}>
        <p style={{ fontSize: 17, lineHeight: 1.7, maxWidth: 760, margin: '0 0 28px' }}>
          You open your phone to learn one thing, and the scroll takes you somewhere else. FocusGram keeps the social part — people, videos, chat — and gives it direction: every card should take you closer to your goal.
        </p>
        <Accordion items={ABOUT_VALUES} />
        <div style={{ marginTop: 48 }}>
          <CtaBand title="Ready to try FocusGram?" sub="Explore material, watch a Quick Bite, read an article, or meet your people."
            primary={['Get Started Free', '/register']} secondary={['Explore FocusGram', '/explore']} />
        </div>
      </Section>
    </Shell>
  );
}

/* ---------------- Builders / Team (src/views/Builders.jsx) ---------------- */
const BUILDER_CATEGORIES = [
  ['all', 'All Builders'], ['founders', 'Founders & Core'], ['engineering', 'Engineering'],
  ['design', 'Design & Product'], ['alumni', 'Past Team & Alumni'],
];
const BUILDER_FACTS = [
  ['Engineering', 'In-house', 'Web • Mobile • Backend'],
  ['What we build', 'Feed, Notes, Studio', 'Quick Bites • Deep Bites • Articles'],
  ['Philosophy', 'Focus', 'Direction over distraction'],
  ['Community', 'Open Access', 'Built For Everyone'],
];
const initials = (name = '') => name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

/* Actual builders API: GET /api/stats/builders (Back-end backend/routes/stats.js)
   reads team_builders and returns { builders: [{ id, name, role, teamCategory,
   status, avatar, bio, contributions, skills, socials, display_order }] },
   or { builders: [] } when the table is empty/unavailable. JSON columns may
   arrive parsed or as strings, so normalize before rendering. The confirmed
   builders.json entry is only a fallback / field filler — live API values win. */
const parseMaybeJson = (v) => {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
};
const toStringArray = (v) => {
  const parsed = parseMaybeJson(v);
  if (!Array.isArray(parsed)) return typeof parsed === 'string' && parsed ? [parsed] : [];
  return parsed.map((x) => (typeof x === 'string' ? x : (x?.title || x?.name || x?.skill || ''))).filter(Boolean);
};
const toObject = (v) => {
  const parsed = parseMaybeJson(v);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
};
const builderSlug = (name = '') => name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function normalizeBuilder(raw = {}) {
  const fallback = (initialBuildersData || []).find((x) =>
    String(x.id).toLowerCase() === String(raw.id ?? '').toLowerCase()
    || (raw.name && x.name.toLowerCase() === String(raw.name).toLowerCase())) || {};
  const pick = (key, alt) => {
    const v = raw[key] ?? (alt ? raw[alt] : undefined);
    return v === undefined || v === null || v === '' ? fallback[key] : v;
  };
  const skills = toStringArray(raw.skills);
  const contributions = toStringArray(raw.contributions);
  return {
    ...fallback,
    id: fallback.id || raw.id || builderSlug(raw.name || fallback.name || ''),
    name: pick('name') || '',
    role: pick('role') || '',
    teamCategory: pick('teamCategory', 'team_category') || 'engineering',
    status: pick('status') || '',
    avatar: pick('avatar', 'avatar_url') || '',
    bio: pick('bio') || '',
    skills: skills.length ? skills : toStringArray(fallback.skills),
    contributions: contributions.length ? contributions : toStringArray(fallback.contributions),
    socials: { ...toObject(fallback.socials), ...toObject(raw.socials) },
    keyContributions: Array.isArray(raw.keyContributions) && raw.keyContributions.length ? raw.keyContributions : (fallback.keyContributions || []),
    currentlyWorkingOn: Array.isArray(raw.currentlyWorkingOn) && raw.currentlyWorkingOn.length ? raw.currentlyWorkingOn : (fallback.currentlyWorkingOn || []),
    statusBadges: Array.isArray(raw.statusBadges) && raw.statusBadges.length ? raw.statusBadges : (fallback.statusBadges || []),
  };
}
function useBuilders() {
  const [builders, setBuilders] = useState(() => (Array.isArray(initialBuildersData) ? initialBuildersData.map(normalizeBuilder) : []));
  const [source, setSource] = useState('loading'); // loading | live | fallback
  useEffect(() => {
    let alive = true;
    const apply = (rows) => {
      if (!alive) return false;
      if (Array.isArray(rows) && rows.length > 0) {
        setBuilders(rows.map(normalizeBuilder).filter((b) => b.name));
        setSource('live');
        return true;
      }
      return false;
    };
    // Same-origin proxy first: direct api.codeplusacademy.in calls are
    // CORS-blocked on preview hosts, which hid 3 of the 4 live builders.
    fetch('/api/builders', { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => { if (!apply(data?.builders)) throw new Error('empty'); })
      .catch(() => api.get('/stats/builders')
        .then((res) => { if (!apply(res.data?.builders) && alive) setSource('fallback'); })
        .catch(() => { if (alive) setSource('fallback'); }));
    return () => { alive = false; };
  }, []);
  return [builders, source];
}

export function BuildersPage() {
  const [buildersList, buildersSource] = useBuilders();
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const filtered = buildersList.filter((b) => {
    const category = b.teamCategory || b.team_category || 'engineering';
    const matchesTab = activeTab === 'all' ? true
      : activeTab === 'alumni' ? (b.status || '').toLowerCase().includes('past')
      : category === activeTab;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || (b.name || '').toLowerCase().includes(q) || (b.role || '').toLowerCase().includes(q)
      || (b.bio || '').toLowerCase().includes(q)
      || (Array.isArray(b.skills) && b.skills.some((sk) => String(sk).toLowerCase().includes(q)));
    return matchesTab && matchesSearch;
  });
  return (
    <Shell hero={(
      <section className="sg-gridbg sg-team-hero" style={{ borderBottom: `1px solid ${LINE}` }}>
        <div className="sg-team-head">
          <div><span className="sg-team-tag">Leadership</span><h1 className="sg-team-title">Meet the team</h1></div>
          <p className="sg-team-sub">Get to know <span>the people building FocusGram</span></p>
        </div>
        <div className="sg-team-meta">
          <p style={{ fontSize: 14, color: '#666' }}>This page lists people who have confirmed their details for publication.</p>
          {buildersSource !== 'loading' && (
            <p style={{ fontSize: 13, color: '#8A7BA8' }}>
              {buildersSource === 'live' ? 'Live team details from FocusGram.' : 'Showing confirmed team details while the live list is unavailable.'}
            </p>
          )}
        </div>
      </section>)}>
      <CrossBanner text={<>Looking for people sharing material and resources? Visit the <strong>Community Contributors Page</strong>.</>}
        linkLabel="View Contributors" href="/contributors" />
      <Section style={{ backgroundImage: 'linear-gradient(to right,rgba(31,36,48,.06) 1px,transparent 1px),linear-gradient(to bottom,rgba(31,36,48,.035) 1px,transparent 1px)', backgroundSize: 'calc(100%/12) 100%,100% 96px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {BUILDER_CATEGORIES.map(([id, label]) => (
              <button key={id} className="sg-pill" aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>{label}</button>
            ))}
          </div>
          <input className="sg-input" style={{ maxWidth: 340, flex: '1 1 240px' }} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search builders, skills, roles..." aria-label="Search builders, skills, roles" />
        </div>
        <div className={`sg-team-grid2${filtered.length === 1 ? ' sg-team-single' : ''}`} style={{ marginTop: 28 }}>
          {filtered.map((b) => {
            const socialLinks = socialLinksFor(b.socials);
            const nameParts = (b.name || '').split(' ');
            return (
            <article key={b.id} className="sg-tcard">
              <div className="sg-tcard-border"><div className="sg-tcard-in">
                <div className="sg-tcard-top">
                  <h3 className="sg-tcard-name"><a className="sg-tcard-link" href={`/builders/${b.id}`} aria-label={`View ${b.name}'s full profile`}>{nameParts[0]}{nameParts.length > 1 && <><br />{nameParts.slice(1).join(' ')}</>}</a></h3>
                  <span className="sg-tcard-photo" aria-hidden="true">
                    {b.avatar ? <img src={b.avatar} alt="" loading="lazy" /> : <span>{initials(b.name)}</span>}
                  </span>
                </div>
                <div className="sg-tcard-bottom">
                  {socialLinks.length > 0 && (
                    <p className="sg-tcard-socials" style={{ margin: 0 }}>
                      {socialLinks.map((link) => (
                        <SocialIconLink key={link.kind} link={link} name={b.name} />
                      ))}
                    </p>
                  )}
                  <p className="sg-tcard-role"><small>{b.status || 'FocusGram team'}</small>{b.role}</p>
                </div>
                {(b.bio || (Array.isArray(b.contributions) && b.contributions.length > 0) || (Array.isArray(b.skills) && b.skills.length > 0)) && (
                  <div className="sg-tcard-more">
                    {b.bio && <p style={{ margin: 0 }}>{b.bio}</p>}
                    {Array.isArray(b.contributions) && b.contributions.length > 0 && (
                      <ul style={{ margin: '12px 0 0', paddingLeft: 18, lineHeight: 1.7 }}>
                        {b.contributions.map((c) => <li key={c}>{c}</li>)}
                      </ul>
                    )}
                    {Array.isArray(b.skills) && b.skills.length > 0 && (
                      <p style={{ margin: '14px 0 0' }}>{b.skills.slice(0, 6).map((sk) => <span key={sk} className="sg-chip">{sk}</span>)}</p>
                    )}
                    {b.socials?.cpaUsername && <p className="sg-tcard-above" style={{ margin: '10px 0 0' }}><a href={`/u/${b.socials.cpaUsername}`} onClick={(e) => e.stopPropagation()} style={{ color: '#6D28D9', fontWeight: 600 }}>@{b.socials.cpaUsername}</a></p>}
                    <p aria-hidden="true" style={{ margin: '14px 0 0', fontWeight: 700, color: '#6D28D9' }}>View profile →</p>
                  </div>
                )}
              </div></div>
            </article>
            );
          })}
        </div>
        {filtered.length === 0 && <p style={{ fontSize: 16, marginTop: 28 }}>No builders match this search or category yet.</p>}
        <div className="sg-cols sg-4" style={{ marginTop: 48 }}>
          {BUILDER_FACTS.map(([label, value, sub]) => (
            <div key={label} className="sg-card" style={{ padding: 24 }}>
              <p className="sg-eyebrow">{label}</p>
              <p style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-.02em', margin: '10px 0 4px' }}>{value}</p>
              <p style={{ fontSize: 13, color: '#6D28D9', margin: 0 }}>{sub}</p>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 48 }}>
          <CtaBand title="Want to Build with Us?" sub="Interested in building FocusGram with us? Explore the project and tell us what you would like to work on."
            primary={['Contribute on GitHub', 'https://github.com/Code-Plus-Academy']} secondary={['Learn About Our Mission', '/about']} />
        </div>
      </Section>
    </Shell>
  );
}

/* ---------------- Contributors (src/views/Contributors.jsx) ---------------- */
const POINT_RULES = [
  ['Technical Videos', '+40 pts', 'Tutorials & Masterclasses'],
  ['Posts, Notes & PYQs', '+30 pts', 'Study Material & Articles'],
  ['Tech Shorts & Tips', '+20 pts', 'Quick Bites & Snippets'],
  ['Solve Doubts / Comments', '+15 pts', 'Helping Classmates'],
  ['Gain Followers', '+10 pts', 'Community Reach'],
  ['Upvotes & Likes', '+5 pts', 'Peer Appreciation'],
];
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
function normalizeContributor(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const username = String(raw.username || raw.handle || '').replace(/^@/, '');
  const name = String(raw.name || raw.full_name || username || '').trim();
  if (!name && !username) return null;
  return {
    ...raw,
    id: raw.id || username || `contributor-${index}`,
    name: name || username,
    username,
    avatar: raw.avatar || raw.avatar_url || raw.profile_image || '',
    headline: raw.headline || raw.role || raw.role_title || '',
    institution: raw.institution || raw.college || '',
    rank: num(raw.rank) || index + 1,
    points: num(raw.points ?? raw.total_points),
    postsCount: num(raw.postsCount ?? raw.posts_count),
    videosCount: num(raw.videosCount ?? raw.videos_count),
    shortsCount: num(raw.shortsCount ?? raw.shorts_count),
    commentsCount: num(raw.commentsCount ?? raw.comments_count),
    followersCount: num(raw.followersCount ?? raw.followers_count),
    likesReceived: num(raw.likesReceived ?? raw.likes_received),
  };
}
export function ContributorsPage() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState('loading'); // loading | live | unavailable
  const [totalActive, setTotalActive] = useState(0);
  const [scoringRules, setScoringRules] = useState(null);
  const [filter, setFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(51);
  useEffect(() => {
    let alive = true;
    const apply = (data) => {
      if (!alive) return false;
      const rows = Array.isArray(data?.contributors) ? data.contributors : null;
      if (!rows) return false;
      const normalized = rows.map(normalizeContributor).filter(Boolean)
        .sort((a, b) => (b.points - a.points) || (a.rank - b.rank));
      setList(normalized);
      setTotalActive(num(data.total_active_contributors ?? data.totalActiveContributors) || normalized.length);
      if (data.scoring_rules && typeof data.scoring_rules === 'object') setScoringRules(data.scoring_rules);
      setSource('live');
      return true;
    };
    // Same-origin proxy first (CORS-safe on preview), direct API as fallback.
    fetch('/api/contributors', { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => { if (!apply(data)) throw new Error('empty'); })
      .catch(() => api.get('/stats/contributors')
        .then((res) => { if (!apply(res.data) && alive) setSource('unavailable'); })
        .catch((err) => { console.warn('Contributors fetch warning:', err.message); if (alive) setSource('unavailable'); }))
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  const totalPoints = list.reduce((sum, c) => sum + (c.points || 0), 0);
  const activeEarners = list.filter((c) => (c.points || 0) > 0).length;
  const totalColleges = new Set(list.map((c) => c.institution).filter(Boolean)).size;
  const filtered = list.filter((c) => filter === 'creators' ? (c.videosCount > 0 || c.shortsCount > 0)
    : filter === 'scholars' ? (c.postsCount > 0) : true);
  const visible = filtered.slice(0, visibleCount);
  const topThree = visible.slice(0, 3).filter((c) => (c.points || 0) > 0);
  const rest = topThree.length > 0 ? visible.slice(topThree.length) : visible;
  const stats = [
    ['Total Contributors', totalActive || list.length, source === 'live' ? 'Live from FocusGram' : 'Registered community members'],
    ['Total Points Distributed', totalPoints, 'Calculated in real-time'],
    ['Active Point Earners', activeEarners, 'Published posts, videos & notes'],
    ['Institutions', totalColleges, 'Colleges represented'],
  ];
  const card = (c) => (
    <article key={c.id || c.username} className="sg-card">
      <p className="sg-eyebrow">{c.rank ? `Rank #${c.rank}` : 'Contributor'}{c.tier ? ` · ${c.tier}` : ''}{c.badge ? ` · ${c.badge}` : ''}</p>
      <h3 style={{ fontSize: 22, margin: '10px 0 4px', letterSpacing: '-.01em' }}>
        {c.username ? <a href={`/u/${c.username}`}>{c.name || c.username}</a> : (c.name || 'Contributor')}
      </h3>
      {c.avatar && <img src={c.avatar} alt="" width={56} height={56} loading="lazy" style={{ borderRadius: 16, objectFit: 'cover', marginTop: 12 }} />}
      {c.username && <p style={{ margin: 0, color: '#555', fontSize: 14 }}>@{c.username}</p>}
      {c.headline && <p style={{ margin: '6px 0 0', color: '#555', fontSize: 14 }}>{c.headline}</p>}
      {c.institution && <p style={{ margin: '6px 0 0', color: '#555', fontSize: 14 }}>{c.institution}</p>}
      <p style={{ fontSize: 28, fontWeight: 600, margin: '16px 0 4px' }}>{c.points || 0} <span style={{ fontSize: 14, color: '#555' }}>pts</span></p>
      <p style={{ marginTop: 12 }}>
        <span className="sg-chip">Notes/Posts {c.postsCount || 0}</span>
        <span className="sg-chip">Videos {c.videosCount || 0}</span>
        <span className="sg-chip">Shorts {c.shortsCount || 0}</span>
        <span className="sg-chip">Comments {c.commentsCount || 0}</span>
        {c.followersCount > 0 && <span className="sg-chip">Followers {c.followersCount}</span>}
        {c.likesReceived > 0 && <span className="sg-chip">Likes {c.likesReceived}</span>}
      </p>
    </article>
  );
  return (
    <Shell eyebrow="Automated multi-content leaderboard · Live points" title="Top Content Creators & Community Champions"
      sub="Earn points automatically across FocusGram (powered by Code Plus Academy) by uploading material and papers, publishing videos, sharing Quick Bites, and helping fellow members.">
      <CrossBanner text="Looking for the core team who built the FocusGram platform?"
        linkLabel="Meet the Builders & Team" href="/builders" />
      <Section>
        <div className="sg-cols sg-4">
          {stats.map(([label, value, sub]) => (
            <div key={label} className="sg-card" style={{ padding: 24 }}>
              <p className="sg-eyebrow">{label}</p>
              <p style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-.02em', margin: '10px 0 4px' }}>{loading ? '…' : value}</p>
              <p style={{ fontSize: 13, color: '#555', margin: 0 }}>{sub}</p>
            </div>
          ))}
        </div>
        <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12, margin: '36px 0 0' }}>
          <a className="sg-btn" href="/posts/new">Create Post</a>
          <a className="sg-btn-ghost" href="/creator/dashboard">Upload Video</a>
          <a className="sg-btn-ghost" href="/notes/upload">Upload Notes</a>
        </p>
      </Section>
      <Section eyebrow="How points work" title="Points, in the open" style={{ paddingTop: 0 }}>
        <Accordion items={(scoringRules && Object.keys(scoringRules).length ? Object.entries(scoringRules).map(([k, v]) => [k.replace(/_/g, ' '), String(v)]) : POINT_RULES.map(([action, points, desc]) => [`${action} — ${points}`, desc]))} />
      </Section>
      <Section eyebrow="Live leaderboard" title="The Podium • Top Contributors" style={{ paddingTop: 0 }}>
        <p style={{ fontSize: 15, color: '#555', margin: '-12px 0 24px' }}>Ranked dynamically by videos, notes, articles, shorts & peer support{source === 'live' ? ' · Live contributor details from FocusGram.' : source === 'unavailable' ? ' · Live list is unavailable right now.' : ''}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 28 }}>
          {[['all', 'All Contributors'], ['creators', 'Creators'], ['scholars', 'Scholars']].map(([id, label]) => (
            <button key={id} className="sg-pill" aria-pressed={filter === id} onClick={() => { setFilter(id); setVisibleCount(51); }}>{label}</button>
          ))}
        </div>
        {loading ? <p style={{ fontSize: 16 }}>Calculating real-time user points across posts, videos & notes...</p>
          : filtered.length === 0 ? (
            <div className="sg-card" style={{ maxWidth: 760 }}>
              <h3 style={{ fontSize: 24, margin: '0 0 10px' }}>{source === 'unavailable' ? 'Live leaderboard unavailable right now' : 'Leaderboard is Ready for Activity'}</h3>
              <p style={{ fontSize: 16, lineHeight: 1.65, color: '#444' }}>{source === 'unavailable' ? 'We could not load contributor details just now. Please try again in a little while.' : 'No contributor points have been earned yet. Be the first to join the leaderboard by uploading material, publishing a video, or answering questions!'}</p>
              <p style={{ marginTop: 20 }}><a className="sg-btn" href="/notes/upload">Upload First Notes (+30 pts)</a></p>
            </div>
          ) : (
            <>
              {topThree.length > 0 && <div className="sg-cols sg-3">{topThree.map(card)}</div>}
              {rest.length > 0 && <div className="sg-cols sg-3" style={{ marginTop: 20 }}>{rest.map(card)}</div>}
              {filtered.length > visibleCount && (
                <p style={{ marginTop: 32, textAlign: 'center' }}>
                  <button className="sg-pill" onClick={() => setVisibleCount((n) => n + 48)}>Show more contributors ({filtered.length - visibleCount} remaining)</button>
                </p>
              )}
            </>
          )}
      </Section>
    </Shell>
  );
}

/* ---------------- Partners (src/views/Partners.jsx) ---------------- */
const PARTNER_TRACKS = [
  ['Communities', 'Groups & communities', 'Run a circle, share material with your group, or help people find what they need.',
    ['Share notes for your subjects', 'Build a study community', 'Tell us what your campus needs']],
  ['Creators', 'Creators & experts', 'Publish Quick Bites, Deep Bites, articles or material that helps people understand one topic well.',
    ['Publish videos and articles', 'Share notes that help revision', 'Grow with a learning audience']],
  ['Collaborate', 'Institutions & organisations', 'Have an idea that helps people share with focus? Tell us about it and we will explore it together.',
    ['Community initiatives', 'Content collaboration', 'Community programs']],
];
export function PartnersPage() {
  const [form, setForm] = useState({ name: '', email: '', orgName: '', partnerType: 'campus', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.orgName.trim()) { toast.error('Please complete all required fields.'); return; }
    setSubmitting(true);
    try {
      // POST /api/support is the live ticket endpoint (optional auth).
      // There is no /support/inquiry route on the backend — it 404s.
      await api.post('/support', {
        type: 'partner_inquiry',
        category: `Partner Inquiry (${form.partnerType})`,
        description: [
          `Name: ${form.name.trim()}`,
          `Email: ${form.email.trim()}`,
          `Organization: ${form.orgName.trim()}`,
          `Partner type: ${form.partnerType}`,
          '',
          form.message.trim() || '(no message)',
        ].join('\n'),
        reporter_email: form.email.trim(),
        source_surface: 'partners',
      });
      void recordConsivaFormConsent({
        formType: 'partner_inquiry', formLabel: 'Partner Inquiry',
        consentText: 'I agree to the terms and conditions.', consentGiven: true,
        fieldsDisclosed: ['name', 'email', 'organization', 'partner_type', 'message'],
      });
      toast.success('Thanks — your message was received.');
      setForm({ name: '', email: '', orgName: '', partnerType: 'campus', message: '' });
    } catch (err) {
      toast.error('Could not send just now. Please try again later.');
    } finally { setSubmitting(false); }
  };
  return (
    <Shell eyebrow="Collaborate" title="Learn together, with focus"
      sub="FocusGram is growing with people, creators and communities. If you want to collaborate, tell us what you have in mind.">
      <Section eyebrow="Ways to collaborate" title="Who can collaborate">
        <div className="sg-cols sg-3">
          {PARTNER_TRACKS.map(([badge, title, desc, perks]) => (
            <article key={title} className="sg-card">
              <p className="sg-eyebrow">{badge}</p>
              <h3 style={{ fontSize: 24, letterSpacing: '-.02em', margin: '12px 0 8px' }}>{title}</h3>
              <p style={{ fontSize: 15, lineHeight: 1.65, color: '#444', margin: 0 }}>{desc}</p>
              <ul style={{ margin: '18px 0 0', paddingLeft: 18, fontSize: 15, lineHeight: 1.8, color: '#333' }}>
                {perks.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </Section>
      <Section eyebrow="Get in touch" title="Tell us your idea" style={{ paddingTop: 0 }}>
        <p style={{ fontSize: 16, lineHeight: 1.65, color: '#444', maxWidth: 680, margin: '-12px 0 28px' }}>
          Fill out the details below. We read every message; replies depend on fit and capacity.
        </p>
        <form onSubmit={handleSubmit} className="sg-card" style={{ maxWidth: 820, padding: 36 }}>
          <div className="sg-cols sg-2">
            <div><label className="sg-label" htmlFor="sg-p-name">Full Name *</label>
              <input id="sg-p-name" className="sg-input" required value={form.name} onChange={set('name')} placeholder="Your name" /></div>
            <div><label className="sg-label" htmlFor="sg-p-email">Email Address *</label>
              <input id="sg-p-email" className="sg-input" type="email" required value={form.email} onChange={set('email')} placeholder="name@university.edu or corporate.com" /></div>
          </div>
          <div style={{ marginTop: 20 }}><label className="sg-label" htmlFor="sg-p-org">Organization / Institution *</label>
            <input id="sg-p-org" className="sg-input" required value={form.orgName} onChange={set('orgName')} placeholder="Your college, community or organisation" /></div>
          <div style={{ marginTop: 20 }}><label className="sg-label" htmlFor="sg-p-type">Collaboration Type</label>
            <select id="sg-p-type" className="sg-select" value={form.partnerType} onChange={set('partnerType')}>
              <option value="campus">Community / group</option>
              <option value="tech">Teacher / creator</option>
              <option value="hiring">Institution / organisation</option>
              <option value="other">Other Collaboration</option>
            </select></div>
          <div style={{ marginTop: 20 }}><label className="sg-label" htmlFor="sg-p-msg">Tell Us About Your Idea</label>
            <textarea id="sg-p-msg" className="sg-textarea" rows={5} value={form.message} onChange={set('message')}
              placeholder="Share how you would like to collaborate with FocusGram..." /></div>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 22, fontSize: 15 }}>
            <input type="checkbox" name="consent" required style={{ marginTop: 3 }} />
            <span>I agree to the terms and conditions.</span>
          </label>
          <button type="submit" className="sg-btn" disabled={submitting} style={{ marginTop: 26, opacity: submitting ? 0.7 : 1 }}>
            {submitting ? 'Submitting…' : 'Submit Inquiry'}
          </button>
        </form>
      </Section>
    </Shell>
  );
}

/* ---------------- Resources index ----------------
   There is no app/resources/page.jsx on the branch — only
   app/resources/[slug]/page.jsx (dynamic resource detail, untouched).
   This index only links existing routes; it invents no resource list. */
const RESOURCE_LINKS = [
  ['Material library', 'Research papers, PDFs and long material shared by people, organised so you can find and revisit them.', '/notes'],
  ['Explore topics', 'Browse Quick Bites, Deep Bites and articles by topic.', '/explore'],
  ['Articles', 'Longer reads that explain a topic step by step, written by creators and experts.', '/articles'],
  ['Quick Bites', 'Short videos — one concept at a time.', '/shorts'],
  ['Deep Bites', 'Longer chapter videos when you want to go deeper.', '/videos'],
  ['Search', 'Search notes, videos and articles across FocusGram.', '/search'],
];
export function ResourcesPage() {
  return (
    <Shell eyebrow="Resources" title="Find what helps you learn"
      sub="Material, Quick Bites, Deep Bites and articles shared by people and creators — start from the library, a topic, or search.">
      <Section>
        <div className="sg-cols sg-3">
          {RESOURCE_LINKS.map(([title, desc, href]) => (
            <a key={title} className="sg-card" href={href}>
              <p className="sg-eyebrow">Resource</p>
              <h2 style={{ fontSize: 24, letterSpacing: '-.02em', margin: '12px 0 8px' }}>{title}</h2>
              <p style={{ fontSize: 15, lineHeight: 1.65, color: '#444', margin: 0 }}>{desc}</p>
              <p style={{ marginTop: 18, fontWeight: 700, color: '#6D28D9' }}>Open →</p>
            </a>
          ))}
        </div>
        <div style={{ marginTop: 40 }}>
          <Accordion items={[
            ['Where do shared resource links open?', 'A shared resource link opens that single resource — its notes, video or article — so you can read or watch it directly.'],
            ['Can I share my own notes?', 'Yes. Upload notes and study material you created yourself, so classmates can find and revise from them.'],
            ['Is Creator Studio ready?', 'Creator Studio is early and basic today — a simple studio, still being built, to upload videos, articles and notes.'],
          ]} />
        </div>
        <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 36 }}>
          <a className="sg-btn" href="/notes/upload">Upload Notes</a>
          <a className="sg-btn-ghost" href="/creator">Creator Studio (early)</a>
        </p>
      </Section>
    </Shell>
  );
}

/* ---------------- Career (app/career/page.jsx, functionality kept) ---------------- */
const STATUS_INT_MAP = { 0: 'draft', 1: 'draft', 2: 'upcoming', 3: 'open', 4: 'closed' };
const normalizeStr = (val, fallback = '') => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return STATUS_INT_MAP[val] || String(val);
  if (typeof val === 'object') return val.name || val.value || val.label || val.status || fallback;
  return String(val);
};
const extractSkills = (pos) => {
  if (Array.isArray(pos.skills) && pos.skills.length > 0) return pos.skills.slice(0, 4);
  if (typeof pos.skills === 'string' && pos.skills.trim()) return pos.skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4);
  return [(pos.department || 'Engineering'), (pos.type || 'Full-time')];
};
export function CareerPage() {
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
    const pStatus = normalizeStr(p.status, 'open').toLowerCase().trim();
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

  const positionCard = (pos) => {
    const st = normalizeStr(pos.status, 'open').toLowerCase().trim();
    const isUpcoming = st === 'upcoming';
    const isClosed = st === 'closed' || st === 'archived';
    const hasApplied = myApplications.some((a) => a.position_id === pos.id);
    const isSaved = savedPositionIds.includes(pos.id);
    return (
      <article key={pos.id} className="sg-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <p className="sg-eyebrow">{isUpcoming ? 'Opening Soon' : isClosed ? 'Closed' : 'Active Hiring'}</p>
          <button className="sg-pill" aria-pressed={isSaved} onClick={(e) => toggleSavePosition(pos.id, e)} style={{ padding: '6px 14px', fontSize: 13 }}>
            {isSaved ? 'Saved' : 'Save'}
          </button>
        </div>
        <h3 style={{ fontSize: 24, letterSpacing: '-.02em', margin: '12px 0 8px' }}>{pos.title}</h3>
        <p style={{ margin: 0, fontSize: 14, color: '#555' }}>
          {pos.department || 'Engineering'} · {pos.location || 'Remote'}{pos.type ? ` · ${pos.type}` : ''}{pos.experience_level ? ` · ${pos.experience_level}` : ''}
        </p>
        {pos.description && <p style={{ fontSize: 15, lineHeight: 1.65, color: '#444' }}>{pos.description}</p>}
        <p style={{ marginTop: 14 }}>{extractSkills(pos).map((s) => <span key={s} className="sg-chip">{s}</span>)}</p>
        {hasApplied && <p style={{ fontSize: 14, fontWeight: 700, color: '#6D28D9' }}>You have applied for this role</p>}
        <p style={{ marginTop: 18 }}>
          <a className={isClosed ? 'sg-btn-ghost' : 'sg-btn'} href={`/career/${pos.id}`}>
            {hasApplied ? 'View Application' : isUpcoming ? 'Notify When Open' : isClosed ? 'Role Closed' : 'Apply for Position'}
          </a>
        </p>
      </article>
    );
  };

  return (
    <Shell eyebrow="Career" title="Build FocusGram with us"
      sub="Hiring and internships at FocusGram are at a very basic stage today. When a role is open, it is listed here — apply from the role page, and track your application after signing in.">
      <Section>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 32 }}>
          {[['POSITIONS', 'Roles'], ['MY_APPLICATIONS', 'My Applications'], ['SAVED', 'Saved Roles']].map(([id, label]) => (
            <button key={id} className="sg-pill" aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>{label}</button>
          ))}
        </div>

        {activeTab === 'POSITIONS' && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'end', marginBottom: 28 }}>
              <div style={{ flex: '1 1 300px' }}>
                <label className="sg-label" htmlFor="sg-c-search">Search roles</label>
                <input id="sg-c-search" className="sg-input" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by role, tech, or dept…" />
              </div>
              <div style={{ flex: '0 1 220px' }}>
                <label className="sg-label" htmlFor="sg-c-type">Type</label>
                <select id="sg-c-type" className="sg-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                  <option value="ALL">All types</option><option value="INTERN">Internship</option>
                  <option value="FULLTIME">Full-time / Core</option><option value="CONTRACT">Contract / Part-time</option>
                </select>
              </div>
              <div style={{ flex: '0 1 220px' }}>
                <label className="sg-label" htmlFor="sg-c-status">Status</label>
                <select id="sg-c-status" className="sg-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">All statuses</option><option value="open">Open</option>
                  <option value="upcoming">Opening soon</option><option value="closed">Closed</option>
                </select>
              </div>
            </div>
            {loading ? <p style={{ fontSize: 16 }}>Loading roles…</p>
              : error ? (
                <div className="sg-card" style={{ maxWidth: 640 }}>
                  <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>Something went wrong</h3>
                  <p style={{ color: '#444', lineHeight: 1.65 }}>{error}</p>
                  <button className="sg-btn" onClick={fetchPositions}>Try Again</button>
                </div>
              ) : filteredPositions.length === 0 ? (
                <div className="sg-card" style={{ maxWidth: 640 }}>
                  <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>No open positions found</h3>
                  <p style={{ color: '#444', lineHeight: 1.65, margin: 0 }}>No roles match the selected filter right now. Check back soon or browse all openings.</p>
                </div>
              ) : <div className="sg-cols sg-3">{filteredPositions.map(positionCard)}</div>}
          </>
        )}

        {activeTab === 'MY_APPLICATIONS' && (
          !user ? (
            <div className="sg-card" style={{ maxWidth: 640 }}>
              <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>Sign In Required</h3>
              <p style={{ color: '#444', lineHeight: 1.65 }}>Sign in to your Code Plus Academy account to view your application progress, recruiter tasks, offer letters, and certificates.</p>
              <p style={{ marginTop: 18 }}><a className="sg-btn" href="/login?redirectTo=/career">Log In Now</a></p>
            </div>
          ) : appsLoading ? <p style={{ fontSize: 16 }}>Loading your candidate applications...</p>
          : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 28 }}>
                {[['ALL', 'All'], ['ACTIVE', 'Active'], ['OFFER', 'Offers'], ['CERTIFICATE', 'Certificates'], ['REJECTED', 'Rejected']].map(([id, label]) => (
                  <button key={id} className="sg-pill" aria-pressed={appStatusFilter === id} onClick={() => setAppStatusFilter(id)}>{label}</button>
                ))}
              </div>
              {filteredMyApplications.length === 0 ? (
                <div className="sg-card" style={{ maxWidth: 640 }}>
                  <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>No applications under this status</h3>
                  <p style={{ color: '#444', lineHeight: 1.65 }}>You haven&apos;t submitted any candidate applications matching this filter.</p>
                  <button className="sg-btn" onClick={() => setActiveTab('POSITIONS')}>Explore Open Roles</button>
                </div>
              ) : (
                <div className="sg-cols sg-2">
                  {filteredMyApplications.map((app) => (
                    <article key={app.id} className="sg-card">
                      <p className="sg-eyebrow">{app.status || 'Application'}</p>
                      <h3 style={{ fontSize: 22, margin: '10px 0 6px' }}>{app.position_title || 'Position'}</h3>
                      <p style={{ color: '#555', fontSize: 14, margin: 0 }}>
                        {app.position_department} • Applied on {new Date(app.applied_at || app.created_at).toLocaleDateString()}
                      </p>
                      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 18, fontWeight: 700, fontSize: 14.5 }}>
                        <a href={`/career/applications/${app.id}`} style={{ color: '#6D28D9' }}>Recruiter Chat & Tasks →</a>
                        {(app.documents || []).map((d, i) => d.pdf_url || d.url ? (
                          <a key={i} href={d.pdf_url || d.url} target="_blank" rel="noreferrer" style={{ color: '#6D28D9' }}>
                            {d.document_type === 'certificate' ? 'Download Certificate PDF' : 'Download Offer Letter PDF'}
                          </a>
                        ) : null)}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </>
          )
        )}

        {activeTab === 'SAVED' && (
          savedPositions.length === 0 ? (
            <div className="sg-card" style={{ maxWidth: 640 }}>
              <h3 style={{ fontSize: 22, margin: '0 0 8px' }}>No saved roles</h3>
              <p style={{ color: '#444', lineHeight: 1.65 }}>Click the bookmark icon on any position card to save it to your bookmarks.</p>
              <button className="sg-btn" onClick={() => setActiveTab('POSITIONS')}>Explore Roles</button>
            </div>
          ) : <div className="sg-cols sg-3">{savedPositions.map(positionCard)}</div>
        )}

        <div style={{ marginTop: 48 }}>
          <Accordion items={[
            ['Is hiring open right now?', 'Only roles listed above are open. Hiring and internships are at a very basic stage today, so there may be no open role at times — check back here.'],
            ['How do I track my application?', 'Sign in, then open My Applications above to see your application progress, recruiter tasks, offer letters, and certificates.'],
            ['Want to contribute without a role?', 'Explore the project on GitHub and tell us what you would like to work on, or meet the people building FocusGram.'],
          ]} />
          <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
            <a className="sg-btn-ghost" href="https://github.com/Code-Plus-Academy">Contribute on GitHub</a>
            <a className="sg-btn-ghost" href="/builders">Meet the Builders</a>
          </p>
        </div>
      </Section>
    </Shell>
  );
}

/* ---------------- Builder / Team detail (src/views/BuilderDetail.jsx) ----------------
   Polygon profile layout: left identity rail, right numbered sections.
   Only real fields from builders.json / /stats/builders are shown — the old
   invented fallback metrics (286 contributions, 1.2K+ impact, hackathons)
   are NOT carried over. */
export function BuilderDetailPage({ id }) {
  const [builders, buildersSource] = useBuilders();
  const [copied, setCopied] = useState(false);
  const idx = builders.findIndex((b) => String(b.id).toLowerCase() === String(id).toLowerCase());
  const builder = idx >= 0 ? builders[idx] : null;
  if (!builder) {
    if (buildersSource === 'loading') {
      return (
        <Shell eyebrow="Meet the builders" title="Loading profile…" sub="Fetching live team details.">
          <Section><a className="sg-btn" href="/builders">← Back to all builders</a></Section>
        </Shell>
      );
    }
    return (
      <Shell eyebrow="Meet the builders" title="Builder profile not found"
        sub="We could not find a team member matching that identifier.">
        <Section><a className="sg-btn" href="/builders">← Back to all builders</a></Section>
      </Shell>
    );
  }
  const prev = builders.length > 1 ? builders[(idx - 1 + builders.length) % builders.length] : null;
  const next = builders.length > 1 ? builders[(idx + 1) % builders.length] : null;
  const contributions = (builder.keyContributions && builder.keyContributions.length)
    ? builder.keyContributions
    : (builder.contributions || []).map((c) => ({ title: typeof c === 'string' ? c : c.title, description: typeof c === 'string' ? '' : (c.description || '') }));
  const socials = socialLinksFor(builder.socials);
  const share = () => { if (typeof window !== 'undefined') { navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } };
  return (
    <Shell eyebrow="Meet the builders" title={builder.name} sub={builder.bio || builder.role}>
      <Section>
        <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', margin: '0 0 32px' }}>
          <a href="/builders" style={{ fontWeight: 700, color: '#6D28D9' }}>← Back to all builders &amp; team</a>
          <button className="sg-pill" onClick={share}>{copied ? 'Link copied!' : 'Share profile'}</button>
        </p>
        <div className="sg-cols sg-detail" style={{ gridTemplateColumns: 'minmax(260px,1fr) 2fr', alignItems: 'start' }}>
          <aside className="sg-card" style={{ position: 'sticky', top: 24 }}>
            {builder.avatar
              ? <img src={builder.avatar} alt={builder.name} style={{ width: '100%', aspectRatio: '4/5', borderRadius: 16, objectFit: 'cover', display: 'block', background: '#F3EEFC' }} />
              : <div aria-hidden style={{ width: '100%', aspectRatio: '4/5', borderRadius: 16, background: GRAD, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64, fontWeight: 800 }}>{builder.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}</div>}
            <h2 style={{ fontSize: 32, margin: '22px 0 6px', letterSpacing: '-.02em' }}>{builder.name}</h2>
            <p className="sg-eyebrow">{builder.role}{builder.status ? ` · ${builder.status}` : ''}</p>
            {(builder.statusBadges || []).map((b) => <span key={b} className="sg-chip" style={{ marginTop: 12 }}>{b}</span>)}
            {socials.length > 0 && (
              <p style={{ marginTop: 20, display: 'grid', gap: 8 }}>
                {socials.map((link) => (
                  <a key={link.kind} className="sg-detail-social" href={link.href}
                    target={/^https?:\/\//.test(link.href) ? '_blank' : undefined} rel="noreferrer"
                    aria-label={link.kind === 'email' ? `Email ${builder.name}` : `${builder.name} on ${link.label}`}>
                    <SocialIcon kind={link.kind} size={18} />{link.label}<span aria-hidden="true" style={{ marginLeft: 'auto' }}>↗</span>
                  </a>
                ))}
              </p>
            )}
          </aside>
          <div style={{ display: 'grid', gap: 20 }}>
            {contributions.length > 0 && (
              <div className="sg-card">
                <p className="sg-eyebrow">01 · Contribution</p>
                <h3 className="sg-h2" style={{ margin: '12px 0 20px' }}>What they build</h3>
                <div style={{ display: 'grid', gap: 16 }}>
                  {contributions.map((c, i) => (
                    <div key={i} style={{ borderTop: i ? `1px solid ${LINE}` : 'none', paddingTop: i ? 16 : 0 }}>
                      <p style={{ fontWeight: 700, fontSize: 17, margin: 0 }}>{c.title}{c.role ? <span style={{ color: '#7A6AA0', fontWeight: 600 }}> · {c.role}</span> : null}</p>
                      {c.description && <p style={{ color: '#444', lineHeight: 1.65, margin: '6px 0 0' }}>{c.description}</p>}
                      {(c.technologies || []).map((t) => <span key={t} className="sg-chip" style={{ marginTop: 10 }}>{t}</span>)}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {(builder.currentlyWorkingOn || []).length > 0 && (
              <div className="sg-card">
                <p className="sg-eyebrow">02 · Now</p>
                <h3 className="sg-h2" style={{ margin: '12px 0 20px' }}>Currently working on</h3>
                {builder.currentlyWorkingOn.map((w, i) => (
                  <p key={i} style={{ margin: '0 0 14px', lineHeight: 1.65 }}><strong>{w.title}</strong>{w.status ? ` — ${w.status}` : ''}{w.description ? <><br /><span style={{ color: '#444' }}>{w.description}</span></> : null}</p>
                ))}
              </div>
            )}
            {(builder.skills || []).length > 0 && (
              <div className="sg-card">
                <p className="sg-eyebrow">03 · Skills</p>
                <h3 className="sg-h2" style={{ margin: '12px 0 20px' }}>Tools of the trade</h3>
                <p style={{ margin: 0 }}>{builder.skills.map((s) => <span key={s} className="sg-chip">{s}</span>)}</p>
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
              {prev && <a className="sg-btn-ghost" href={`/builders/${prev.id}`}>← {prev.name}</a>}
              <a className="sg-btn-ghost" href="/contributors">Meet the contributors</a>
              {next && <a className="sg-btn-ghost" href={`/builders/${next.id}`}>{next.name} →</a>}
            </div>
          </div>
        </div>
      </Section>
    </Shell>
  );
}
