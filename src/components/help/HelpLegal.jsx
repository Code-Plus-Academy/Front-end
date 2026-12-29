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
.hl-wordmark-svg{height:clamp(20px,2vw,24px);width:auto;display:block;flex-shrink:0}
.hl-eyebrow{font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7A6AA0}
.hl-h1{font-size:64px;line-height:1.04;letter-spacing:-.03em;font-weight:600;margin:0}
.hl-card{display:block;background:#fff;border:1px solid ${LINE};border-radius:18px;padding:28px;transition:all .2s ease}
.hl-card:hover{border-color:#C9B8F2;transform:translateY(-3px);box-shadow:0 16px 40px rgba(139,61,255,.12)}
.hl-rail a{display:flex;justify-content:space-between;align-items:center;padding:16px 4px;border-bottom:1px solid ${LINE};font-size:16px}
.hl-rail a:hover{color:#6D28D9}
.hl-footlink{display:block;padding:7px 0;font-size:15px;color:#333;transition:all .15s}.hl-footlink:hover{color:#6D28D9;transform:translateX(4px)}.hl-acc{border-bottom:1px solid #E8E2F2}.hl-acc button{width:100%;display:flex;justify-content:space-between;padding:20px 24px;background:none;border:0;font:inherit;font-weight:700;cursor:pointer;text-align:left}.hl-footer-mobile{display:none}@media(max-width:1023px){.hl-footer-cols{grid-template-columns:repeat(3,1fr)!important}.hl-footer-top{grid-template-columns:1fr!important}}@media(max-width:640px){.hl-footer-cols{display:none!important}.hl-footer-mobile{display:block}}@media(max-width:900px){.hl-h1{font-size:40px}.hl-cols{grid-template-columns:1fr!important}.hl-pad{padding-left:20px!important;padding-right:20px!important}}
`;
function Shell({eyebrow,title,sub,children}){
 return(<div className="hl" style={{background:PAPER,color:INK,fontFamily:'Inter,system-ui,sans-serif'}}>
  <style>{CSS}</style>
  <div className="hl-frame">
   <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',height:64,padding:'0 24px',borderBottom:`1px solid ${LINE}`,background:'#fff'}}>
    <a href="/" style={{display:'flex',alignItems:'center',gap:10}}><img src="/focusgram_logo.webp" alt="" width={34} height={34} style={{borderRadius:10}}/><img src="/focusgram-logo.svg" alt="FocusGram" className="hl-wordmark-svg" loading="eager"/></a>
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
   <SiteFooter/>
  </div>
 </div>);
}

const FOOT_COLS=[
 ['Product',[['Feed','/feed'],['Explore','/explore'],['Quick Bites','/shorts'],['Deep Bites','/videos'],['Material','/notes'],['Articles','/articles']]],
 ['Explore',[['Material library','/notes'],['Explore topics','/explore'],['Search','/search'],['Community','/network'],['FAQ','/faq']]],
 ['Create / Studio',[['Creator Studio','/creator'],['Share material','/register'],['Download the app','/download'],['Join FocusGram free','/register']]],
 ['Learn & Support',[['Help Centre','/help'],['FAQ','/faq'],['Contact support','/support'],['Download help','/download']]],
 ['Company',[['About FocusGram','/about'],['Instagram — @_focusgram','https://www.instagram.com/_focusgram'],['Creator Studio','/creator'],['Download','/download']]],
 ['Legal',[['Legal hub','/legal'],['Terms','/terms'],['Privacy','/privacy'],['Cookie policy','/cookie-policy'],['Copyright','/copyright-policy'],['Grievance Officer','/legal/grievance-officer']]],
];
function SiteFooter(){
 const [open,setOpen]=useState(0);
 return(<footer style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="hl-gridbg" style={{backgroundColor:'#fff'}}>
   <div className="hl-footer-top" style={{display:'grid',gridTemplateColumns:'1.2fr 1fr',borderBottom:`1px solid ${LINE}`}}>
    <div className="hl-pad" style={{padding:'64px 48px'}}>
     <a href="/" style={{display:'flex',alignItems:'center',gap:10}}><img src="/focusgram_logo.webp" alt="" width={38} height={38} style={{borderRadius:11}}/><img src="/focusgram-logo.svg" alt="FocusGram" className="hl-wordmark-svg" loading="lazy"/></a>
     <p style={{fontSize:16,lineHeight:1.65,color:'#333',maxWidth:380,marginTop:20}}>Not Just Social. Social with Focus. Built for everyone who came to grow — posts, material and people pointing the same way.</p>
     <p style={{marginTop:24,display:'flex',gap:12,flexWrap:'wrap'}}>
      <a href="https://www.instagram.com/_focusgram" style={{display:'inline-flex',alignItems:'center',height:44,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:99,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',background:'#fff'}}>Instagram — @_focusgram</a>
      <a href="/download" style={{display:'inline-flex',alignItems:'center',height:44,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:99,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',background:'#fff'}}>Get the app</a>
     </p></div>
    <div className="hl-pad" style={{padding:'64px 48px',borderLeft:`1px solid ${LINE}`}}>
     <p className="hl-eyebrow">Start today</p>
     <p style={{fontSize:24,fontWeight:600,letterSpacing:'-.02em',margin:'16px 0 0'}}>Your next scroll can point somewhere.</p>
     <form action="/register" method="get" style={{display:'flex',gap:10,marginTop:24,flexWrap:'wrap'}}>
      <input type="email" name="email" placeholder="Your email" aria-label="Your email" style={{flex:'1 1 220px',height:54,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:16,fontSize:16,background:'#fff',color:INK}}/>
      <button type="submit" style={{height:54,cursor:'pointer',padding:'0 28px',border:0,borderRadius:16,background:GRAD,color:'#fff',fontWeight:700}}>Join FocusGram free</button>
     </form>
     <p style={{fontSize:13,color:'#666',marginTop:14}}>Free to start. Your content stays yours.</p>
    </div>
   </div>
   <div className="hl-footer-cols" style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',borderBottom:`1px solid ${LINE}`}}>
    {FOOT_COLS.map(([title,links],i)=>(<nav key={title} aria-label={title} style={{padding:'48px 28px 56px',borderLeft:i?`1px solid ${LINE}`:'none'}}>
     <p className="hl-eyebrow">{title}</p>
     <ul style={{listStyle:'none',padding:0,margin:'20px 0 0'}}>{links.map(([l,h])=>(<li key={l+h}><a className="hl-footlink" href={h}>{l}</a></li>))}</ul></nav>))}
   </div>
   <div className="hl-footer-mobile">
    {FOOT_COLS.map(([title,links],i)=>(<div key={title} className="hl-acc">
     <button aria-expanded={open===i} onClick={()=>setOpen(open===i?-1:i)}>{title}<span aria-hidden>{open===i?'−':'+'}</span></button>
     {open===i&&<ul style={{listStyle:'none',padding:'0 24px 20px',margin:0}}>{links.map(([l,h])=>(<li key={l+h}><a className="hl-footlink" href={h} style={{fontSize:16,padding:'10px 0'}}>{l}</a></li>))}</ul>}
    </div>))}
   </div>
   <div className="hl-pad" style={{display:'flex',flexWrap:'wrap',gap:16,justifyContent:'space-between',padding:'24px 48px',fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',color:'#555'}}>
    <span>© {new Date().getFullYear()} FocusGram</span><span>FOCUS · BUILD · CONNECT</span>
    <span><a href="/legal">Legal</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/terms">Terms</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/privacy">Privacy</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/cookie-policy">Cookies</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/help">Help</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/support">Support</a></span>
   </div>
  </div>
 </footer>);
}
function QuestionsCard(){
 return(<div style={{marginTop:32,background:'#fff',border:`1px solid ${LINE}`,borderRadius:18,padding:'24px'}}>
  <p className="hl-eyebrow">Questions?</p>
  <p style={{fontSize:15,lineHeight:1.65,color:'#444',margin:'12px 0 0'}}>Not sure what a document means for you? Ask a human, or find a plain answer first.</p>
  <p style={{display:'flex',flexDirection:'column',gap:10,marginTop:18}}>
   <a href="/support" style={{display:'block',textAlign:'center',padding:'14px 20px',borderRadius:14,background:GRAD,color:'#fff',fontWeight:700}}>Contact support</a>
   <a href="/help" style={{display:'block',textAlign:'center',padding:'14px 20px',borderRadius:14,border:`1px solid ${LINE}`,fontWeight:700,color:'#6D28D9'}}>Help Centre</a>
  </p>
 </div>);
}
const CATS=[
 ['Getting started','Account, sign up, pick your interests, first steps in the app.','/faq','account signup register interests start login'],
 ['Material & library','Find, save and upload research papers, PDFs and material by topic.','/notes','material notes pdf upload download save library research papers'],
 ['Quick & Deep Bites','Short concept videos and longer chapter videos — where they live.','/explore','quick bites deep bites video shorts explore watch'],
 ['Articles & reading','Long-form articles and step-by-step reading.','/articles','articles read blog long form'],
 ['Creator Studio','Upload and manage your content. Early and basic today, improving in the open.','/creator','creator studio upload publish manage'],
 ['Download & app','Get the FocusGram app and take your library in your pocket.','/download','download app android install mobile'],
 ['Privacy & your data','What we store, your choices, and the privacy policy in plain reach.','/privacy','privacy data delete account cookies policy'],
 ['Rules & safety','Terms, community expectations and how to report a problem.','/terms','terms rules safety report grievance copyright'],
];
const POPULAR=[
 ['What is FocusGram?','/faq'],['How do I upload my own material?','/faq'],
 ['Is Creator Studio ready?','/faq'],['How do I get started?','/faq'],
 ['Where are the terms and privacy policy?','/legal'],['How do I contact support?','/support'],
];
export function HelpCentre(){
 const [q,setQ]=useState(''); const [focus,setFocus]=useState(false);
 const cats=useMemo(()=>CATS.filter(c=>(c[0]+' '+c[1]+' '+c[3]).toLowerCase().includes(q.trim().toLowerCase())),[q]);
 const suggestions=useMemo(()=>{const t=q.trim().toLowerCase(); if(!t) return POPULAR;
   return [...CATS.map(c=>[c[0],c[2]]),...POPULAR].filter(([x])=>x.toLowerCase().includes(t)).slice(0,6);},[q]);
 return(<Shell eyebrow="Help Centre" title="Hi, how can we help?" sub="Search first. Most answers live here — browse by topic, and if you still need a human, support is one tap away.">
  <section className="hl-pad" style={{padding:'0 64px 72px'}}>
   {/* Polygon support visual: search hero + autocomplete overlay dropdown */}
   <div style={{position:'relative',maxWidth:820,margin:'-8px auto 0'}}>
    <input value={q} onChange={e=>setQ(e.target.value)} onFocus={()=>setFocus(true)} onBlur={()=>setTimeout(()=>setFocus(false),150)}
     placeholder="Search help — try “material”, “upload”, “privacy”…" aria-label="Search help" role="combobox" aria-expanded={focus}
     style={{width:'100%',height:64,padding:'0 28px',fontSize:17,border:`1px solid ${LINE}`,borderRadius:18,background:'#fff',outlineColor:'#8B3DFF',boxShadow:'0 18px 44px rgba(139,61,255,.14)'}}/>
    {focus&&suggestions.length>0&&(<div role="listbox" style={{position:'absolute',top:72,left:0,right:0,zIndex:20,background:'#fff',border:`1px solid ${LINE}`,borderRadius:16,boxShadow:'0 24px 56px rgba(31,36,48,.16)',overflow:'hidden'}}>
     <p className="hl-eyebrow" style={{padding:'16px 22px 6px',margin:0}}>{q.trim()?'Suggestions':'Popular searches'}</p>
     {suggestions.map(([t,href])=>(<a key={t+href} role="option" href={href} style={{display:'flex',justifyContent:'space-between',padding:'13px 22px',fontSize:16,borderTop:`1px solid ${LINE}`}}><span>{t}</span><span aria-hidden>→</span></a>))}
    </div>)}
   </div>
   {/* Browse card overlapping hero, 2-column categories */}
   <div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:22,padding:'36px',marginTop:44,boxShadow:'0 16px 44px rgba(31,36,48,.07)'}}>
    <p className="hl-eyebrow">Browse articles</p>
    <h2 style={{fontSize:30,letterSpacing:'-.02em',margin:'10px 0 24px'}}>Browse by topic</h2>
    <div className="hl-cols" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px 40px'}}>
     {cats.map(([t,d,href])=>(<a key={t} href={href} style={{display:'flex',gap:16,padding:'18px 4px',borderBottom:`1px solid ${LINE}`}}>
       <span aria-hidden style={{flex:'0 0 44px',height:44,borderRadius:13,background:GRAD,color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>{t[0]}</span>
       <span><strong style={{fontSize:18,letterSpacing:'-.01em'}}>{t}</strong>
       <span style={{display:'block',fontSize:14,lineHeight:1.55,color:'#555',marginTop:4}}>{d}</span></span>
       <span aria-hidden style={{marginLeft:'auto',color:'#6D28D9',fontWeight:700}}>→</span></a>))}
    </div>
    {cats.length===0&&<p style={{fontSize:17}}>No topic matches “{q}”. Try another word, or <a href="/support" style={{color:'#6D28D9',fontWeight:700}}>contact support</a>.</p>}
   </div>
   {/* Knowledge-base folder grids: count, 3 links, View all */}
   <h2 style={{fontSize:32,letterSpacing:'-.02em',margin:'64px 0 24px'}}>Knowledge base</h2>
   <div className="hl-cols" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:20}}>
    {CATS.map(([t,d,href],i)=>{const links=[POPULAR[i%POPULAR.length],POPULAR[(i+2)%POPULAR.length],POPULAR[(i+4)%POPULAR.length]];
     return(<div key={t} className="hl-card" style={{cursor:'default'}}>
      <p className="hl-eyebrow">Folder · {links.length} articles</p>
      <h3 style={{fontSize:22,letterSpacing:'-.02em',margin:'12px 0 6px'}}>{t}</h3>
      <p style={{fontSize:14,lineHeight:1.55,color:'#555',margin:'0 0 14px'}}>{d}</p>
      {links.map(([lt,lh])=>(<a key={lt} href={lh} style={{display:'flex',justifyContent:'space-between',padding:'9px 0',borderTop:`1px solid ${LINE}`,fontSize:14}}><span>{lt}</span><span aria-hidden>→</span></a>))}
      <a href={href} style={{display:'inline-block',marginTop:16,fontWeight:700,color:'#6D28D9'}}>View all →</a>
     </div>);})}
   </div>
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
    <QuestionsCard/>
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


function HelpfulForm(){
 const [vote,setVote]=useState(''); const [sent,setSent]=useState(false);
 return(<div style={{marginTop:48,background:'#fff',border:`1px solid ${LINE}`,borderRadius:18,padding:'28px'}}>
  <h2 style={{fontSize:22,letterSpacing:'-.02em',margin:'0 0 6px'}}>Was this helpful?</h2>
  <p style={{fontSize:14,color:'#555',margin:0}}>Tell us in one line — it goes to support with your note.</p>
  {sent?<p style={{fontSize:16,marginTop:18}}>Thanks — opening support so a human can follow up. <a href="/support" style={{color:'#6D28D9',fontWeight:700}}>Contact support →</a></p>:
  <form action="/support" method="get" onSubmit={()=>setSent(true)} style={{maxWidth:640,margin:'20px auto 0'}}>
   <div style={{display:'flex',gap:10,marginBottom:16}}>
    {['Yes','Not yet'].map(v=>(<button key={v} type="button" onClick={()=>setVote(v)} aria-pressed={vote===v}
      style={{padding:'12px 26px',borderRadius:99,cursor:'pointer',fontWeight:700,border:`1px solid ${vote===v?'#8B3DFF':LINE}`,background:vote===v?GRAD:'#fff',color:vote===v?'#fff':INK}}>{v}</button>))}
   </div>
   <label htmlFor="hl-feedback" style={{fontFamily:MONO,fontSize:12,letterSpacing:'.1em',textTransform:'uppercase',color:'#555',display:'block',marginBottom:6}}>Your note</label>
   <textarea id="hl-feedback" name="q" rows={3} placeholder="What were you trying to do?" style={{width:'100%',border:`1px solid ${LINE}`,borderRadius:12,padding:'12px 14px',fontSize:16,boxSizing:'border-box'}}/>
   <input type="hidden" name="helpful" value={vote}/>
   <button type="submit" style={{marginTop:16,padding:'14px 30px',border:0,borderRadius:14,background:GRAD,color:'#fff',fontWeight:700,cursor:'pointer'}}>Send to support</button>
  </form>}
 </div>);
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
.hl-doc button{border-radius:99px!important}
.hl-doc .btn-primary{background:linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)!important;color:#fff!important;border:0!important;padding:14px 30px!important;font-weight:700!important;cursor:pointer}
.hl-doc select{appearance:none;-webkit-appearance:none;padding-right:44px!important;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236D28D9' stroke-width='2.4'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 16px center!important;cursor:pointer}
.hl-doc input:focus,.hl-doc select:focus,.hl-doc textarea:focus{outline:2px solid #8B3DFF;outline-offset:1px;border-color:#8B3DFF!important}
.hl-doc form{max-width:640px;margin-left:auto;margin-right:auto}.hl-doc label{display:block;margin-bottom:6px;font-family:${MONO};font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#555}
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
    {DOCS.map(([t,href])=>(
     <a key={href+t} href={href} style={href===active?{color:'#6D28D9',fontWeight:700}:{}}><span>{t}</span><span aria-hidden>→</span></a>))}
    <QuestionsCard/>
   </nav>
   <div>
    <div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:18,padding:'24px 28px',marginBottom:32}}>
     <p className="hl-eyebrow">In plain words</p>
     <p style={{fontSize:17,lineHeight:1.7,margin:'10px 0 0'}}>{summary}</p>
     <p style={{fontSize:13,color:'#666',margin:'12px 0 0'}}>This summary helps you navigate — it does not replace the full document below.</p>
     {updated&&<p style={{fontFamily:MONO,fontSize:12,letterSpacing:'.14em',textTransform:'uppercase',color:'#7A6AA0',margin:'16px 0 0'}}>Last updated : {updated}</p>}
    </div>
    <div className={"hl-doc"+(numbered?" hl-numbered":"")}>{children}</div>
    <HelpfulForm/>
   </div>
  </section>
 </Shell>);
}

// Compliance & Support arrangement (Polygon reference, founder 2026-12-25):
// search help first, then the ticket desk, compliance documents in the left
// rail. The existing ticket form and its logic stay untouched inside; only
// the arrangement around it changes, buttons in our gradient pill style.
export function SupportDesk({children}){
 return(<Shell eyebrow="Compliance & Support" title="Compliance & Support Desk" sub="Search help first for quick answers. For reports, DPDP requests and content moderation, file a ticket below and track your cases here.">
  <style>{DOC_CSS+'.hl-doc div:has(>h1){display:none}'}</style>
  <section className="hl-pad hl-cols" style={{padding:'48px 64px 72px',display:'grid',gridTemplateColumns:'1fr 2.4fr',gap:56,alignItems:'start'}}>
   <nav className="hl-rail" aria-label="Compliance documents" style={{position:'sticky',top:88}}>
    <p className="hl-eyebrow" style={{marginBottom:8}}>Compliance</p>
    {DOCS.map(([t,href])=>(<a key={href+t} href={href}><span>{t}</span><span aria-hidden>→</span></a>))}
    <QuestionsCard/>
   </nav>
   <div>
    <div className="hl-cols" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16,marginBottom:32}}>
     {[['1 · Search help first','Most answers live in the Help Centre — browse by topic before filing.','/help','Open Help Centre'],
       ['2 · File a ticket','Reports, DPDP requests and moderation issues go to the desk below.','#support-form','Go to the form'],
       ['3 · Track & appeal','Sign in to see your filed reports, claims on your content, and appeals.','/login','Log in to track']].map(([t,d,href,cta])=>(
      <a key={t} className="hl-card" href={href} style={{padding:'22px 24px'}}>
       <h2 style={{fontSize:19,letterSpacing:'-.01em',margin:'0 0 8px'}}>{t}</h2>
       <p style={{fontSize:14,lineHeight:1.6,color:'#444',margin:'0 0 14px'}}>{d}</p>
       <span style={{fontWeight:700,color:'#6D28D9'}}>{cta} →</span></a>))}
    </div>
    <div id="support-form" style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:20,padding:'32px',scrollMarginTop:88}}>
     <p className="hl-eyebrow">Support desk</p>
     <h2 style={{fontSize:28,letterSpacing:'-.02em',margin:'10px 0 6px'}}>File or track a case</h2>
     <p style={{fontSize:15,lineHeight:1.65,color:'#444',margin:'0 0 24px',maxWidth:640}}>Tell us what happened, what you expected, and add evidence links if you have them. That gets you a useful answer faster.</p>
     <div className="hl-doc">{children}</div>
    </div>
    <HelpfulForm/>
   </div>
  </section>
 </Shell>);
}
