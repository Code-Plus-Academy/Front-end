'use client';
import { useEffect, useRef, useState } from 'react';
// Screenshots (~1.66MB base64 in ./shots) load in the background after first
// paint, so hero text/buttons are never blocked by them. Quality untouched.
const LONG_FEED_SHOT='/Screenshot_2026-12-25-08-07-03-75.jpg';
let shotsCache=null,shotsPromise=null;
function useShots(){
 const [shots,setShots]=useState(shotsCache);
 useEffect(()=>{if(shotsCache){setShots(shotsCache);return;}
  let live=true;
  const load=()=>{shotsPromise??=import('./shots').then(m=>{shotsCache=m;return m;});
   shotsPromise.then(m=>{if(live)setShots(m);});};
  const idle=typeof window.requestIdleCallback==='function';
  const id=idle?window.requestIdleCallback(load,{timeout:1500}):setTimeout(load,400);
  return()=>{live=false;if(idle&&window.cancelIdleCallback)window.cancelIdleCallback(id);else clearTimeout(id);};
 },[]);
 return shots;
}

const INK='#1F2430', PURPLE='#8B3DFF', LINE='#E8E2F2', PAPER='#FFFBF4', GRAD='linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)', GRADT={background:GRAD,WebkitBackgroundClip:'text',backgroundClip:'text',color:'transparent'}, MONO='ui-monospace,SFMono-Regular,Menlo,monospace';
const STEPS=[
 {k:'Share',t:'Notes leave the drawer.',d:'Three students, three notebooks. One tap each, and the notes stop living in a drawer — they enter one shared library.',img:'NOTES_SHOT'},
 {k:'Organise',t:'Filed where you will find them.',d:'Subject, chapter, topic. The note is shelved by what it teaches, not by who uploaded it or when.',img:'NOTES_SHOT'},
 {k:'Improve',t:'Rough becomes readable.',d:'Handwriting stays, but a clean summary and key points sit with it — the same note, easier to revise at 11 pm.',img:'FEED_SHOT'},
 {k:'Discover',t:'Found three ways.',d:'Search it, get it recommended for your goal, or see it from your own class. One note, three honest paths to it.',img:'QUICK_SHOT'},
 {k:'Learn',t:'Opened, finished, ticked.',d:'You read it, you finish the chapter, the progress ring closes. Small proof that today moved.',img:'QUICK_SHOT'},
 {k:'Give back',t:'Back to the three who shared.',d:'The improved note returns to the same students — with thanks attached. Knowledge that circulates, grows.',img:'FEED_SHOT'},
];
const BENEFITS=[
 {img:'FEED_SHOT',alt:'FocusGram Feed — real app screen',k:'1 · FEED',t:'The first screen you land on',d:'Posts, notes and videos from students learning the same subjects as you. This is your home screen in the app.'},
 {img:'NOTES_SHOT',alt:'FocusGram Notes — real app screen',k:'2 · NOTES',t:'Notes for your subject and chapter',d:'PDFs and handwritten notes shared by students. Open a note, save it, and revise from it — even offline.'},
 {img:'QUICK_SHOT',alt:'FocusGram Quick Bites — real app screen',k:'3 · QUICK BITES',t:'One concept in one short video',d:'Short videos, each teaching one idea completely. Watch one in a five-minute break and still move forward.'},
];
const FAQS=[
 ['What is FocusGram?','A social app built around learning: a feed, Quick Bites, Deep Bites, notes, articles and your study circle — all pointing at your goal instead of away from it.'],
 ['Who is it for?','Students in India first — school, college and competitive-exam learners — and anyone who opens their phone to learn one thing and wants to stay with it.'],
 ['Can I upload my own notes?','Yes. Upload notes and PDFs so other students can learn from them. Your content stays yours; FocusGram only displays it.'],
 ['Is Creator Studio ready?','Creator Studio exists in an early, basic form for uploading and managing content. It is improving, and we describe it honestly as basic today.'],
 ['How do I start?','Open FocusGram, pick your goal and subjects, and follow people learning the same things. Your first note or Quick Bite is one tap away.'],
];
const CSS=`
.fg *{box-sizing:border-box}.fg a{text-decoration:none;color:inherit}
.fg-frame{max-width:1440px;margin:0 auto;border-left:1px solid ${LINE};border-right:1px solid ${LINE};position:relative}
.fg-gridbg{background-image:linear-gradient(to right,rgba(31,36,48,.075) 1px,transparent 1px),linear-gradient(to bottom,rgba(31,36,48,.04) 1px,transparent 1px);background-size:calc(100%/12) 100%,100% 96px}
.fg-eyebrow{font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7A6AA0}
.fg-h1{font-size:72px;line-height:1.02;letter-spacing:-.03em;font-weight:600;margin:0}
.fg-h2{font-size:64px;line-height:1.05;letter-spacing:-.025em;font-weight:600;margin:0}
.fg-body{font-size:18px;line-height:1.6;color:#1A1A1A}
.fg-btn{display:inline-flex;align-items:center;height:56px;padding:0 30px;background:linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6);color:#fff!important;font-size:16px;font-weight:700;white-space:nowrap;border:none;border-radius:16px;box-shadow:0 10px 28px rgba(139,61,255,.30)}
.fg-btn2{display:inline-flex;align-items:center;height:56px;padding:0 30px;background:#fff;color:${INK}!important;font-size:16px;font-weight:600;white-space:nowrap;border:1px solid ${LINE};border-radius:16px}
.fg-navlink{display:flex;align-items:center;height:64px;padding:0 24px;border-left:1px solid ${LINE};font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase}
.fg-navlink:hover{background:${PAPER}}
.fg-menu{position:relative}
.fg-menu>button{display:flex;align-items:center;gap:8px;height:64px;padding:0 24px;border:none;border-left:1px solid ${LINE};background:transparent;font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;color:${INK}}
.fg-menu:hover>button,.fg-menu:focus-within>button{background:${PAPER}}
.fg-dropdown{position:absolute;top:64px;left:0;width:360px;background:#fff;border:1px solid ${LINE};border-top:none;border-radius:0 0 18px 18px;box-shadow:0 28px 60px rgba(31,36,48,.14);padding:10px;opacity:0;visibility:hidden;transform:translateY(8px);transition:all .22s ease;z-index:70}
.fg-menu:hover .fg-dropdown,.fg-menu:focus-within .fg-dropdown{opacity:1;visibility:visible;transform:translateY(0)}
.fg-dropdown a{display:block;padding:14px 16px;border-radius:12px}
.fg-dropdown a:hover{background:${PAPER}}
.fg-dropdown b{display:block;font-size:16px;letter-spacing:-.01em}
.fg-dropdown span{display:block;font-size:14px;line-height:1.5;color:#444;margin-top:4px;text-transform:none;letter-spacing:0;font-family:Inter,system-ui,sans-serif}
.fg-chip{height:48px;padding:0 22px;border-radius:99px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.12);color:#fff;font-size:15px;font-weight:600;cursor:pointer}
.fg-chip[aria-pressed=true]{background:#fff;color:#6D28D9}
@media(max-width:1023px){.fg-h1{font-size:48px}.fg-h2{font-size:40px}.fg-hero{grid-template-columns:1fr!important}.fg-navlinks{display:none!important}.fg-flow{grid-template-columns:1fr!important}.fg-cards{grid-template-columns:1fr!important}.fg-compare{grid-template-columns:1fr!important}.fg-footer{grid-template-columns:1fr 1fr!important}.fg-stats{grid-template-columns:1fr 1fr!important}.fg-audience{grid-template-columns:1fr 1fr!important}.fg-sections{grid-template-columns:1fr!important}.fg-pillars{grid-template-columns:1fr!important}}
@keyframes fg-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes fg-fadeup{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
@keyframes fg-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes fg-pulse-dot{0%,100%{box-shadow:0 0 0 0 rgba(139,61,255,.45)}50%{box-shadow:0 0 0 10px rgba(255,61,166,0)}}
.fg-marquee-track{display:flex;width:max-content;animation:fg-marquee 28s linear infinite}
.fg-marquee-track:hover{animation-play-state:paused}
.fg-step-anim{animation:fg-fadeup .45s ease both}
.fg-float{animation:fg-float 6s ease-in-out infinite}
.fg-card img{transition:transform .8s ease}
.fg-card:hover img{transform:scale(1.05) translateY(-8px)}
.fg-card .fg-arrow{display:inline-block;transition:transform .3s ease}
.fg-card:hover .fg-arrow{transform:translateX(6px)}
@media(prefers-reduced-motion:reduce){.fg-marquee-track,.fg-float,.fg-step-anim{animation:none}}
.fg-footlink{display:block;padding:7px 0;font-size:15px;color:#333;border-radius:8px}
.fg-footlink:hover{color:#6D28D9;transform:translateX(3px)}
.fg-footlink{transition:all .2s ease}
.fg-footer-mobile{display:none}
.fg-acc{border-bottom:1px solid ${LINE}}
.fg-acc>button{width:100%;display:flex;justify-content:space-between;align-items:center;padding:20px 24px;background:none;border:none;cursor:pointer;font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:${INK}}
.fg-acc ul{list-style:none;margin:0;padding:0 24px 20px}
@media(max-width:1023px){.fg-footer-cols{grid-template-columns:repeat(3,1fr)!important}.fg-footer-top{grid-template-columns:1fr!important}}
@media(max-width:640px){.fg-footer-cols{display:none!important}.fg-footer-mobile{display:block}.fg-footer-legal{padding:20px 24px!important}}
@media(max-width:767px){.fg-mpad{padding-left:20px!important;padding-right:20px!important}.fg-sechead{padding:64px 20px 32px!important}.fg-herotext{padding:56px 20px 40px!important}.fg-sections{grid-template-columns:minmax(0,1fr)!important}.fg-section-card{flex-direction:column!important;padding:32px 20px!important;gap:24px!important;min-width:0;border-left:none!important}.fg-section-card:not(:first-child){border-top:1px solid ${LINE}!important}.fg-section-text{width:100%;min-width:0}.fg-section-img{width:100%!important;height:340px!important}.fg-section-img img{display:block;width:100%;height:100%}}@media(max-width:560px){.fg-h1{font-size:40px}.fg-h2{font-size:34px}}

@keyframes fg-phone-glowup{from{opacity:0;transform:translateY(36px) scale(.965);filter:brightness(.82) saturate(.85)}to{opacity:1;transform:translateY(0) scale(1);filter:brightness(1) saturate(1)}}
.fg-feedphone{--fg-phone-h:calc(100svh - 64px);width:min(440px,100%);height:var(--fg-phone-h);margin:0 auto;border:3px solid #141824;border-radius:26px;overflow:hidden;background:#fff;position:relative;animation:fg-phone-glowup 1.6s cubic-bezier(.22,.8,.24,1) both;box-shadow:0 0 calc(24px + var(--fg-feed-p,0) * 72px) rgba(139,61,255,calc(.18 + var(--fg-feed-p,0) * .34)),0 24px 70px rgba(59,91,255,.20)}
.fg-feedphone img{width:100%;height:auto;display:block;will-change:transform;transform:translateY(calc(-1.66% - var(--fg-feed-p,0) * (98.34% - var(--fg-phone-h))))}
.fg-feedstage{position:relative}
.fg-feedstage::before{content:'';position:absolute;inset:0;background:radial-gradient(60% 55% at 50% 45%,rgba(139,61,255,.28),rgba(34,195,238,.10) 55%,transparent 75%);opacity:calc(.25 + var(--fg-feed-p,0) * .75);transition:opacity .3s linear;pointer-events:none}
.fg-feedintro{position:absolute;left:64px;top:50%;transform:translateY(-50%);z-index:3;width:min(500px,40vw);pointer-events:none}
.fg-feedintro .fg-feedintro-d{font-size:12px;line-height:1.45;color:#5B6472}
@media(max-width:1023px){.fg-hero>*{grid-column:auto!important}.fg-feedstage{position:absolute!important;left:0;right:0;bottom:0;top:calc(var(--fg-lock,0)*var(--fg-intro-h,122px));z-index:0}.fg-feedphone{--fg-phone-h:calc(100svh - 64px - var(--fg-lock,0)*var(--fg-intro-h,122px));width:100vw;height:100%;border:none;border-radius:0}.fg-heroscroll-text{position:relative;z-index:2;align-self:start;padding:28px 20px 16px!important;justify-content:flex-start!important;background:rgba(255,251,244,.98);border-bottom:1px solid #E8E2F2;box-shadow:0 10px 28px rgba(20,24,36,.10)}.fg-heroscroll-text .fg-body{display:none}.fg-heroscroll-text .fg-btn,.fg-heroscroll-text .fg-btn2{height:48px;padding:0 20px}.fg-feedintro{left:0;right:0;top:0;transform:none;width:auto;padding:10px 16px 8px;background:#fff;border-bottom:1px solid #E8E2F2;box-shadow:0 10px 28px rgba(20,24,36,.10)}.fg-feedintro .fg-h2{font-size:20px!important;line-height:1.15;margin-top:0!important}.fg-feedintro .fg-feedintro-d{font-size:11px!important;line-height:1.35;margin-top:5px!important}}
@media(prefers-reduced-motion:reduce){.fg-feedphone{animation:none}.fg-feedphone img{transform:translateY(-1.66%)}}
.fg-winphone{--fg-phone-h:min(calc(100svh - 64px),940px);width:min(440px,100%);height:var(--fg-phone-h);margin:0 auto;border:3px solid #141824;border-radius:26px;overflow:hidden;background:#fff;position:relative;box-shadow:0 0 calc(24px + var(--fg-win-p,0) * 72px) rgba(139,61,255,calc(.18 + var(--fg-win-p,0) * .34)),0 24px 70px rgba(59,91,255,.20)}
.fg-winphone .fg-winimg{position:absolute;left:0;top:0;width:100%;height:auto;display:block;will-change:transform,opacity}
.fg-appnav{position:absolute;left:auto;right:10px;bottom:10px;z-index:6;display:flex;align-items:flex-end;justify-content:flex-end;gap:2px;background:rgba(255,255,255,.96);border:1px solid #E8E2F2;border-radius:99px;padding:6px 8px 5px;box-shadow:0 10px 28px rgba(20,24,36,.16)}
.fg-appnav button{border:none;background:none;cursor:pointer;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:8px;letter-spacing:.08em;text-transform:uppercase;color:#5B6472;display:flex;flex-direction:column;align-items:center;gap:1px;padding:1px 4px}
.fg-appnav button .fg-navico{font-size:14px;line-height:1}
.fg-appnav button[aria-current="page"]{color:#2F6BFF;font-weight:700}
.fg-appnav .fg-navplus{width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#22C3EE,#3B5BFF);color:#fff;font-size:20px;align-items:center;justify-content:center;margin-top:-16px;box-shadow:0 10px 24px rgba(59,91,255,.45);padding:0}
.fg-wintabs{display:flex;gap:8px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-top:20px;padding:4px 2px;max-width:100%}.fg-wintabs::-webkit-scrollbar{display:none}.fg-wintabs button{flex:0 0 auto}
.fg-wintabs button{height:44px;padding:0 18px;border-radius:99px;border:1px solid #E8E2F2;background:#fff;font-size:15px;font-weight:600;cursor:pointer;color:#1F2430}
.fg-wintabs button[aria-current="true"]{background:linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6);color:#fff;border-color:transparent}
@media(max-width:1023px){.fg-winstage{position:absolute!important;inset:0;z-index:0}.fg-winphone{--fg-phone-h:calc(100svh - 64px);width:100vw;height:100%;border:none;border-radius:0}.fg-wintext{position:relative;z-index:3;align-self:start;padding:10px 16px 8px!important;justify-content:flex-start!important;background:#fff;border-bottom:1px solid #E8E2F2;box-shadow:0 10px 28px rgba(20,24,36,.10)}.fg-wintext .fg-body{display:none}.fg-wintext .fg-h2{font-size:30px}.fg-wintext .fg-body{display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13px!important;line-height:1.4;margin-top:6px!important}.fg-wintext .fg-winprog{display:none!important}.fg-wintabs{margin-top:8px!important;flex-wrap:nowrap!important;overflow-x:auto;padding-bottom:4px}.fg-wintabs button{height:38px;padding:0 14px;font-size:13px;white-space:nowrap}}
@media(prefers-reduced-motion:reduce){.fg-winphone .fg-winimg{transition:none!important}}

`;
function Wordmark({light}){return(<a href="/" style={{display:'flex',alignItems:'center',gap:10}} aria-label="FocusGram home"><img src="/focusgram_logo.webp" alt="" width={34} height={34} style={{borderRadius:10,display:'block'}}/><span style={{fontSize:20,fontWeight:700,letterSpacing:'-.02em',color:light?'#fff':INK}}>Focus<span style={light?{}:GRADT}>Gram</span></span></a>)}
const MENUS=[
 ['Learn',[['Quick Bites','/explore','One concept in one short video — a five-minute break that still teaches.'],['Deep Bites','/explore','Longer videos for chapters that cannot be rushed.'],['Articles','/articles','Step-by-step reading when you want the full picture.']]],
 ['Notes',[['Notes library','/notes','PDFs and handwritten notes filed by subject and chapter.'],['Search notes','/notes','Find the exact topic before your next class or test.'],['Share your notes','/register','Your notebook can become another student\'s revision.']]],
 ['Create',[['Creator Studio','/creator','Upload and manage content — early and basic today, improving in the open.'],['Download the app','/download','Take your library and study circle in your pocket.'],['About FocusGram','/about','Why we built a social app that points at your goal.']]],
];
function Nav(){
 const [open,setOpen]=useState(false);const [hide,setHide]=useState(false);
 useEffect(()=>{const f=()=>{const el=document.getElementById('fg-windows');const feed=document.getElementById('fg-feed-scroll');let h=false;if(el){const r=el.getBoundingClientRect();h=r.top<=64&&r.bottom>=window.innerHeight;}if(feed){const r=feed.getBoundingClientRect();const total=Math.max(1,r.height-window.innerHeight);const pr=(64-r.top)/total;if(pr>0.40&&r.bottom>=window.innerHeight)h=true;}setHide(h);};
  f();window.addEventListener('scroll',f,{passive:true});window.addEventListener('resize',f);
  return()=>{window.removeEventListener('scroll',f);window.removeEventListener('resize',f)};},[]);
 return(<><div style={{height:64}} aria-hidden/><header style={{position:'fixed',top:0,left:0,right:0,zIndex:60,background:'#fff',borderBottom:`1px solid ${LINE}`,transform:hide&&!open?'translateY(-100%)':'none',transition:'transform .35s ease'}}>
  <div className="fg-frame fg-gridbg" style={{display:'flex',alignItems:'stretch',height:64,backgroundColor:'#fff'}}>
   <div style={{display:'flex',alignItems:'center',padding:'0 24px',flex:'0 0 auto'}}><Wordmark/></div>
   <nav className="fg-navlinks" style={{display:'flex',marginLeft:'auto'}} aria-label="Primary">
    {MENUS.map(([label,items])=>(<div key={label} className="fg-menu">
     <button aria-haspopup="true">{label}<span aria-hidden style={{fontSize:10}}>▾</span></button>
     <div className="fg-dropdown">{items.map(([t,h,d])=>(<a key={t} href={h}><b>{t}</b><span>{d}</span></a>))}</div>
    </div>))}
    <a href="/login" className="fg-navlink">Log in</a>
   </nav>
   <a href="/register" style={{marginLeft:'auto',display:'flex',alignItems:'center',padding:'0 28px',background:GRAD,color:'#fff',fontFamily:MONO,fontSize:12,letterSpacing:'.14em',textTransform:'uppercase',whiteSpace:'nowrap'}}>Start learning free</a>
   <button onClick={()=>setOpen(!open)} aria-label="Menu" aria-expanded={open} style={{width:64,border:'none',borderLeft:`1px solid ${LINE}`,background:'#fff',fontSize:20,cursor:'pointer'}}>{open?'✕':'☰'}</button>
  </div>
  {open&&<nav style={{borderTop:`1px solid ${LINE}`,background:'#fff',maxHeight:'calc(100vh - 64px)',overflowY:'auto'}}>{MENUS.map(([label,items])=>(<div key={label} style={{borderBottom:`1px solid ${LINE}`,padding:'18px 24px'}}>
   <p className="fg-eyebrow" style={{margin:0}}>{label}</p>
   {items.map(([t,h,d])=>(<a key={t} href={h} style={{display:'block',padding:'12px 0 0'}}><b style={{fontSize:17}}>{t}</b><span style={{display:'block',fontSize:14,color:'#444',marginTop:3}}>{d}</span></a>))}
  </div>))}<a href="/login" style={{display:'block',padding:'18px 24px',fontFamily:MONO,fontSize:13,letterSpacing:'.12em',textTransform:'uppercase'}}>Log in</a></nav>}
 </header></>);
}
function Hero(){
 const wrapRef=useRef(null);const introRef=useRef(null);const [introH,setIntroH]=useState(122);const [prog,setProg]=useState(0);const [phase,setPhase]=useState('before');const [pinned,setPinned]=useState(true);
 useEffect(()=>{if(!introRef.current||typeof ResizeObserver==='undefined')return;const ro=new ResizeObserver(()=>{if(introRef.current)setIntroH(introRef.current.offsetHeight);});ro.observe(introRef.current);return()=>ro.disconnect();},[]);
 useEffect(()=>{const mq=window.matchMedia('(prefers-reduced-motion: no-preference)');
  const update=()=>{setPinned(mq.matches);if(!wrapRef.current)return;const r=wrapRef.current.getBoundingClientRect();const total=Math.max(1,r.height-window.innerHeight);
   setProg(Math.min(1,Math.max(0,(64-r.top)/total)));
   setPhase(r.top>64?'before':(r.bottom<window.innerHeight?'after':'during'));};
  update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
  return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};},[]);
 const scrollFeed=(e)=>{if(!pinned||!wrapRef.current)return;e.preventDefault();
  const r=wrapRef.current.getBoundingClientRect();const start=window.scrollY;
  const end=start+r.top-64+Math.max(0,r.height-window.innerHeight);
  if(end<=start+4)return;const t0=performance.now(),dur=2600;
  const step=(t)=>{const p=Math.min(1,(t-t0)/dur);const ease=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
   window.scrollTo(0,start+(end-start)*ease);if(p<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);};
 const seg=(a,b)=>pinned?Math.min(1,Math.max(0,(prog-a)/(b-a))):1;
 const bannerOut=seg(0.14,0.20);           // Phase 1: banner holds full screen, then leaves
 const introIn=seg(0.18,0.24);             // Phase 2: Feed screen + introduction
 const fullP=seg(0.40,0.46);               // Phase 3: intro leaves, Feed full starting screen
 const introP=introIn*(1-fullP);
 const lockP=introP;
 const feedP=seg(0.52,1);                  // scrolling starts only after full starting screen hold
 const riseP=seg(0,0.18);
 const panelStyle=!pinned?{}:phase==='during'
  ?{position:'fixed',top:64*(1-fullP),left:0,right:0,height:`calc(100vh - ${64*(1-fullP)}px)`,zIndex:5,background:`rgba(255,251,244,${1-feedP*0.88})`,overflow:'hidden'}
  :{position:'absolute',left:0,right:0,height:'calc(100vh - 64px)',overflow:'hidden',background:PAPER,...(phase==='before'?{top:0}:{bottom:0})};
 return(<section className="fg-frame fg-gridbg" style={{background:PAPER,position:'relative',zIndex:2}}>
  <div ref={wrapRef} id="fg-feed-scroll" style={{height:pinned?'440vh':'auto',position:'relative'}}>
   <div style={{...panelStyle,'--fg-lock':lockP,'--fg-intro-h':introH+'px'}}>
    <div className="fg-hero" style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',height:'100%',maxWidth:1440,margin:'0 auto'}}>
     <div className="fg-herotext fg-heroscroll-text" style={{gridColumn:'1 / span 6',padding:'64px 48px 48px 64px',display:'flex',flexDirection:'column',justifyContent:'center',minWidth:0,opacity:1-bannerOut,visibility:bannerOut>=1?'hidden':'visible',pointerEvents:bannerOut>0.5?'none':'auto',transform:`translateY(${-18*bannerOut}px)`}}>
      <p className="fg-eyebrow" style={{margin:0}}>For students across India</p>
      <h1 className="fg-h1" style={{marginTop:24,maxWidth:680}}>Open your phone to learn. <span style={GRADT}>Stay with it.</span></h1>
      <p className="fg-body" style={{marginTop:24,maxWidth:560}}>You came for one chapter, one concept, one note. FocusGram keeps the feed, the videos and your study circle pointed at that — so the scroll works for your goal, not against it.</p>
      <div style={{marginTop:32,display:'flex',gap:14,flexWrap:'wrap'}}><a href="/register" className="fg-btn">Start learning free</a><a href="/explore" onClick={scrollFeed} className="fg-btn2">See what students share ↓</a></div>
      <div style={{marginTop:36,maxWidth:420}} aria-hidden>
       <p style={{fontFamily:MONO,fontSize:12,letterSpacing:'.14em',textTransform:'uppercase',color:PURPLE,margin:'0 0 12px'}}>{feedP>0.92?'Next screen — Explore ↓':bannerOut<1?'Keep scrolling — Start learning ↓':'Keep scrolling — the Feed scrolls with you ↓'}</p>
       <div style={{height:6,borderRadius:99,background:'#EFE9F8',position:'relative'}}><div style={{position:'absolute',left:0,top:0,bottom:0,width:`${feedP*100}%`,background:GRAD,borderRadius:99}}/></div>
      </div>
     </div>
     <div ref={introRef} className="fg-feedintro" aria-hidden={lockP<0.5} style={{opacity:introP,visibility:introP<=0?'hidden':'visible'}}>
      <h2 className="fg-h2">Your daily learning feed, <span style={GRADT}>pointed at your goal.</span></h2>
      <p className="fg-feedintro-d" style={{marginTop:10,maxWidth:460}}>Posts, notes and videos from students learning what you are learning — opening the app starts with direction, not distraction.</p>
     </div>
     <div className="fg-feedstage" style={{gridColumn:'7 / span 6',display:'flex',alignItems:'stretch',justifyContent:'center',padding:0,minHeight:0,'--fg-feed-p':feedP,opacity:introIn,filter:`brightness(${0.7+0.3*introIn}) saturate(${0.78+0.22*introIn})`,transform:`translateY(${(1-riseP)*18}vh) scale(${0.985+0.015*introIn})`,transition:'opacity .35s ease,filter .35s ease,transform .35s ease'}}>
      <div className="fg-feedphone" style={{'--fg-feed-p':feedP}}>
       <img src={LONG_FEED_SHOT} fetchPriority="low" decoding="async" alt="FocusGram Feed — real long app screenshot, scrolling as you scroll the page"/>
      </div>
     </div>
    </div>
   </div>
  </div>
  <div style={{overflow:'hidden',borderTop:`1px solid ${LINE}`,background:'#fff'}} aria-label="FocusGram features">
   <div className="fg-marquee-track">
    {[0,1].map(copy=>(<div key={copy} aria-hidden={copy===1} style={{display:'flex'}}>{['NOTES','QUICK BITES','DEEP BITES','ARTICLES','STUDY CIRCLE','SEARCH','REVISION','YOUR GOAL'].map(x=>(<div key={x} style={{padding:'20px 40px',borderLeft:`1px solid ${LINE}`,fontFamily:MONO,fontSize:12,letterSpacing:'.14em',whiteSpace:'nowrap'}}>{x}&nbsp;&nbsp;<span style={GRADT}>●</span></div>))}</div>))}
   </div>
  </div>
 </section>);
}
function ExploreStart(){
 const shots=useShots();
 return(<section className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="fg-hero" style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',alignItems:'center'}}>
   <div className="fg-sechead" style={{gridColumn:'1 / span 7',padding:'96px 64px'}}>
    <p className="fg-eyebrow">Next screen — Explore</p>
    <h2 className="fg-h2" style={{marginTop:24,maxWidth:760}}>The Feed ends. <span style={GRADT}>Explore begins.</span></h2>
    <p className="fg-body" style={{marginTop:24,maxWidth:620}}>Find any chapter, subject or topic in seconds — Deep Bites, Quick Bites, notes and articles, discovered by syllabus, not by noise.</p>
    <p style={{marginTop:36}}><a href="/explore" className="fg-btn">Explore now</a></p>
   </div>
   <div style={{gridColumn:'8 / span 5',padding:'48px 32px',display:'flex',justifyContent:'center'}}>
    <img src={shots?.DEEP_SHOT} alt="FocusGram Explore — real app screen" loading="lazy" decoding="async" style={{width:'min(320px,84vw)',border:`1px solid ${LINE}`,borderRadius:28,boxShadow:'0 24px 60px rgba(59,91,255,.18)',display:'block'}}/>
   </div>
  </div>
 </section>);
}

const WINDOWS=[
 {id:'explore',k:'Explore',nav:'explore',img:'EXPLORE_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Explore — real app screen, Videos tab',t:'Explore begins.',d:'The Feed ends and Explore begins — Videos, Quick Bite, Notes and Articles in one place, discovered by syllabus, not by noise.',h:'/explore',cta:'Explore now'},
 {id:'quick',k:'Quick Bites',nav:'explore',img:'QUICK_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Quick Bites — real app screen',t:'One concept. One short video.',d:'Quick Bites teach a single idea completely — revision and new concepts in the time of a five-minute break.',h:'/shorts',cta:'Watch Quick Bites'},
 {id:'deep',k:'Deep Bites',nav:'explore',img:'DEEP_WIN_SHOT',crop:3.4,start:0.45,alt:'FocusGram Deep Bites videos — real app screen',t:'Full chapters, at full depth.',d:'Deep Bites are longer video lessons for topics that cannot be rushed, skimmed or understood from a summary alone.',h:'/videos',cta:'Watch Deep Bites'},
 {id:'notes',k:'Notes',nav:'explore',img:'NOTES_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Notes — real app screen',t:'Notes, filed where you find them.',d:'Class notes and PDFs shared by students, organised by subject and chapter — searchable and ready for revision night.',h:'/notes',cta:'Browse Notes'},
 {id:'articles',k:'Articles',nav:'explore',img:'ARTICLES_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Articles — real app screen',t:'Read it properly, step by step.',d:'Articles explain a topic in order — definitions, examples and reasoning — not just the final answer.',h:'/articles',cta:'Read Articles'},
 {id:'network',k:'Network',nav:'network',img:'NETWORK_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Network and Messages — real app screen',t:'Your people, on the same path.',d:'Messages and a network of students learning the same things — doubts, notes and study plans without leaving FocusGram.',h:'/network',cta:'Meet your network'},
];
function AppNav({active,go}){
 const item=(id,ico,label)=>(<button key={id} onClick={()=>go(id)} aria-current={active===id?'page':undefined} aria-label={label}><span className="fg-navico" aria-hidden>{ico}</span>{label}</button>);
 return(<nav className="fg-appnav" aria-label="FocusGram app sections">
  {item('home','▦','Home')}{item('explore','◎','Explore')}
  <button className="fg-navplus" onClick={()=>{window.location.href='/register';}} aria-label="Create — join FocusGram">+</button>
  {item('network','⬡','Network')}
  <button onClick={()=>{window.location.href='/login';}} aria-label="Profile — log in"><span className="fg-navico" aria-hidden>◉</span>Profile</button>
 </nav>);
}
function AppWindows(){
 const shots=useShots();
 const wrapRef=useRef(null);const [prog,setProg]=useState(0);const [phase,setPhase]=useState('before');const [pinned,setPinned]=useState(true);
 const N=WINDOWS.length;
 useEffect(()=>{const mq=window.matchMedia('(prefers-reduced-motion: no-preference)');
  const update=()=>{setPinned(mq.matches);if(!wrapRef.current)return;const r=wrapRef.current.getBoundingClientRect();const total=Math.max(1,r.height-window.innerHeight);
   setProg(Math.min(1,Math.max(0,(64-r.top)/total)));
   setPhase(r.top>64?'before':(r.bottom<window.innerHeight?'after':'during'));};
  update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
  return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};},[]);
 const seg=Math.min(N-1,Math.floor(prog*N));const local=Math.min(1,Math.max(0,prog*N-seg));
 const HOLD=0.18;
 const holding=local<HOLD;
 const dispSeg=holding&&seg>0?seg-1:seg;
 const dispLocal=holding?(seg>0?1:0):Math.min(1,(local-HOLD)/(1-HOLD));
 const lockP=holding?0:Math.min(1,(local-HOLD)/0.06);
 const win=WINDOWS[dispSeg];
 const chipsRef=useRef(null);
 useEffect(()=>{const box=chipsRef.current;if(!box)return;const chip=box.children[dispSeg];if(!chip)return;
  box.scrollTo({left:chip.offsetLeft-(box.clientWidth-chip.clientWidth)/2,behavior:'smooth'});},[dispSeg]);
 const goTo=(i)=>{const el=document.getElementById('fg-win-'+WINDOWS[i].id);
  if(!pinned){if(el)el.scrollIntoView({behavior:'smooth'});return;}
  if(!wrapRef.current)return;const r=wrapRef.current.getBoundingClientRect();
  const total=Math.max(0,r.height-window.innerHeight);
  const target=window.scrollY+r.top-64+total*((i+0.30)/N);
  window.scrollTo({top:target,behavior:'smooth'});};
 const go=(id)=>{if(id==='home'){window.scrollTo({top:0,behavior:'smooth'});return;}
  goTo(id==='network'?N-1:0);};
 if(!pinned)return(<section id="fg-windows" className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  {WINDOWS.map((w,i)=>(<div key={w.id} id={'fg-win-'+w.id} className="fg-hero" style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',alignItems:'center',borderTop:i?`1px solid ${LINE}`:'none'}}>
   <div className="fg-sechead" style={{gridColumn:'1 / span 7',padding:'72px 64px'}}>
    <p className="fg-eyebrow">Inside the app — {w.k}</p>
    <h2 className="fg-h2" style={{marginTop:24,maxWidth:760}}>{w.t}</h2>
    <p className="fg-body" style={{marginTop:24,maxWidth:620}}>{w.d}</p>
    <p style={{marginTop:32}}><a href={w.h} className="fg-btn">{w.cta}</a></p>
   </div>
   <div style={{gridColumn:'8 / span 5',padding:'40px 16px',display:'flex',justifyContent:'center'}}>
    <div className="fg-winphone" style={{'--fg-phone-h':'min(760px,calc(100svh - 96px))'}}>
     <img className="fg-winimg" src={shots?.[w.img]} alt={w.alt} loading="lazy" decoding="async" style={{transform:`translateY(-${w.crop}%)`}}/>
     <AppNav active={w.nav} go={go}/>
    </div>
   </div>
  </div>))}
 </section>);
 const panelStyle=phase==='during'
  ?{position:'fixed',top:64,left:0,right:0,height:'calc(100vh - 64px)',zIndex:5,background:`rgba(255,255,255,${1-dispLocal*0.35})`,overflow:'hidden',opacity:holding&&seg===0?0.32:1,filter:holding&&seg===0?'brightness(.78) saturate(.85)':'none',transition:'opacity .35s ease,filter .35s ease'}
  :phase==='before'
  ?{position:'fixed',top:64,left:0,right:0,height:'calc(100vh - 64px)',zIndex:1,overflow:'hidden',background:'#fff',opacity:0.32,filter:'brightness(.78) saturate(.85)',pointerEvents:'none'}
  :{position:'absolute',left:0,right:0,height:'calc(100vh - 64px)',overflow:'hidden',background:'#fff',bottom:0};
 return(<section id="fg-windows" className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div ref={wrapRef} style={{height:`${N*195}vh`,position:'relative'}}>
   {WINDOWS.map(w=>(<span key={w.id} id={'fg-win-'+w.id} aria-hidden/>))}
   <div style={{...panelStyle,'--fg-lock':lockP}}>
    <div className="fg-hero" style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',height:'100%',maxWidth:1440,margin:'0 auto'}}>
     <div className="fg-herotext fg-wintext" style={{gridColumn:'1 / span 6',padding:'32px 48px 32px 64px',display:'flex',flexDirection:'column',justifyContent:'center',minWidth:0}}>
      <p className="fg-eyebrow" style={{margin:0}}>Inside the app — {String(dispSeg+1).padStart(2,'0')} / {String(N).padStart(2,'0')} · {win.k}</p>
      <p className="fg-body" style={{marginTop:8,maxWidth:560,fontSize:16}}>{win.d}</p>
      <div ref={chipsRef} className="fg-wintabs" role="tablist" aria-label="App windows">
       {WINDOWS.map((w,i)=>(<button key={w.id} role="tab" aria-current={i===dispSeg} onClick={()=>goTo(i)}>{w.k}</button>))}
      </div>
      <p style={{marginTop:10}}><a href={win.h} className="fg-btn" style={{height:42,padding:'0 20px',fontSize:14,borderRadius:12}}>{win.cta}</a></p>
      <div className="fg-winprog" style={{marginTop:8,maxWidth:420}} aria-hidden>
       <p style={{fontFamily:MONO,fontSize:10,letterSpacing:'.12em',textTransform:'uppercase',color:PURPLE,margin:'0 0 8px'}}>{dispSeg<N-1?`Keep scrolling — next, ${WINDOWS[dispSeg+1].k} ↓`:'Keep scrolling — more inside ↓'}</p>
       <div style={{height:6,borderRadius:99,background:'#EFE9F8',position:'relative'}}><div style={{position:'absolute',left:0,top:0,bottom:0,width:`${prog*100}%`,background:GRAD,borderRadius:99}}/></div>
      </div>
     </div>
     <div className="fg-feedstage fg-winstage" style={{gridColumn:'7 / span 6',display:'flex',alignItems:'stretch',justifyContent:'center',padding:0,minHeight:0,'--fg-feed-p':dispLocal}}>
      <div className="fg-winphone" style={{'--fg-win-p':dispLocal,transform:`translateY(${seg===0&&holding?(1-local/HOLD)*18:0}vh) scale(${0.985+0.015*(seg===0?lockP:1)})`,transition:'transform .35s ease'}}>
       {WINDOWS.map((w,i)=>{
        const p=i===dispSeg?dispLocal:(i<dispSeg?1:0);
        const q=w.start+(1-w.start)*p;
        return(<img key={w.id} className="fg-winimg" src={shots?.[w.img]} alt={i===dispSeg?w.alt:''} aria-hidden={i!==dispSeg} loading="lazy" decoding="async"
         style={{opacity:i===dispSeg?1:0,transition:'opacity .3s ease',transform:`translateY(calc(-${w.crop}% - ${q} * (${100-w.crop}% - var(--fg-phone-h))))`,filter:`brightness(${i===dispSeg?0.9+dispLocal*0.1:1})`}}/>);})}
       <AppNav active={win.nav} go={go}/>
      </div>
     </div>
    </div>
   </div>
  </div>
 </section>);
}

function Benefits(){
 const shots=useShots();
 return(<section className="fg-frame fg-gridbg" style={{background:'#fff'}}>
  <div className="fg-sechead" style={{padding:'96px 64px 48px'}}><p className="fg-eyebrow">Inside the app</p>
  <h2 className="fg-h2" style={{marginTop:24,maxWidth:900}}>What you see when you open FocusGram</h2>
  <p className="fg-body" style={{marginTop:24,maxWidth:640}}>These are real screens from the app — not designs. You start on the Feed, open Notes for your chapter, and watch Quick Bites to learn one concept at a time.</p></div>
  <div className="fg-cards" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',borderTop:`1px solid ${LINE}`}}>
   {BENEFITS.map((b,i)=>(<article key={b.k} className="fg-card" style={{borderLeft:i?`1px solid ${LINE}`:'none',display:'flex',flexDirection:'column'}}>
    <div style={{height:380,overflow:'hidden',background:PAPER,borderBottom:`1px solid ${LINE}`,margin:20,marginBottom:0,borderRadius:16}}><img src={shots?.[b.img]} alt={b.alt} loading="lazy" decoding="async" style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:'top',display:'block'}}/></div>
    <div className="fg-mpad" style={{padding:32}}><p className="fg-eyebrow" style={GRADT}>{b.k}</p>
    <h3 style={{fontSize:26,lineHeight:1.2,margin:'14px 0 0',letterSpacing:'-.01em'}}>{b.t}</h3>
    <p style={{fontSize:16,lineHeight:1.65,color:'#222',marginTop:12}}>{b.d}</p><p style={{fontFamily:MONO,fontSize:12,letterSpacing:'.12em',color:PURPLE,marginTop:20}}>EXPLORE <span className="fg-arrow">→</span></p></div>
   </article>))}
  </div>
 </section>);
}

function AppSections(){
 const shots=useShots();
 // Polygon menu strategy: benefit-first one-line definition, the job it does, who it is for.
 const items=[
  {img:'FEED_SHOT',alt:'FocusGram Feed — real app screen',k:'FEED',def:'Your daily learning feed, pointed at your goal.',job:'Shows posts, notes and videos from students learning what you are learning — so opening the app starts with direction, not distraction.',who:'For every student, every day — the first screen after you sign up.',h:'/feed',cta:'Open Feed'},
  {img:'DEEP_SHOT',alt:'FocusGram Explore — real app screen',k:'EXPLORE',def:'Find any chapter, subject or topic in seconds.',job:'Search and browse Deep Bites, Quick Bites, notes and articles by subject and chapter — discovery by syllabus, not by noise.',who:'For when you know what you need to learn and want it now.',h:'/explore',cta:'Explore now'},
  {img:'QUICK_SHOT',alt:'FocusGram Quick Bites — real app screen',k:'QUICK BITES',def:'One concept, taught in one short video.',job:'Short vertical videos that each teach a single idea completely — revision and new concepts in the time of a break.',who:'For five-minute breaks, bus rides and last-minute revision.',h:'/shorts',cta:'Watch Quick Bites'},
  {img:'DEEP_SHOT',alt:'FocusGram Deep Bites — real app screen',k:'DEEP BITES',def:'Full chapters, taught at full depth.',job:'Longer video lessons with chapters, for topics that cannot be rushed, skimmed or understood from a summary alone.',who:'For hard chapters, new subjects and exam preparation.',h:'/videos',cta:'Watch Deep Bites'},
  {img:'NOTES_SHOT',alt:'FocusGram Notes — real app screen',k:'NOTES',def:'Class notes and PDFs, filed where you can find them.',job:'Notes uploaded by students, organised by university, college, board, standard and topic — searchable and ready offline for revision.',who:'For revision night, missing a lecture, and sharing your own notes.',h:'/notes',cta:'Browse Notes'},
  {img:'ARTICLES_SHOT',alt:'FocusGram Articles — real app screen',k:'ARTICLES',def:'Step-by-step reading that builds real understanding.',job:'Long-form articles that explain a topic in order — definitions, examples and reasoning — not just the final answer.',who:'For when a video is too fast and you want to read it properly.',h:'/articles',cta:'Read Articles'},
  {img:'MESSAGES_SHOT',alt:'FocusGram Messages — real app screen',k:'MESSAGES / NETWORK',def:'Ask classmates and connect with your people.',job:'Direct messages and a network of students on the same path — doubts, notes and study plans without leaving FocusGram.',who:'For asking a doubt, finding a study partner, staying in touch.',h:'/network',cta:'Meet your network'},
  {img:'FEED_SHOT',alt:'FocusGram study circle — real app screen',k:'STUDY CIRCLE',def:'A circle that shares, improves and returns notes.',job:'Your study circle keeps knowledge moving: one student shares, the next improves it, everyone revises from the better version.',who:'For classes, friend groups and anyone tired of studying solo.',h:'/feed',cta:'Join the circle'},
 ];
 return(<section className="fg-frame fg-gridbg" style={{background:PAPER,borderTop:`1px solid ${LINE}`}}>
  <div className="fg-sechead" style={{padding:'96px 64px 48px'}}><p className="fg-eyebrow">Inside the app</p>
  <h2 className="fg-h2" style={{marginTop:24,maxWidth:960}}>Every section, <span style={GRADT}>defined plainly.</span></h2>
  <p className="fg-body" style={{marginTop:24,maxWidth:680}}>Eight sections, one direction. Each card says what the section is, what job it does for you, and who it is for — no guessing.</p></div>
  <div className="fg-sections" style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',borderTop:`1px solid ${LINE}`,background:'#fff'}}>
   {items.map((b,i)=>(<article key={b.k} className="fg-card fg-mpad fg-section-card" style={{borderLeft:i%2?`1px solid ${LINE}`:'none',borderTop:i>1?`1px solid ${LINE}`:'none',display:'flex',gap:28,padding:'40px 44px',background:'#fff'}}>
    <div className="fg-section-text" style={{flex:1,minWidth:0}}>
    <p className="fg-eyebrow" style={GRADT}>{String(i+1).padStart(2,'0')} — Section</p>
    <h3 style={{fontSize:34,lineHeight:1.1,margin:'14px 0 0',letterSpacing:'-.02em'}}>{b.k}</h3>
    <p style={{fontSize:20,lineHeight:1.45,fontWeight:600,marginTop:14}}>{b.def}</p>
    <p style={{fontSize:16,lineHeight:1.7,color:'#222',marginTop:12}}>{b.job}</p>
    <p style={{fontSize:15,lineHeight:1.65,color:'#555',marginTop:12}}><strong style={{color:'#111'}}>Who it is for:</strong> {b.who}</p>
    <p style={{marginTop:20}}><a href={b.h} style={{fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',color:PURPLE}}>{b.cta} <span className="fg-arrow">→</span></a></p></div>
    <div className="fg-section-img" style={{width:132,flexShrink:0,alignSelf:'flex-start',height:264,overflow:'hidden',background:PAPER,borderRadius:18,border:`1px solid ${LINE}`}}><img src={shots?.[b.img]} alt={b.alt} loading="lazy" decoding="async" style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:'top'}}/></div>
   </article>))}
  </div>
 </section>);
}
function Pillars(){
 const items=[['01','Direction','The feed knows your goal','You came for one chapter. Recommendations, search and your class all pull toward that chapter — not toward whatever keeps you scrolling longest.'],
 ['02','Library','Notes that stay findable','Screenshots and chat forwards disappear. Here notes are filed by subject, chapter and topic, so revision starts in seconds, not in a search through your gallery.'],
 ['03','Circle','People learning the same thing','Your study circle shares, improves and returns notes. Studying stops feeling like leaving the fun — the fun is pointed at the goal.']];
 return(<section className="fg-frame fg-gridbg" style={{background:PAPER,borderTop:`1px solid ${LINE}`}}>
  <div className="fg-sechead" style={{padding:'96px 64px 48px'}}><p className="fg-eyebrow">The pain, named plainly</p>
  <h2 className="fg-h2" style={{marginTop:24,maxWidth:1000}}>You open the phone to learn one thing. Forty minutes later, the scroll decided.</h2>
  <p className="fg-body" style={{marginTop:24,maxWidth:680}}>That is not a willpower problem — it is a direction problem. FocusGram is built on three pillars that give the same phone a different direction.</p></div>
  <div className="fg-pillars" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',borderTop:`1px solid ${LINE}`,background:'#fff'}}>
   {items.map(([n,k,t,d],i)=>(<article key={k} className="fg-mpad" style={{padding:40,borderLeft:i?`1px solid ${LINE}`:'none'}}>
    <p style={{fontFamily:MONO,fontSize:13,letterSpacing:'.14em',margin:0,...GRADT}}>{n} — {k.toUpperCase()}</p>
    <h3 style={{fontSize:28,lineHeight:1.2,letterSpacing:'-.01em',margin:'18px 0 0'}}>{t}</h3>
    <p style={{fontSize:16,lineHeight:1.65,color:'#222',marginTop:14}}>{d}</p></article>))}
  </div>
 </section>);
}
function Audience(){
 const items=[['Exam prep','/explore','Concepts in the order your syllabus asks for them','Quick Bites for the one idea you keep forgetting, Deep Bites and articles when a chapter needs depth — before the test, not after it.'],
 ['Notes','/notes','A library your class keeps improving','Find notes by subject and chapter, save them for offline revision, and share yours so the next student starts ahead.'],
 ['Revision','/notes','The night-before chapter, findable in seconds','Clean summaries sit with the original handwriting, so 11 pm revision is reading — not hunting through screenshots.'],
 ['Creators','/creator','Teach what you just mastered','Upload notes, Quick Bites and articles through Creator Studio — early and basic today, described honestly, improving in the open.']];
 return(<section className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="fg-sechead" style={{padding:'96px 64px 48px'}}><p className="fg-eyebrow">Built for your kind of student</p>
  <h2 className="fg-h2" style={{marginTop:24,maxWidth:900}}>Same direction, whichever seat you sit in.</h2></div>
  <div className="fg-audience" style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',borderTop:`1px solid ${LINE}`}}>
   {items.map(([k,h,t,d],i)=>(<article key={k} className="fg-card fg-mpad" style={{padding:36,borderLeft:i?`1px solid ${LINE}`:'none',background:'#fff'}}>
    <p className="fg-eyebrow" style={GRADT}>{k}</p>
    <h3 style={{fontSize:24,lineHeight:1.25,letterSpacing:'-.01em',margin:'16px 0 0'}}>{t}</h3>
    <p style={{fontSize:15,lineHeight:1.65,color:'#222',marginTop:12}}>{d}</p>
    <p style={{marginTop:22}}><a href={h} style={{fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',color:PURPLE}}>Start here <span className="fg-arrow">→</span></a></p>
   </article>))}
  </div>
 </section>);
}
function KnowledgeFlow(){
 const shots=useShots();
 const wrapRef=useRef(null);const [prog,setProg]=useState(0);const [pinned,setPinned]=useState(false);const [phase,setPhase]=useState('before');
 useEffect(()=>{const mq=window.matchMedia('(min-width:1024px) and (prefers-reduced-motion: no-preference)');
  const update=()=>{setPinned(mq.matches);if(!mq.matches||!wrapRef.current)return;const r=wrapRef.current.getBoundingClientRect();const total=r.height-window.innerHeight;
   setProg(Math.min(1,Math.max(0,(64-r.top)/Math.max(1,total-64)))*5);
   setPhase(r.top>64?'before':(r.bottom<window.innerHeight?'after':'during'));};
  update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
  return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};},[]);
 const step=Math.min(5,Math.round(prog));
 const go=(i)=>{if(!pinned||!wrapRef.current){setProg(i);return}const top=wrapRef.current.offsetTop+(i/5)*(wrapRef.current.offsetHeight-window.innerHeight)+4;window.scrollTo({top,behavior:'smooth'})};
 const s=STEPS[step];
 // NOTE: global CSS sets overflow-x:hidden on html/body, which breaks position:sticky.
 // So the pinned panel uses fixed positioning while the tall wrap is in view.
 const panelStyle=!pinned?{padding:'96px 0'}:phase==='during'
  ?{position:'fixed',top:64,left:0,right:0,height:'calc(100vh - 64px)',display:'flex',alignItems:'center',background:PAPER,zIndex:5}
  :{position:'absolute',left:0,right:0,height:'calc(100vh - 64px)',display:'flex',alignItems:'center',...(phase==='before'?{top:0}:{bottom:0})};
 return(<section className="fg-frame fg-gridbg" style={{background:PAPER,borderTop:`1px solid ${LINE}`}}>
  <div ref={wrapRef} style={pinned?{height:'390vh',position:'relative'}:{position:'relative'}}>
   <div style={panelStyle}>
    <div className="fg-mpad" style={{width:'100%',maxWidth:1440,margin:'0 auto',padding:'0 64px'}}>
     <p className="fg-eyebrow">How knowledge moves here</p>
     <div className="fg-flow" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:64,alignItems:'center',marginTop:32}}>
      <div key={s.k} className="fg-step-anim">
       <p style={{fontFamily:MONO,fontSize:14,letterSpacing:'.14em',color:PURPLE,margin:0}}>0{step+1} / 06 — {s.k.toUpperCase()}</p>
       <h2 className="fg-h2" style={{marginTop:20}}>{s.t}</h2>
       <p className="fg-body" style={{marginTop:24,maxWidth:520}}>{s.d}</p>
       <div style={{marginTop:40,height:6,borderRadius:99,background:'#EFE9F8',position:'relative'}}><div style={{position:'absolute',left:0,top:0,bottom:0,width:`${(prog/5)*100}%`,background:GRAD,borderRadius:99}}/></div>
       <div style={{display:'flex',gap:10,marginTop:24,flexWrap:'wrap'}}>
        <button onClick={()=>go(Math.max(0,step-1))} disabled={step===0} style={{height:52,padding:'0 24px',background:'#fff',border:`1px solid ${LINE}`,borderRadius:14,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',cursor:'pointer',opacity:step===0?.4:1}}>← PREV</button>
        <button onClick={()=>go(Math.min(5,step+1))} disabled={step===5} style={{height:52,padding:'0 24px',background:'#fff',border:`1px solid ${LINE}`,borderRadius:14,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',cursor:'pointer',opacity:step===5?.4:1}}>NEXT →</button>
        <div style={{display:'flex',alignItems:'center',gap:8,marginLeft:24}}>{STEPS.map((x,i)=>(<button key={x.k} onClick={()=>go(i)} aria-label={`Step ${i+1}: ${x.k}`} style={{width:i===step?26:10,height:10,borderRadius:5,border:`1px solid ${INK}`,background:i===step?GRAD:'#fff',cursor:'pointer',padding:0,transition:'all .3s ease'}}/>))}</div>
       </div>
       {!pinned&&<ol style={{marginTop:32,padding:0,listStyle:'none'}}>{STEPS.map((x,i)=>(<li key={x.k}><button onClick={()=>setProg(i)} style={{width:'100%',textAlign:'left',padding:'14px 16px',background:i===step?'#fff':'transparent',borderRadius:12,border:`1px solid ${LINE}`,borderTop:i?'none':`1px solid ${LINE}`,fontSize:15,cursor:'pointer'}}>0{i+1} {x.k} — {x.t}</button></li>))}</ol>}
      </div>
      <div style={{position:'relative',height:'min(62vh,600px)',minHeight:440,border:`1px solid ${LINE}`,borderRadius:20,background:'#fff',overflow:'hidden',boxShadow:'0 20px 50px rgba(139,61,255,.12)'}}>
       <div key={s.k} className="fg-step-anim" style={{position:'absolute',inset:0,opacity:1}}>
        <img src={shots?.[s.img]} alt={`FocusGram app screen — ${s.k}`} style={{position:'absolute',right:0,top:0,height:'100%',width:'58%',objectFit:'cover',objectPosition:'top',display:'block'}}/>
        <div style={{position:'absolute',left:32,top:32,background:'#fff',border:`1px solid ${LINE}`,borderRadius:16,padding:'20px 24px',boxShadow:'0 12px 32px rgba(31,36,48,.10)',maxWidth:300}}>
         <p className="fg-eyebrow" style={{color:PURPLE,margin:0}}>0{step+1} — {s.k}</p>
         <p style={{fontSize:22,fontWeight:600,lineHeight:1.25,margin:'10px 0 0'}}>{s.t}</p>
        </div>
       </div>
       <div style={{position:'absolute',left:0,right:0,top:'62%',height:3,borderRadius:99,background:GRAD}}/>
       <div style={{position:'absolute',top:'62%',left:`calc(${8+(prog/5)*84}% - 8px)`,width:16,height:16,marginTop:-7,borderRadius:'50%',background:GRAD,border:'3px solid #fff',animation:'fg-pulse-dot 1.6s ease-in-out infinite'}}/>
       <div style={{position:'absolute',left:32,bottom:24,display:'flex',gap:6}}>{STEPS.map((x,i)=>(<span key={x.k} style={{width:34,height:5,borderRadius:99,background:i<=step?GRAD:'#EFE9F8',transition:'background .3s ease'}}/>))}</div>
      </div>
     </div>
    </div>
   </div>
  </div>
 </section>);
}
function Counter({to}){
 const ref=useRef(null);const [n,setN]=useState(0);
 useEffect(()=>{const el=ref.current;if(!el)return;let raf;
  const io=new IntersectionObserver(([e])=>{if(!e.isIntersecting)return;io.disconnect();
   const t0=performance.now();const tick=(now)=>{const k=Math.min(1,(now-t0)/900);setN(Math.round(to*(1-Math.pow(1-k,3))));if(k<1)raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);},{threshold:.4});
  io.observe(el);return()=>{io.disconnect();cancelAnimationFrame(raf)};},[to]);
 return(<span ref={ref}>{n}</span>);
}
function Stats(){
 const items=[[5,'ways to learn in one app — feed, Quick Bites, Deep Bites, notes, articles'],[3,'honest paths to one note — search, your goal, your class'],[6,'steps knowledge moves — share to give back'],[1,'goal everything points at — yours']];
 return(<section className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="fg-stats" style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)'}}>
   {items.map(([n,d],i)=>(<div key={n+d} className="fg-mpad" style={{padding:'56px 32px',borderLeft:i?`1px solid ${LINE}`:'none'}}>
    <p style={{fontSize:72,fontWeight:600,letterSpacing:'-.03em',margin:0,...GRADT}}><Counter to={n}/></p>
    <p style={{fontSize:16,lineHeight:1.6,color:'#222',marginTop:16}}>{d}</p></div>))}
  </div>
 </section>);
}
function Compare(){
 const rows=[['You open the app for one chapter','You open it for one chapter — and the chapter is what you see'],['Notes sit in chats, screenshots and drawers','Notes live in one library, filed by subject and chapter'],['The scroll decides the next hour','Your goal decides what comes next'],['Studying feels like leaving the fun','Your study circle is the fun']];
 return(<section className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="fg-sechead" style={{padding:'96px 64px 48px'}}><p className="fg-eyebrow">Without vs with</p>
  <h2 className="fg-h2" style={{marginTop:24,maxWidth:1000}}>Same phone. Same evening. Different direction.</h2></div>
  <div className="fg-compare" style={{display:'grid',gridTemplateColumns:'1fr 1fr',borderTop:`1px solid ${LINE}`}}>
   <div className="fg-mpad" style={{padding:48,background:PAPER}}><p className="fg-eyebrow">Without FocusGram</p>
    <ul style={{listStyle:'none',padding:0,margin:'32px 0 0'}}>{rows.map(([a])=>(<li key={a} style={{padding:'18px 0',borderTop:`1px solid ${LINE}`,fontSize:18,color:'#555'}}>—&nbsp;&nbsp;{a}</li>))}</ul></div>
   <div className="fg-mpad" style={{padding:48,borderLeft:`1px solid ${LINE}`,background:'linear-gradient(160deg,#F2FBFF,#FFF5FA)'}}><p className="fg-eyebrow" style={GRADT}>With FocusGram</p>
    <ul style={{listStyle:'none',padding:0,margin:'32px 0 0'}}>{rows.map(([,b])=>(<li key={b} style={{padding:'18px 0',borderTop:`1px solid ${LINE}`,fontSize:18,fontWeight:500}}><span style={GRADT}>✓</span>&nbsp;&nbsp;{b}</li>))}</ul></div>
  </div>
  <p className="fg-mpad" style={{padding:'24px 64px',margin:0,borderTop:`1px solid ${LINE}`,fontSize:14,color:'#444'}}>Creator Studio is available in an early, basic form for uploading and managing content — improving in the open, described honestly.</p>
 </section>);
}
function Faq(){
 const [open,setOpen]=useState(0);
 return(<section className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="fg-mpad" style={{padding:'96px 64px'}}><p className="fg-eyebrow">FAQ</p>
  <h2 className="fg-h2" style={{marginTop:24}}>Questions, answered plainly</h2>
  <div style={{marginTop:56,borderTop:`1px solid ${LINE}`}}>
   {FAQS.map(([q,a],i)=>(<div key={q} style={{borderBottom:`1px solid ${LINE}`}}>
    <button onClick={()=>setOpen(open===i?-1:i)} aria-expanded={open===i} style={{width:'100%',display:'flex',justifyContent:'space-between',gap:24,padding:'28px 0',background:'none',border:'none',textAlign:'left',fontSize:22,fontWeight:600,cursor:'pointer',color:INK}}>{q}<span aria-hidden>{open===i?'−':'+'}</span></button>
    {open===i&&<p style={{fontSize:17,lineHeight:1.7,color:'#222',maxWidth:820,margin:'0 0 32px'}}>{a}</p>}
   </div>))}
  </div></div>
 </section>);
}
function FinalCta(){
 const goals=[['Exam prep','Your next scroll can revise the chapter your exam asks for.'],['Notes','Your next scroll can open the library your class built.'],['Revision','Your next scroll can finish tonight\'s revision, not start a new distraction.'],['Creating','Your next scroll can teach the concept you just mastered.']];
 const [goal,setGoal]=useState(0);
 return(<section style={{background:'linear-gradient(120deg,#123A8F,#3B5BFF 30%,#8B3DFF 65%,#FF3DA6)',color:'#fff'}}>
  <div className="fg-frame fg-mpad" style={{borderLeft:'1px solid rgba(255,255,255,.25)',borderRight:'1px solid rgba(255,255,255,.25)',padding:'120px 64px'}}>
   <p className="fg-eyebrow" style={{color:'#E9D5FF'}}>Start today — pick your goal</p>
   <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:32}} role="group" aria-label="Choose your goal">
    {goals.map(([g],i)=>(<button key={g} className="fg-chip" aria-pressed={goal===i} onClick={()=>setGoal(i)}>{g}</button>))}
   </div>
   <h2 className="fg-h2" style={{marginTop:36,maxWidth:900}}>{goals[goal][1]}</h2>
   <p style={{fontSize:19,lineHeight:1.65,maxWidth:620,marginTop:28}}>Join students building one library of notes, concepts and momentum — together.</p>
   <a href="/register" style={{marginTop:44,display:'inline-flex',alignItems:'center',height:60,padding:'0 36px',background:'#fff',color:'#6D28D9',borderRadius:16,fontWeight:700,fontFamily:MONO,fontSize:13,letterSpacing:'.12em',textTransform:'uppercase',whiteSpace:'nowrap'}}>Start learning free</a>
  </div>
 </section>);
}
function Footer(){
 const cols=[
  ['Product',[['Feed','/feed'],['Explore','/explore'],['Quick Bites','/shorts'],['Deep Bites','/videos'],['Notes','/notes'],['Articles','/articles']]],
  ['Learn',[['Notes library','/notes'],['Explore topics','/explore'],['Search','/search'],['Study Circle','/network'],['FAQ','/faq']]],
  ['Create / Studio',[['Creator Studio','/creator'],['Share your notes','/register'],['Download the app','/download'],['Start learning free','/register']]],
  ['Learn & Support',[['Help Centre','/help'],['FAQ','/faq'],['Contact support','/support'],['Download help','/download']]],
  ['Company',[['About FocusGram','/about'],['Instagram — @_focusgram','https://www.instagram.com/_focusgram'],['Creator Studio','/creator'],['Download','/download']]],
  ['Legal',[['Legal hub','/legal'],['Terms','/terms'],['Privacy','/privacy'],['Cookie policy','/cookie-policy'],['Copyright','/copyright-policy'],['Grievance Officer','/legal/grievance-officer']]],
 ];
 const [open,setOpen]=useState(0);
 return(<footer style={{background:'#fff'}}>
  <div className="fg-frame fg-gridbg" style={{backgroundColor:'#fff'}}>
   <div className="fg-footer-top" style={{display:'grid',gridTemplateColumns:'1.2fr 1fr',borderBottom:`1px solid ${LINE}`}}>
    <div className="fg-mpad" style={{padding:'64px 48px'}}><Wordmark/>
     <p style={{fontSize:16,lineHeight:1.65,color:'#333',maxWidth:380,marginTop:20}}>Not Just Social. Social with Focus. Built for students who came to grow — notes, concepts and a study circle pointing the same way.</p>
     <p style={{marginTop:24,display:'flex',gap:12,flexWrap:'wrap'}}>
      <a href="https://www.instagram.com/_focusgram" style={{display:'inline-flex',alignItems:'center',height:44,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:99,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',background:'#fff'}}>Instagram — @_focusgram</a>
      <a href="/download" style={{display:'inline-flex',alignItems:'center',height:44,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:99,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',background:'#fff'}}>Get the app</a>
     </p></div>
    <div className="fg-mpad" style={{padding:'64px 48px',borderLeft:`1px solid ${LINE}`}}>
     <p className="fg-eyebrow">Start today</p>
     <p style={{fontSize:24,fontWeight:600,letterSpacing:'-.02em',margin:'16px 0 0'}}>Your next scroll can point somewhere.</p>
     <form action="/register" method="get" style={{display:'flex',gap:10,marginTop:24,flexWrap:'wrap'}}>
      <input type="email" name="email" placeholder="Your email" aria-label="Your email" style={{flex:'1 1 220px',height:54,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:16,fontSize:16,background:'#fff',color:INK}}/>
      <button type="submit" className="fg-btn" style={{height:54,cursor:'pointer'}}>Start learning free</button>
     </form>
     <p style={{fontSize:13,color:'#666',marginTop:14}}>Free to start. Your content stays yours.</p>
    </div>
   </div>
   <div className="fg-footer-cols" style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',borderBottom:`1px solid ${LINE}`}}>
    {cols.map(([title,links],i)=>(<nav key={title} aria-label={title} style={{padding:'48px 28px 56px',borderLeft:i?`1px solid ${LINE}`:'none'}}>
     <p className="fg-eyebrow">{title}</p>
     <ul style={{listStyle:'none',padding:0,margin:'20px 0 0'}}>{links.map(([l,h])=>(<li key={l+h}><a className="fg-footlink" href={h}>{l}</a></li>))}</ul></nav>))}
   </div>
   <div className="fg-footer-mobile">
    {cols.map(([title,links],i)=>(<div key={title} className="fg-acc">
     <button aria-expanded={open===i} onClick={()=>setOpen(open===i?-1:i)}>{title}<span aria-hidden>{open===i?'−':'+'}</span></button>
     {open===i&&<ul>{links.map(([l,h])=>(<li key={l+h}><a className="fg-footlink" href={h} style={{fontSize:16,padding:'10px 0'}}>{l}</a></li>))}</ul>}
    </div>))}
   </div>
   <div className="fg-footer-legal" style={{display:'flex',flexWrap:'wrap',gap:16,justifyContent:'space-between',padding:'24px 48px',fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',color:'#555'}}>
    <span>© {new Date().getFullYear()} FocusGram</span><span>FOCUS · BUILD · CONNECT</span>
    <span><a href="/legal">Legal</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/terms">Terms</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/privacy">Privacy</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/cookie-policy">Cookies</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/help">Help</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/support">Support</a></span>
   </div>
  </div>
 </footer>);
}
export default function LandingRedesign(){
 return(<div className="fg" style={{minHeight:'100vh',background:'#fff',color:INK,fontFamily:'Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif',WebkitFontSmoothing:'antialiased'}}>
  <style>{CSS}</style><Nav/>
  <main><Hero/><AppWindows/><Benefits/><AppSections/><Pillars/><KnowledgeFlow/><Compare/><Audience/><Stats/><Faq/><FinalCta/></main>
  <Footer/>
 </div>);
}
