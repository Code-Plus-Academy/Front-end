'use client';
import { useMemo, useState } from 'react';
import { PHONEPE_APPSTORE_URL } from '../../config/appDistribution';
import Lottie404Player from '../ui/Lottie404Player';

// Static pages group B (download / FAQ / courses / 404), Polygon-style to
// match HelpLegal + landing: grey grid, soft rounded cards, gradient,
// mono eyebrows, same header and home footer. All copy, links and the
// PhonePe install destination are preserved from the existing pages
// (focusgram_download_page.tsx, views/Static.jsx FAQ, views/Social.jsx
// Courses empty state, app/not-found.jsx) — no invented claims/metrics.
// NOTE: /courses had NO index page (only app/courses/[slug]); CoursesPage
// is a new honest index built from the existing empty-state copy plus
// links to real surfaces. It invents no course catalogue.
const INK='#1F2430', LINE='#E8E2F2', PAPER='#FFFBF4', MONO='ui-monospace,SFMono-Regular,Menlo,monospace';
const GRAD='linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)';
const CSS=`
.sb *{box-sizing:border-box}.sb a{text-decoration:none;color:inherit}
.sb-frame{max-width:1440px;margin:0 auto;border-left:1px solid ${LINE};border-right:1px solid ${LINE}}
.sb-gridbg{background-image:linear-gradient(to right,rgba(31,36,48,.075) 1px,transparent 1px),linear-gradient(to bottom,rgba(31,36,48,.04) 1px,transparent 1px);background-size:calc(100%/12) 100%,100% 96px}
.sb-eyebrow{font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7A6AA0}
.sb-h1{font-size:64px;line-height:1.04;letter-spacing:-.03em;font-weight:600;margin:0}
.sb-h2{font-size:40px;line-height:1.1;letter-spacing:-.025em;font-weight:600;margin:0}
.sb-grad{background:${GRAD};-webkit-background-clip:text;background-clip:text;color:transparent}
.sb-card{display:block;background:#fff;border:1px solid ${LINE};border-radius:18px;padding:28px;transition:all .2s ease}
a.sb-card:hover{border-color:#C9B8F2;transform:translateY(-3px);box-shadow:0 16px 40px rgba(139,61,255,.12)}
.sb-btn{display:inline-flex;align-items:center;gap:8px;height:54px;padding:0 28px;border-radius:16px;background:${GRAD};color:#fff!important;font-weight:700;border:0;cursor:pointer}
.sb-btn2{display:inline-flex;align-items:center;gap:8px;height:54px;padding:0 28px;border-radius:16px;background:#fff;border:1px solid ${LINE};font-weight:700;color:#6D28D9!important}
.sb-chip{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border:1px solid ${LINE};border-radius:99px;background:#fff;font-size:13px;font-weight:600}
.sb-rail a{display:flex;justify-content:space-between;align-items:center;padding:16px 4px;border-bottom:1px solid ${LINE};font-size:16px}
.sb-rail a:hover{color:#6D28D9}
.sb-footlink{display:block;padding:7px 0;font-size:15px;color:#333;transition:all .15s}.sb-footlink:hover{color:#6D28D9;transform:translateX(4px)}
.sb-acc{border-bottom:1px solid ${LINE}}.sb-acc>button{width:100%;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:20px 24px;background:none;border:0;font:inherit;font-weight:700;cursor:pointer;text-align:left;color:${INK}}
.sb-footer-mobile{display:none}
@media(max-width:1023px){.sb-footer-cols{grid-template-columns:repeat(3,1fr)!important}.sb-footer-top{grid-template-columns:1fr!important}.sb-3col{grid-template-columns:repeat(2,1fr)!important}}
@media(max-width:640px){.sb-footer-cols{display:none!important}.sb-footer-mobile{display:block}}
@media(max-width:900px){.sb-h1{font-size:40px}.sb-h2{font-size:30px}.sb-cols,.sb-3col,.sb-2col{grid-template-columns:1fr!important}.sb-pad{padding-left:20px!important;padding-right:20px!important}.sb-nav{display:none!important}}
`;
function Shell({eyebrow,title,sub,children}){
 return(<div className="sb" style={{background:PAPER,color:INK,fontFamily:'Inter,system-ui,sans-serif'}}>
  <style>{CSS}</style>
  <div className="sb-frame">
   <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',height:64,padding:'0 24px',borderBottom:`1px solid ${LINE}`,background:'#fff'}}>
    <a href="/" style={{display:'flex',alignItems:'center',gap:10}}><img src="/focusgram_logo.webp" alt="" width={34} height={34} style={{borderRadius:10}}/><span style={{fontSize:20,fontWeight:700}}>FocusGram</span></a>
    <nav className="sb-nav" style={{display:'flex',gap:24,fontFamily:MONO,fontSize:12,letterSpacing:'.14em',textTransform:'uppercase'}}>
     <a href="/download">Download</a><a href="/faq">FAQ</a><a href="/courses">Courses</a><a href="/help">Help</a><a href="/support">Support</a><a href="/legal">Legal</a>
    </nav>
   </header>
   <section className="sb-gridbg sb-pad" style={{padding:'80px 64px 56px',borderBottom:`1px solid ${LINE}`}}>
    <p className="sb-eyebrow">{eyebrow}</p>
    <h1 className="sb-h1" style={{marginTop:16}}>{title}</h1>
    {sub&&<p style={{fontSize:18,lineHeight:1.6,maxWidth:680,marginTop:20}}>{sub}</p>}
   </section>
   {children}
   <SiteFooter/>
  </div>
 </div>);
}
// Footer identical to HelpLegal home footer (FOOT_COLS, start-today form,
// mobile accordion, legal strip) — keep in sync with HelpLegal.jsx.
const FOOT_COLS=[
 ['Product',[['Feed','/feed'],['Explore','/explore'],['Quick Bites','/shorts'],['Deep Bites','/videos'],['Notes','/notes'],['Articles','/articles']]],
 ['Learn',[['Notes library','/notes'],['Explore topics','/explore'],['Search','/search'],['Study Circle','/network'],['FAQ','/faq']]],
 ['Create / Studio',[['Creator Studio','/creator'],['Share your notes','/register'],['Download the app','/download'],['Start learning free','/register']]],
 ['Learn & Support',[['Help Centre','/help'],['FAQ','/faq'],['Contact support','/support'],['Download help','/download']]],
 ['Company',[['About FocusGram','/about'],['Instagram — @_focusgram','https://www.instagram.com/_focusgram'],['Creator Studio','/creator'],['Download','/download']]],
 ['Legal',[['Legal hub','/legal'],['Terms','/terms'],['Privacy','/privacy'],['Cookie policy','/cookie-policy'],['Copyright','/copyright-policy'],['Grievance Officer','/legal/grievance-officer']]],
];
function SiteFooter(){
 const [open,setOpen]=useState(0);
 return(<footer style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="sb-gridbg" style={{backgroundColor:'#fff'}}>
   <div className="sb-footer-top" style={{display:'grid',gridTemplateColumns:'1.2fr 1fr',borderBottom:`1px solid ${LINE}`}}>
    <div className="sb-pad" style={{padding:'64px 48px'}}>
     <a href="/" style={{display:'flex',alignItems:'center',gap:10}}><img src="/focusgram_logo.webp" alt="" width={38} height={38} style={{borderRadius:11}}/><span style={{fontSize:22,fontWeight:700}}>FocusGram</span></a>
     <p style={{fontSize:16,lineHeight:1.65,color:'#333',maxWidth:380,marginTop:20}}>Not Just Social. Social with Focus. Built for students who came to grow — notes, concepts and a study circle pointing the same way.</p>
     <p style={{marginTop:24,display:'flex',gap:12,flexWrap:'wrap'}}>
      <a href="https://www.instagram.com/_focusgram" style={{display:'inline-flex',alignItems:'center',height:44,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:99,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',background:'#fff'}}>Instagram — @_focusgram</a>
      <a href="/download" style={{display:'inline-flex',alignItems:'center',height:44,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:99,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',background:'#fff'}}>Get the app</a>
     </p></div>
    <div className="sb-pad" style={{padding:'64px 48px',borderLeft:`1px solid ${LINE}`}}>
     <p className="sb-eyebrow">Start today</p>
     <p style={{fontSize:24,fontWeight:600,letterSpacing:'-.02em',margin:'16px 0 0'}}>Your next scroll can point somewhere.</p>
     <form action="/register" method="get" style={{display:'flex',gap:10,marginTop:24,flexWrap:'wrap'}}>
      <input type="email" name="email" placeholder="Your email" aria-label="Your email" style={{flex:'1 1 220px',height:54,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:16,fontSize:16,background:'#fff',color:INK}}/>
      <button type="submit" style={{height:54,cursor:'pointer',padding:'0 28px',border:0,borderRadius:16,background:GRAD,color:'#fff',fontWeight:700}}>Start learning free</button>
     </form>
     <p style={{fontSize:13,color:'#666',marginTop:14}}>Free to start. Your content stays yours.</p>
    </div>
   </div>
   <div className="sb-footer-cols" style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',borderBottom:`1px solid ${LINE}`}}>
    {FOOT_COLS.map(([title,links],i)=>(<nav key={title} aria-label={title} style={{padding:'48px 28px 56px',borderLeft:i?`1px solid ${LINE}`:'none'}}>
     <p className="sb-eyebrow">{title}</p>
     <ul style={{listStyle:'none',padding:0,margin:'20px 0 0'}}>{links.map(([l,h])=>(<li key={l+h}><a className="sb-footlink" href={h}>{l}</a></li>))}</ul></nav>))}
   </div>
   <div className="sb-footer-mobile">
    {FOOT_COLS.map(([title,links],i)=>(<div key={title} className="sb-acc">
     <button aria-expanded={open===i} onClick={()=>setOpen(open===i?-1:i)}>{title}<span aria-hidden>{open===i?'−':'+'}</span></button>
     {open===i&&<ul style={{listStyle:'none',padding:'0 24px 20px',margin:0}}>{links.map(([l,h])=>(<li key={l+h}><a className="sb-footlink" href={h} style={{fontSize:16,padding:'10px 0'}}>{l}</a></li>))}</ul>}
    </div>))}
   </div>
   <div className="sb-pad" style={{display:'flex',flexWrap:'wrap',gap:16,justifyContent:'space-between',padding:'24px 48px',fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',color:'#555'}}>
    <span>© {new Date().getFullYear()} FocusGram</span><span>FOCUS · BUILD · CONNECT</span>
    <span><a href="/legal">Legal</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/terms">Terms</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/privacy">Privacy</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/cookie-policy">Cookies</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/help">Help</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="/support">Support</a></span>
   </div>
  </div>
 </footer>);
}
function Accordion({items,defaultOpen=0}){
 const [open,setOpen]=useState(defaultOpen);
 return(<div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:18,overflow:'hidden'}}>
  {items.map(([q,a],i)=>(<div key={q} className="sb-acc" style={i===items.length-1?{borderBottom:0}:{}}>
   <button aria-expanded={open===i} onClick={()=>setOpen(open===i?-1:i)}><span>{q}</span><span aria-hidden style={{color:'#6D28D9',fontSize:20,flexShrink:0}}>{open===i?'−':'+'}</span></button>
   {open===i&&<p style={{fontSize:15,lineHeight:1.75,color:'#444',padding:'0 24px 22px',margin:0,maxWidth:820}}>{a}</p>}
  </div>))}
 </div>);
}
function CtaBand({title,sub,href,label}){
 return(<div style={{marginTop:56,borderRadius:20,padding:'40px',background:GRAD,color:'#fff',display:'flex',flexWrap:'wrap',gap:24,justifyContent:'space-between',alignItems:'center'}}>
  <div><h2 style={{fontSize:30,margin:0,letterSpacing:'-.02em'}}>{title}</h2>
  <p style={{margin:'10px 0 0',fontSize:16,lineHeight:1.6,maxWidth:560}}>{sub}</p></div>
  <a href={href} {...(href.startsWith('http')?{target:'_blank',rel:'noopener noreferrer'}:{})} style={{background:'#fff',color:'#6D28D9',fontWeight:800,padding:'16px 30px',borderRadius:16}}>{label}</a>
 </div>);
}

/* ---------------- Download (content: focusgram_download_page.tsx) ---------------- */
const DL_FEATURES=[
 ['Community','Stay in the conversation','Learn with your study circle.','Share what you are learning, ask questions and stay in conversation with people working towards similar goals.',['Posts and discussions','Messages with your circle','People with shared goals']],
 ['Notes','Make learning easier to find','Study material that stays connected to your journey.','Explore academic notes, previous-year papers, lab manuals, reference material and other resources organised for learning.',['Academic notes and study resources','Previous-year papers and solutions','College and subject-oriented discovery']],
 ['Explore','Find something worth learning','Find the next thing worth learning.','Browse articles, Quick Bites and Deep Bites from creators and students.',['Articles that explain','Quick Bites and Deep Bites','Topics for your goal']],
 ['Creator Studio','Turn knowledge into something useful','Create, publish and share what you know.','Creator Studio is early and basic: upload articles, videos and notes, and manage what you publish.',['Publish articles','Upload videos','Share notes']],
];
const DL_AUDIENCE=[
 ['Students','Share your progress, discuss implementation ideas and discover how other people approach problems.'],
 ['Students and learners','Explore notes, previous-year papers and learning resources with your study community.'],
 ['Creators','Publish articles, videos and useful resources to share what you have learned.'],
];
const DL_STEPS=[
 ['01','Open the PhonePe Appstore listing','Tap the install button to open the FocusGram listing in PhonePe Appstore.'],
 ['02','Install FocusGram','Continue with the install or update option shown on your Android device.'],
 ['03','Sign in and get started','Open FocusGram and sign in to join the community and explore its features.'],
];
const DL_FAQS=[
 ['Where can I install FocusGram today?','The current Android install destination is the PhonePe Appstore listing linked on this page. Open it on your Android device to install or update the app.'],
 ['Can I download the APK directly from this website?','Not today. Please install FocusGram from the PhonePe Appstore listing linked on this page.'],
 ['Do I need an account on this website before installing?','No. You can open the PhonePe Appstore listing without signing in to this website. You can sign in to FocusGram after installing the Android app.'],
 ['How do I get app updates?','For the current store channel, open the FocusGram listing in PhonePe Appstore and use the update option when one is available.'],
];
const DL_CONNECTED=['Community','Notes','Posts','Quick Bites','Explore','Studio','Articles','Messages','Deep Bites'];
export function DownloadPageB(){
 return(<Shell eyebrow="FocusGram for Android — Available on PhonePe Appstore"
  title={<>Find your people. <span className="sb-grad">Keep learning.</span></>}
  sub="Join a study community where you can learn from notes, videos and articles — and share what you know.">
  <section className="sb-pad" style={{padding:'48px 64px 72px'}}>
   <p style={{display:'flex',gap:12,flexWrap:'wrap',margin:0}}>
    <a className="sb-btn" href={PHONEPE_APPSTORE_URL} target="_blank" rel="noopener noreferrer">Get FocusGram on PhonePe ↗</a>
    <a className="sb-btn2" href="#inside-focusgram">Explore the app ↓</a>
   </p>
   <p style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:24}}>
    {['Store listing install','Android','No website sign-in needed'].map(c=>(<span key={c} className="sb-chip">✓ {c}</span>))}
   </p>
   <div className="sb-card" style={{marginTop:40}} role="img" aria-label="One connected space: Community, Notes, Posts, Quick Bites, Explore, Creator Studio, Articles, Messages, and Deep Bites.">
    <p className="sb-eyebrow">Android app — one connected space</p>
    <p style={{display:'flex',gap:10,flexWrap:'wrap',margin:'18px 0 0'}}>
     {DL_CONNECTED.map(c=>(<span key={c} className="sb-chip">{c}</span>))}
    </p>
   </div>

   <div id="inside-focusgram" style={{marginTop:72}}>
    <p className="sb-eyebrow">Inside FocusGram</p>
    <h2 className="sb-h2" style={{marginTop:14}}>More room for what you do.</h2>
    <p style={{fontSize:17,lineHeight:1.65,maxWidth:680,marginTop:16}}>Move between the conversations, resources and creative tools that support your work and learning.</p>
    <div className="sb-2col" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,marginTop:36}}>
     {DL_FEATURES.map(([label,eyebrow,title,desc,points])=>(<article key={label} className="sb-card">
      <p className="sb-eyebrow">{label} · {eyebrow}</p>
      <h3 style={{fontSize:24,letterSpacing:'-.02em',margin:'12px 0 8px'}}>{title}</h3>
      <p style={{fontSize:15,lineHeight:1.65,color:'#444',margin:0}}>{desc}</p>
      <ul style={{listStyle:'none',padding:0,margin:'18px 0 0',display:'grid',gap:8}}>
       {points.map(p=>(<li key={p} style={{fontSize:15}}><span style={{color:'#6D28D9',fontWeight:800}}>✓</span>&nbsp; {p}</li>))}
      </ul></article>))}
    </div>
   </div>

   <div style={{marginTop:72}}>
    <p className="sb-eyebrow">Who it is for</p>
    <h2 className="sb-h2" style={{marginTop:14}}>Whether you study, teach or create.</h2>
    <p style={{fontSize:17,lineHeight:1.65,maxWidth:680,marginTop:16}}>FocusGram brings people with different goals into the same learning and creator community.</p>
    <div className="sb-3col" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:20,marginTop:36}}>
     {DL_AUDIENCE.map(([t,d])=>(<article key={t} className="sb-card">
      <h3 style={{fontSize:21,letterSpacing:'-.01em',margin:'0 0 8px'}}>{t}</h3>
      <p style={{fontSize:15,lineHeight:1.65,color:'#444',margin:0}}>{d}</p></article>))}
    </div>
   </div>

   <div className="sb-cols" style={{display:'grid',gridTemplateColumns:'1fr 1.2fr',gap:56,marginTop:72,alignItems:'start'}}>
    <div>
     <p className="sb-eyebrow">Get started</p>
     <h2 className="sb-h2" style={{marginTop:14}}>Ready when you are.</h2>
     <p style={{fontSize:16,lineHeight:1.7,maxWidth:460,marginTop:16}}>Install the current Android version from the PhonePe Appstore listing. You do not need to create an account on this website first.</p>
     <p style={{marginTop:24}}><a className="sb-btn" href={PHONEPE_APPSTORE_URL} target="_blank" rel="noopener noreferrer">Install from PhonePe Appstore ↗</a></p>
    </div>
    <div style={{display:'grid',gap:16}}>
     {DL_STEPS.map(([n,t,d])=>(<article key={n} className="sb-card" style={{padding:'24px 28px'}}>
      <p className="sb-eyebrow">{n}</p>
      <h3 style={{fontSize:19,margin:'10px 0 6px'}}>{t}</h3>
      <p style={{fontSize:15,lineHeight:1.65,color:'#444',margin:0}}>{d}</p></article>))}
    </div>
   </div>

   <div style={{marginTop:72,maxWidth:900}}>
    <p className="sb-eyebrow">Questions</p>
    <h2 className="sb-h2" style={{marginTop:14}}>A few things you might want to know.</h2>
    <p style={{fontSize:16,lineHeight:1.65,margin:'14px 0 28px'}}>Quick answers before you install.</p>
    <Accordion items={DL_FAQS}/>
   </div>

   <CtaBand title="Bring your learning together." sub="Install FocusGram on Android and find your study circle." href={PHONEPE_APPSTORE_URL} label="Get FocusGram ↗"/>
  </section>
 </Shell>);
}

/* ---------------- FAQ (content: views/Static.jsx FAQ, verbatim) ---------------- */
const FAQ_DATA=[
 ['General & Accounts',[
  ['Who can create an account?',"You must be at least 18 to create an account yourself. If you're between 13 and 18, you can use the Platform, but a parent or legal guardian needs to verify their identity and give consent first — a checkbox alone isn't enough under Indian law. We don't permit accounts for anyone under 13."],
  ['Does FocusGram track or advertise to users under 18?','No. Accounts belonging to Users under 18 have analytics tracking, profiling, and targeted advertising switched off by default, and this cannot be enabled.'],
  ['How can I access, correct, or delete my personal data?','Go to Account Settings → My Data to request an export, correct your details, or request deletion — or contact our Grievance Officer directly. We may retain certain data as required by Indian law (e.g., financial records) even after a deletion request.'],
  ['Does FocusGram use cookies?','Yes — see our Cookie Policy for the categories we use and how to manage your preferences. Analytics and advertising cookies are always off for accounts under 18.'],
 ]],
 ['Content & Copyright',[
  ['Can I upload any PDF, book, or note I find online?',"No. You may only upload content you created yourself, that's in the public domain, or that you have explicit written permission to share. Uploading pirated textbooks, scanned books, or paid course materials is strictly prohibited."],
  ['Does FocusGram own the notes or documents I upload?','No. You retain full ownership. By uploading, you grant us a license to store, display, and distribute your content on the Platform.'],
  ['What happens if someone claims my uploaded document infringes their copyright?',"It depends on how the complaint reaches us. If it's a court order or an authorized government notice, we act within 36 hours as required by law. For an ordinary complaint from a rightsholder, we acknowledge it within 24 hours and resolve it within 15 days, usually faster for clear-cut cases. See our Copyright Policy for the full process, including how to appeal."],
  ['How do I report a copyright violation on the Platform?','Use the "Report" button next to the specific content, or email our Grievance Officer at grievance@focusgram.in with the details outlined in our Copyright Policy.'],
  ['Do you check every uploaded file for copyright before it goes live?',"No. We act as an intermediary and don't pre-screen every upload — responsibility for the content rests with the User who uploads it. We act quickly once we receive a valid complaint."],
 ]],
 ['Moderation & Outcomes',[
  ['What if I disagree with a moderation decision?',"You can file an appeal with our Grievance Officer, as described in our Copyright Policy. If you're still not satisfied, you can escalate to the government's Grievance Appellate Committee."],
  ['Do you guarantee I will get a job or pass an exam using your resources?',"No. FocusGram and Code Plus Academy provide educational resources for learning purposes only. We don't guarantee outcomes, certifications, or employment, and code/technical content is provided \"AS IS.\""],
 ]],
];
export function FaqPageB(){
 const [q,setQ]=useState(''); const [cat,setCat]=useState('All categories');
 const groups=useMemo(()=>FAQ_DATA
  .filter(([c])=>cat==='All categories'||c===cat)
  .map(([c,items])=>[c,items.filter(([qq,a])=>(qq+' '+a).toLowerCase().includes(q.trim().toLowerCase()))])
  .filter(([,items])=>items.length>0),[q,cat]);
 return(<Shell eyebrow="FAQ" title="Frequently Asked Questions"
  sub={<>Can&apos;t find an answer? <a href="/support" style={{color:'#6D28D9',fontWeight:700}}>Contact us</a> — or search below first.</>}>
  <section className="sb-pad" style={{padding:'48px 64px 72px'}}>
   <div style={{display:'flex',gap:12,flexWrap:'wrap',maxWidth:960}}>
    <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search questions — try “copyright”, “cookies”, “delete”…" aria-label="Search frequently asked questions"
     style={{flex:'1 1 320px',height:58,padding:'0 22px',fontSize:16,border:`1px solid ${LINE}`,borderRadius:16,background:'#fff',outlineColor:'#8B3DFF',color:INK}}/>
    <select value={cat} onChange={e=>setCat(e.target.value)} aria-label="Filter by category"
     style={{height:58,padding:'0 18px',fontSize:15,fontWeight:600,border:`1px solid ${LINE}`,borderRadius:16,background:'#fff',color:INK,cursor:'pointer'}}>
     <option>All categories</option>
     {FAQ_DATA.map(([c])=>(<option key={c}>{c}</option>))}
    </select>
   </div>
   {groups.map(([category,items])=>(<div key={category} style={{marginTop:48,maxWidth:960}}>
    <p className="sb-eyebrow">{category}</p>
    <div style={{marginTop:16}}><Accordion items={items} defaultOpen={-1}/></div>
   </div>))}
   {groups.length===0&&<p style={{fontSize:17,marginTop:40}}>No question matches “{q}”. Try another word, or <a href="/support" style={{color:'#6D28D9',fontWeight:700}}>contact us</a>.</p>}
   <div style={{maxWidth:960}}>
    <CtaBand title="Still need an answer?" sub="Browse the Help Centre by topic, or tell support what happened and a human will reply." href="/help" label="Open Help Centre"/>
   </div>
  </section>
 </Shell>);
}

/* ---------------- Courses (no prior index; honest empty state + real links) ---------------- */
const COURSE_SURFACES=[
 ['Explore creators','Enroll in courses from professional creators to track your progress here. Start by browsing creators on Explore.','/explore','Browse Creators'],
 ['Notes library','Academic notes, previous-year papers and study resources organised by subject and chapter.','/notes','Open Notes'],
 ['Articles','Long-form articles and step-by-step reading from creators and students.','/articles','Read Articles'],
 ['Quick Bites','Short concept videos for the next thing worth learning.','/shorts','Watch Quick Bites'],
 ['Deep Bites','Longer chapter videos when a concept needs more room.','/videos','Watch Deep Bites'],
 ['Creator Studio','Early and basic today: upload articles, videos and notes, and manage what you publish.','/creator','Open Creator Studio'],
];
export function CoursesPageB(){
 return(<Shell eyebrow="My Courses" title="Learning Journey"
  sub="Courses you enroll in from professional creators will live here, with your progress. Until then, learn from the library that is already open.">
  <section className="sb-pad" style={{padding:'48px 64px 72px'}}>
   <div className="sb-card" style={{textAlign:'center',padding:'56px 28px'}}>
    <p className="sb-eyebrow">My courses</p>
    <h2 style={{fontSize:28,letterSpacing:'-.02em',margin:'14px 0 8px'}}>No courses yet</h2>
    <p style={{fontSize:16,lineHeight:1.65,color:'#444',maxWidth:520,margin:'0 auto'}}>Enroll in courses from professional creators to track your progress here.</p>
    <p style={{marginTop:26}}><a className="sb-btn" href="/explore">Browse Creators</a></p>
   </div>
   <p className="sb-eyebrow" style={{marginTop:64}}>Learn today</p>
   <h2 className="sb-h2" style={{marginTop:14}}>Start where the learning already is.</h2>
   <div className="sb-3col" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:20,marginTop:36}}>
    {COURSE_SURFACES.map(([t,d,href,label])=>(<a key={t} className="sb-card" href={href}>
     <p className="sb-eyebrow">Open now</p>
     <h3 style={{fontSize:22,letterSpacing:'-.01em',margin:'12px 0 8px'}}>{t}</h3>
     <p style={{fontSize:15,lineHeight:1.65,color:'#444',margin:0}}>{d}</p>
     <p style={{marginTop:18,fontWeight:700,color:'#6D28D9'}}>{label} →</p></a>))}
   </div>
   <CtaBand title="Take your library in your pocket." sub="Install FocusGram on Android and find your study circle." href="/download" label="Download the app"/>
  </section>
 </Shell>);
}

/* ---------------- 404 (content: app/not-found.jsx, verbatim + helpful links) ---------------- */
const NOT_FOUND_LINKS=[
 ['Home','Back to the FocusGram landing page.','/'],
 ['Explore','Browse articles, Quick Bites and Deep Bites.','/explore'],
 ['Notes','Find notes and study resources by subject.','/notes'],
 ['Search','Search for the topic you were looking for.','/search'],
 ['Help Centre','Answers by topic — account, notes, privacy, safety.','/help'],
 ['FAQ','Frequently asked questions about FocusGram.','/faq'],
 ['Download','Get the FocusGram Android app.','/download'],
 ['Support','Still stuck? Tell support what happened.','/support'],
];
export function NotFoundPageB(){
 return(<Shell eyebrow="404 — Page not found" title="Page Not Found"
  sub="The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.">
  <section className="sb-pad" style={{padding:'48px 64px 72px'}}>
   <div style={{display:'flex',justifyContent:'center'}}><Lottie404Player/></div>
   <p style={{textAlign:'center',marginTop:8}}><a className="sb-btn" href="/">Go Back Home</a></p>
   <p className="sb-eyebrow" style={{marginTop:64}}>Helpful links</p>
   <h2 className="sb-h2" style={{marginTop:14}}>Or pick up where you left off.</h2>
   <div className="sb-3col" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:20,marginTop:36}}>
    {NOT_FOUND_LINKS.map(([t,d,href])=>(<a key={t} className="sb-card" href={href}>
     <h3 style={{fontSize:20,letterSpacing:'-.01em',margin:'0 0 6px'}}>{t}</h3>
     <p style={{fontSize:15,lineHeight:1.6,color:'#444',margin:0}}>{d}</p>
     <p style={{marginTop:16,fontWeight:700,color:'#6D28D9'}}>Open →</p></a>))}
   </div>
  </section>
 </Shell>);
}
