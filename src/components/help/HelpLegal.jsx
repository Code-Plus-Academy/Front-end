'use client';
import { useMemo, useState } from 'react';

// Polygon-style distribution (founder direction 2026-12-24): help = self-serve
// answers, support = human contact (existing /support ticket form, untouched),
// legal = binding documents hub linking the EXISTING published pages.
// No legal draft content is published here — only links to live documents.
const INK='#1F2430', LINE='#E8E2F2', PAPER='#FFFBF4', MONO='ui-monospace,SFMono-Regular,Menlo,monospace';
const GRAD='linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)';
const CSS=`
.hl *{box-sizing:border-box}.hl a{text-decoration:none;color:inherit}
.hl-frame{max-width:1440px;margin:0 auto;border-left:1px solid ${LINE};border-right:1px solid ${LINE}}
.hl-gridbg{background-image:linear-gradient(to right,rgba(31,36,48,.075) 1px,transparent 1px),linear-gradient(to bottom,rgba(31,36,48,.04) 1px,transparent 1px);background-size:calc(100%/12) 100%,100% 96px}
.hl-eyebrow{font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7A6AA0}
.hl-h1{font-size:64px;line-height:1.04;letter-spacing:-.03em;font-weight:600;margin:0}
.hl-card{display:block;background:#fff;border:1px solid ${LINE};border-radius:18px;padding:28px;transition:all .2s ease}
.hl-card:hover{border-color:#C9B8F2;transform:translateY(-3px);box-shadow:0 16px 40px rgba(139,61,255,.12)}
.hl-rail a{display:flex;justify-content:space-between;align-items:center;padding:16px 4px;border-bottom:1px solid ${LINE};font-size:16px}
.hl-rail a:hover{color:#6D28D9}
@media(max-width:900px){.hl-h1{font-size:40px}.hl-cols{grid-template-columns:1fr!important}.hl-pad{padding-left:20px!important;padding-right:20px!important}}
`;
function Shell({eyebrow,title,sub,children}){
 return(<div className="hl" style={{background:PAPER,color:INK,fontFamily:'Inter,system-ui,sans-serif'}}>
  <style>{CSS}</style>
  <div className="hl-frame">
   <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',height:64,padding:'0 24px',borderBottom:`1px solid ${LINE}`,background:'#fff'}}>
    <a href="/" style={{display:'flex',alignItems:'center',gap:10}}><img src="/focusgram_logo.webp" alt="" width={34} height={34} style={{borderRadius:10}}/><span style={{fontSize:20,fontWeight:700}}>FocusGram</span></a>
    <nav style={{display:'flex',gap:24,fontFamily:MONO,fontSize:12,letterSpacing:'.14em',textTransform:'uppercase'}}>
     <a href="/help">Help</a><a href="/support">Support</a><a href="/legal">Legal</a>
    </nav>
   </header>
   <section className="hl-gridbg hl-pad" style={{padding:'80px 64px 56px',borderBottom:`1px solid ${LINE}`}}>
    <p className="hl-eyebrow">{eyebrow}</p>
    <h1 className="hl-h1" style={{marginTop:16}}>{title}</h1>
    <p style={{fontSize:18,lineHeight:1.6,maxWidth:640,marginTop:20}}>{sub}</p>
   </section>
   {children}
   <footer className="hl-pad" style={{padding:'32px 64px',borderTop:`1px solid ${LINE}`,display:'flex',flexWrap:'wrap',gap:16,justifyContent:'space-between',fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',color:'#555',background:'#fff'}}>
    <span>© 2026 FocusGram</span>
    <span><a href="/help">Help</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/support">Support</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/legal">Legal</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/terms">Terms</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/privacy">Privacy</a></span>
   </footer>
  </div>
 </div>);
}
const CATS=[
 ['Getting started','Account, sign up, pick your goal and subjects, first steps in the app.','/faq','account signup register goal subjects start login'],
 ['Notes & library','Find, save and upload notes and PDFs by subject and chapter.','/notes','notes pdf upload download save library chapter'],
 ['Quick & Deep Bites','Short concept videos and longer chapter videos — where they live.','/explore','quick bites deep bites video shorts explore watch'],
 ['Articles & reading','Long-form articles and step-by-step reading.','/articles','articles read blog long form'],
 ['Creator Studio','Upload and manage your content. Early and basic today, improving in the open.','/creator','creator studio upload publish manage'],
 ['Download & app','Get the FocusGram app and take your library in your pocket.','/download','download app android install mobile'],
 ['Privacy & your data','What we store, your choices, and the privacy policy in plain reach.','/privacy','privacy data delete account cookies policy'],
 ['Rules & safety','Terms, community expectations and how to report a problem.','/terms','terms rules safety report grievance copyright'],
];
const POPULAR=[
 ['What is FocusGram?','/faq'],['How do I upload my own notes?','/faq'],
 ['Is Creator Studio ready?','/faq'],['How do I start learning?','/faq'],
 ['Where are the terms and privacy policy?','/legal'],['How do I contact support?','/support'],
];
export function HelpCentre(){
 const [q,setQ]=useState('');
 const cats=useMemo(()=>CATS.filter(c=>(c[0]+' '+c[1]+' '+c[3]).toLowerCase().includes(q.trim().toLowerCase())),[q]);
 return(<Shell eyebrow="Help Centre" title="Hi, how can we help?" sub="Search first. Most answers live here — browse by topic, and if you still need a human, support is one tap away.">
  <section className="hl-pad" style={{padding:'48px 64px'}}>
   <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search help — try “notes”, “upload”, “privacy”…" aria-label="Search help"
    style={{width:'100%',maxWidth:760,height:60,padding:'0 24px',fontSize:17,border:`1px solid ${LINE}`,borderRadius:16,background:'#fff',outlineColor:'#8B3DFF'}}/>
   <div className="hl-cols" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:20,marginTop:40}}>
    {cats.map(([t,d,href])=>(<a key={t} className="hl-card" href={href}>
      <p className="hl-eyebrow">Topic</p>
      <h2 style={{fontSize:24,letterSpacing:'-.02em',margin:'12px 0 8px'}}>{t}</h2>
      <p style={{fontSize:15,lineHeight:1.6,color:'#444',margin:0}}>{d}</p>
      <p style={{marginTop:18,fontWeight:700,color:'#6D28D9'}}>Open →</p></a>))}
   </div>
   {cats.length===0&&<p style={{fontSize:17,marginTop:32}}>No topic matches “{q}”. Try another word, or <a href="/support" style={{color:'#6D28D9',fontWeight:700}}>contact support</a>.</p>}
   <h2 style={{fontSize:32,letterSpacing:'-.02em',margin:'64px 0 8px'}}>Most popular</h2>
   <div className="hl-rail" style={{maxWidth:820}}>
    {POPULAR.map(([t,href])=>(<a key={t} href={href}><span>{t}</span><span aria-hidden>→</span></a>))}
   </div>
   <div style={{marginTop:56,borderRadius:20,padding:'40px',background:GRAD,color:'#fff',display:'flex',flexWrap:'wrap',gap:24,justifyContent:'space-between',alignItems:'center'}}>
    <div><h2 style={{fontSize:30,margin:0,letterSpacing:'-.02em'}}>Still need help?</h2>
    <p style={{margin:'10px 0 0',fontSize:16,lineHeight:1.6,maxWidth:560}}>Tell support what happened — what you tapped, what you expected, and a screenshot if you have one. That gets you a useful answer faster.</p></div>
    <a href="/support" style={{background:'#fff',color:'#6D28D9',fontWeight:800,padding:'16px 30px',borderRadius:16}}>Contact support</a>
   </div>
  </section>
 </Shell>);
}
const DOCS=[
 ['Overview','/legal','Every binding document in one place.'],
 ['Terms of Use','/terms','The terms and conditions for using FocusGram.'],
 ['Privacy Policy','/privacy','What data we collect, why, and your choices.'],
 ['Cookie Policy','/cookie-policy','Cookies we use and how to control them.'],
 ['Copyright Policy','/copyright-policy','Content ownership and copyright complaints.'],
 ['Grievance Officer','/legal/grievance-officer','Grievance contact and legal timelines.'],
];
export function LegalHub(){
 return(<Shell eyebrow="Legal & Privacy" title="Legal, in one place." sub="The documents that govern FocusGram, grouped in one hub. Each opens the full published document — nothing here replaces its text.">
  <section className="hl-pad hl-cols" style={{padding:'48px 64px 72px',display:'grid',gridTemplateColumns:'1fr 2fr',gap:56}}>
   <nav className="hl-rail" aria-label="Legal documents">
    <p className="hl-eyebrow" style={{marginBottom:8}}>Documents</p>
    {DOCS.map(([t,href])=>(<a key={t} href={href}><span>{t}</span><span aria-hidden>→</span></a>))}
    <p style={{fontSize:14,lineHeight:1.6,color:'#555',marginTop:24}}>Questions about a document? <a href="/support" style={{color:'#6D28D9',fontWeight:700}}>Contact support</a> or browse the <a href="/help" style={{color:'#6D28D9',fontWeight:700}}>Help Centre</a>.</p>
   </nav>
   <div>
    <h2 style={{fontSize:32,letterSpacing:'-.02em',margin:'0 0 8px'}}>Overview</h2>
    <p style={{fontSize:17,lineHeight:1.7,maxWidth:680}}>Your content stays yours — FocusGram displays what you upload. The terms explain using the service, the privacy policy explains your data, and the cookie and copyright policies cover the specifics. Pick a document on the left to read it in full.</p>
    <div style={{display:'grid',gap:16,marginTop:32}}>
     {DOCS.slice(1).map(([t,href,d])=>(<a key={t} className="hl-card" href={href} style={{padding:'24px 28px'}}>
       <h3 style={{fontSize:21,margin:'0 0 6px',letterSpacing:'-.01em'}}>{t}</h3>
       <p style={{fontSize:15,lineHeight:1.6,color:'#444',margin:0}}>{d}</p></a>))}
    </div>
   </div>
  </section>
 </Shell>);
}

const DOC_CSS=`
.hl-doc{color:${INK}}
.hl-doc h1{font-size:44px!important;line-height:1.08!important;letter-spacing:-.03em;font-weight:600!important}
.hl-doc h2{font-size:24px!important;letter-spacing:-.02em;border-top:1px solid ${LINE};padding-top:28px;margin-top:36px}
.hl-doc p,.hl-doc li{font-size:16px;line-height:1.75!important;color:#333!important}
.hl-doc .card{background:#fff!important;border:1px solid ${LINE};border-radius:18px!important;box-shadow:none!important}
.hl-doc table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden}
.hl-doc a{color:#6D28D9!important;font-weight:600}
.hl-doc input,.hl-doc select,.hl-doc textarea{border-radius:12px!important;border:1px solid ${LINE}!important;padding:12px 14px!important;background:#fff!important;color:${INK}!important}
.hl-doc button{border-radius:12px!important}
.hl-numbered{counter-reset:sec}.hl-numbered h2{counter-increment:sec}.hl-numbered h2::before{content:counter(sec)'. '}
@media(max-width:900px){.hl-doc h1{font-size:34px!important}.hl-doc .card{padding:22px!important}}
`;
// Polygon legal arrangement: left rail documents, plain-language summary on
// top, last-updated line, then the EXISTING document content unchanged below
// (numbered sections already in the source). Summary never replaces text.
export function DocPage({eyebrow,title,summary,updated,active,numbered,children}){
 return(<Shell eyebrow={eyebrow} title={title} sub={summary}>
  <style>{DOC_CSS}</style>
  <section className="hl-pad hl-cols" style={{padding:'48px 64px 72px',display:'grid',gridTemplateColumns:'1fr 2.4fr',gap:56,alignItems:'start'}}>
   <nav className="hl-rail" aria-label="Documents" style={{position:'sticky',top:88}}>
    <p className="hl-eyebrow" style={{marginBottom:8}}>Documents</p>
    {[['Help Centre','/help'],['Contact Support','/support'],...DOCS].map(([t,href])=>(
     <a key={href+t} href={href} style={href===active?{color:'#6D28D9',fontWeight:700}:{}}><span>{t}</span><span aria-hidden>→</span></a>))}
   </nav>
   <div>
    <div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:18,padding:'24px 28px',marginBottom:32}}>
     <p className="hl-eyebrow">In plain words</p>
     <p style={{fontSize:17,lineHeight:1.7,margin:'10px 0 0'}}>{summary}</p>
     <p style={{fontSize:13,color:'#666',margin:'12px 0 0'}}>This summary helps you navigate — it does not replace the full document below.</p>
     {updated&&<p style={{fontFamily:MONO,fontSize:12,letterSpacing:'.14em',textTransform:'uppercase',color:'#7A6AA0',margin:'16px 0 0'}}>Last updated : {updated}</p>}
    </div>
    <div className={"hl-doc"+(numbered?" hl-numbered":"")}>{children}</div>
   </div>
  </section>
 </Shell>);
}
