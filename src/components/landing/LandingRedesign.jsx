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
  const id=idle?window.requestIdleCallback(load,{timeout:800}):setTimeout(load,200);
  return()=>{live=false;if(idle&&window.cancelIdleCallback)window.cancelIdleCallback(id);else clearTimeout(id);};
 },[]);
 return shots;
}

const INK='#1F2430', PURPLE='#8B3DFF', LINE='#E8E2F2', PAPER='#FFFBF4', GRAD='linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)', GRADT={background:GRAD,WebkitBackgroundClip:'text',backgroundClip:'text',color:'transparent'}, MONO='ui-monospace,SFMono-Regular,Menlo,monospace';
const STEPS=[
 {k:'Share',t:'Material leaves the drawer.',d:'Three people, three saved papers. One tap each, and the material stops living in a drawer — it enters one shared library.',img:'NOTES_SHOT'},
 {k:'Organise',t:'Filed where you will find them.',d:'Topic, field, question. The material is shelved by what it is about, not by who uploaded it or when.',img:'NOTES_SHOT'},
 {k:'Improve',t:'Rough becomes readable.',d:'The original stays, but a clean summary and key points sit with it — the same material, easier to return to.',img:'FEED_SHOT'},
 {k:'Discover',t:'Found three ways.',d:'Search it, get it recommended for your interests, or see it from people you follow. One paper, three honest paths to it.',img:'QUICK_SHOT'},
 {k:'Read',t:'Opened, finished, ticked.',d:'You read it, you finish it, the progress ring closes. Small proof that today moved.',img:'QUICK_SHOT'},
 {k:'Give back',t:'Back to the three who shared.',d:'The improved material returns to the same people — with thanks attached. Knowledge that circulates, grows.',img:'FEED_SHOT'},
];
const BENEFITS=[
 {img:'FEED_SHOT',alt:'FocusGram Feed — real app screen',k:'1 · FEED',t:'The first screen you land on',d:'Posts, videos and material from people you follow and topics you care about. This is your home screen in the app.'},
 {img:'NOTES_SHOT',alt:'FocusGram Material — real app screen',k:'2 · MATERIAL',t:'Material for every topic',d:'Research papers, PDFs and long documents shared by people. Open it, save it, return to it — even offline.'},
 {img:'QUICK_SHOT',alt:'FocusGram Quick Bites — real app screen',k:'3 · QUICK BITES',t:'One concept in one short video',d:'Short videos, each saying one idea completely. Watch one in a short break and still move forward.'},
];
const FAQS=[
 ['What is FocusGram?','A social app for everyone: a feed of posts, Quick Bites, Deep Bites, material, articles and your people — pointing at what matters to you instead of away from it.'],
 ['Who is it for?','Everyone — students, professionals, researchers, creators, anyone who wants their social time to point somewhere.'],
 ['Can I upload my own material?','Yes. Upload papers, PDFs and material so others can use them. Your content stays yours; FocusGram only displays it.'],
 ['Is Creator Studio ready?','Creator Studio exists in an early, basic form for uploading and managing content. It is improving, and we describe it honestly as basic today.'],
 ['How do I start?','Open FocusGram, pick your interests, and follow people who share them. Your first post or Quick Bite is one tap away.'],
];
const CSS=`
.fg *{box-sizing:border-box}.fg a{text-decoration:none;color:inherit}
.fg-frame{max-width:1440px;margin:0 auto;border-left:1px solid ${LINE};border-right:1px solid ${LINE};position:relative}
.fg-gridbg{background-image:linear-gradient(to right,rgba(31,36,48,.075) 1px,transparent 1px),linear-gradient(to bottom,rgba(31,36,48,.04) 1px,transparent 1px);background-size:calc(100%/12) 100%,100% 96px}
.fg-eyebrow{font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7A6AA0}
.fg-h1{font-size:72px;line-height:1.02;letter-spacing:-.03em;font-weight:600;margin:0}
.fg-h2{font-size:64px;line-height:1.05;letter-spacing:-.025em;font-weight:600;margin:0}
.fg-body{font-size:18px;line-height:1.6;color:#1A1A1A}
.fg-btn{display:inline-flex;align-items:center;height:56px;padding:0 30px;background:linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6);color:#fff!important;font-size:16px;font-weight:700;white-space:nowrap;border:none;border-radius:99px;box-shadow:0 10px 28px rgba(139,61,255,.30)}
.fg-btn2{display:inline-flex;align-items:center;height:56px;padding:0 30px;background:#fff;color:${INK}!important;font-size:16px;font-weight:600;white-space:nowrap;border:1px solid ${LINE};border-radius:99px}
.fg-navlink{display:flex;align-items:center;height:64px;padding:0 24px;border-left:1px solid ${LINE};font-family:${MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase}
.fg-navlink:hover{background:${PAPER}}
.fg-menu{position:relative}
/* Header name = the FocusGram name logo SVG normally used in the header
   (FocusGramWordmark /focusgram-logo.svg), resized to the 64px header. */
.fg-wordmark-svg{height:clamp(20px,2vw,24px);width:auto;display:block;flex-shrink:0}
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

@keyframes fg-phone-glowup{from{opacity:0;transform:translateY(36px)}to{opacity:1;transform:translateY(0)}}
.fg-feedphone{--fg-phone-h:calc(100svh - 64px);width:min(440px,100%);height:var(--fg-phone-h);margin:0 auto;border:3px solid #141824;border-radius:26px;overflow:hidden;background:#fff;position:relative;animation:fg-phone-glowup 1.6s cubic-bezier(.22,.8,.24,1) both;box-shadow:0 0 calc(24px + var(--fg-feed-p,0) * 72px) rgba(139,61,255,calc(.18 + var(--fg-feed-p,0) * .34)),0 24px 70px rgba(59,91,255,.20)}
.fg-feedphone img{width:100%;height:auto;display:block;will-change:transform;transform:translateY(calc(-1.66% - var(--fg-feed-p,0) * (98.34% - var(--fg-phone-h))))}
.fg-feedstage{position:relative}
/* Hero phase 1 (Polygon visual analysis, adapted): centred copy in a
   1200-1280 container, then the product visual (6 intro cards) below the CTA,
   peeking/cropping at the fold instead of a blank half-screen. */
/* First page (founder Polygon screenshots 2026-12-25): a separate opening
   screen before the tagline banner — centred headline, contour lines with
   dots down both sides curving in at the bottom. On scroll the whole page
   lifts away and the banner + bento cards underneath show directly. */
.fg-firstpage{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 24px 72px;background:radial-gradient(70% 55% at 50% 42%,#FFFFFF 0%,#F7F3FF 58%,#FFFBF4 100%);box-shadow:0 30px 60px rgba(31,36,48,.14);overflow:hidden;will-change:transform}
.fg-firstlines{position:absolute;top:0;bottom:0;width:min(34%,460px);height:100%;pointer-events:none}
.fg-firstlines-l{left:0}
.fg-firstlines-r{right:0;transform:scaleX(-1)}
.fg-firstbg{position:absolute;width:min(175px,17vw);aspect-ratio:9/16;object-fit:cover;object-position:top;border-radius:20px;opacity:.12;filter:saturate(.85);box-shadow:0 24px 50px rgba(31,36,48,.16);pointer-events:none}
.fg-firstnet{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.55}
/* Circular ring around the heading (founder 2026-12-25): content types and
   categories are separate items on the ring, never combined in one pill and
   never behind the heading copy. Content type = gradient leaf/ticket shape
   (square corners on one diagonal, white text, square marker); category =
   pale outline pill (fully rounded, purple text, round dot). */
.fg-firsttype,.fg-firstcat{position:absolute;z-index:0;transform:translate(-50%,-50%);font-family:${MONO};font-size:10px;letter-spacing:.1em;text-transform:uppercase;pointer-events:none;white-space:nowrap}
.fg-firsttype{font-weight:700;color:rgba(255,255,255,.92);background:linear-gradient(120deg,rgba(34,195,238,.55),rgba(59,91,255,.55) 45%,rgba(139,61,255,.55) 80%,rgba(255,61,166,.55));border-radius:4px 16px 4px 16px;padding:7px 13px;box-shadow:none;opacity:.62;filter:saturate(.65)}
.fg-firsttype::before{content:'';display:inline-block;width:7px;height:7px;background:#fff;margin-right:7px;vertical-align:0;transform:rotate(45deg)}
.fg-firstcat{color:rgba(91,33,182,.75);background:rgba(255,255,255,.55);border:1px solid rgba(139,61,255,.22);border-radius:99px;padding:5px 11px;opacity:.7}
.fg-firstcat::before{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;background:linear-gradient(135deg,#22C3EE,#FF3DA6);margin-right:6px;vertical-align:1px}
.fg-firstcopy{position:relative;z-index:1;width:100%;max-width:min(1180px,96vw);display:flex;flex-direction:column;align-items:center;text-shadow:0 2px 24px rgba(255,255,255,.9),0 0 42px rgba(255,255,255,.85)}
.fg-firstcopy .fg-eyebrow{font-size:17px;font-weight:700;letter-spacing:.24em;color:#3B2A6B}
.fg-firstcopy .fg-body{font-size:16px;line-height:1.55;color:#3A4050;max-width:520px}
.fg-firstcopy .fg-btn{height:48px;padding:0 24px;font-size:15px;box-shadow:0 8px 20px rgba(139,61,255,.22)}
/* Tagline always one full line (founder 2026-12-25): nowrap, sized by
   viewport width so the whole line fits without wrapping or cropping. */
.fg-firstcopy .fg-h1{font-size:clamp(20px,5.35vw,72px);line-height:1.05;white-space:nowrap}
.fg-firstscroll{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);font-family:${MONO};font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#7A6AA0;white-space:nowrap}
@media(max-width:1023px){.fg-firstbg{width:30vw;opacity:.05}.fg-firstnet{opacity:.35}.fg-firsttype{font-size:8px;padding:4px 8px;opacity:.5}.fg-firstcat{font-size:8px;padding:3px 7px;opacity:.55}.fg-firstpage{padding:32px 22px 64px}.fg-firstcopy .fg-eyebrow{font-size:16px}.fg-firstcopy .fg-h1{font-size:clamp(18px,5.35vw,54px);line-height:1.05;white-space:nowrap}.fg-firstcopy .fg-body{font-size:14.5px;line-height:1.5;max-width:32ch}.fg-firstcopy .fg-btn{height:46px;padding:0 22px;font-size:14.5px}.fg-firstlines{width:52%;opacity:.3}}
.fg-heropanel{position:relative;height:100%;max-width:1440px;margin:0 auto}
.fg-herobanner{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;padding:36px 40px 24px;overflow:hidden}
.fg-herocopy{max-width:920px;text-align:center;display:flex;flex-direction:column;align-items:center}
.fg-herocopy .fg-h1{font-size:clamp(60px,4.6vw,72px)}
.fg-herocopy .fg-body{max-width:680px}
/* Polygon bento (founder 2026-12-25): Feed and Network stay two separate
   cards on the left. Explore forms an L from below: Quick Bites on top
   and Deep Bites below in the vertical stem on the right, Material added
   into Explore as the foot of the L at the bottom, joined to the stem
   with no gap and the same gradient. Real screenshots dim in the
   background, text highlighted. No invented stats. */
.fg-introcards{width:min(1320px,100%);flex:1;min-height:0;margin-top:28px;display:grid;grid-template-columns:1.08fr .92fr .92fr 1fr;grid-template-rows:1.14fr .86fr;gap:16px}
.fg-introcard{border:none;border-radius:20px;padding:26px 28px;color:#fff;box-shadow:0 16px 36px rgba(31,36,48,.16);display:block;min-height:0;min-width:0;overflow:hidden;position:relative;text-align:left}
.fg-introcard::before{content:'';position:absolute;inset:0;z-index:1;background:linear-gradient(100deg,rgba(11,8,48,.42),rgba(11,8,48,.12) 70%);pointer-events:none}
.fg-introcard::after{content:'';position:absolute;inset:auto -30% -55% auto;width:70%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.28),transparent 68%);pointer-events:none}
.fg-intro-0{grid-column:1/4;grid-row:1;background:linear-gradient(125deg,#22C3EE,#3B5BFF 72%)}
.fg-intro-1{grid-column:4;grid-row:1/3;background:linear-gradient(165deg,#3B5BFF,#8B3DFF 58%,#FF3DA6 125%);border-radius:20px 20px 20px 0}
/* Material = foot of the Explore L: joined to the stem, same gradient */
.fg-intro-2{grid-column:3/4;grid-row:2;background:linear-gradient(165deg,#8B3DFF,#FF3DA6 125%);margin-right:-16px;border-radius:20px 0 0 20px;box-shadow:none}
.fg-intro-3{grid-column:1/3;grid-row:2;background:linear-gradient(140deg,#6D28D9,#8B3DFF 55%,#FF3DA6 130%)}
.fg-introcard .fg-eyebrow i{font-style:normal}
.fg-introcard-txt{max-width:88%;height:100%;display:flex;flex-direction:column;justify-content:center;position:relative;z-index:2;text-shadow:0 2px 16px rgba(11,8,48,.45)}
/* Card names pop (founder 2026-12-25): Feed and every other name zoomed
   slightly with a glowing pill effect so the name stands out first. */
@keyframes fg-namepop{from{transform:scale(.82);opacity:0}60%{transform:scale(1.07);opacity:1}to{transform:scale(1);opacity:1}}
.fg-introcard .fg-eyebrow{white-space:nowrap;color:#fff;font-size:clamp(13px,min(1.05vw,2vh),16px);font-weight:800;letter-spacing:.18em;line-height:1.2;align-self:flex-start;display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.20);border:1px solid rgba(255,255,255,.55);box-shadow:0 0 18px rgba(255,255,255,.45),0 4px 14px rgba(11,8,48,.35);text-shadow:0 1px 8px rgba(11,8,48,.55);transform-origin:left center;animation:fg-namepop .7s cubic-bezier(.22,.8,.24,1) both}
.fg-intro-1 .fg-eyebrow{animation-delay:.08s}.fg-bitepanel .fg-eyebrow{animation-delay:.16s}.fg-intro-2 .fg-eyebrow{animation-delay:.22s}.fg-intro-3 .fg-eyebrow{animation-delay:.28s}
@media(prefers-reduced-motion:reduce){.fg-introcard .fg-eyebrow{animation:none}}
.fg-introcard b{display:block;font-size:clamp(22px,min(2.2vw,4.2vh),34px);line-height:1.1;letter-spacing:-.02em;margin-top:10px;color:#fff;overflow-wrap:break-word}
.fg-intro-0 b{font-size:clamp(28px,min(2.9vw,5.4vh),44px)}
.fg-introcard span{display:block;font-size:clamp(13px,min(1.05vw,2vh),15.5px);line-height:1.45;color:rgba(255,255,255,.92);margin-top:10px;max-width:30ch}
.fg-introcard-img{position:absolute;inset:0;overflow:hidden;background:transparent;z-index:0;opacity:.30;filter:saturate(.8)}
.fg-intro-1 .fg-introcard-txt{max-width:100%}
.fg-explore-txt{justify-content:flex-start}
.fg-explore-txt>b{font-size:clamp(22px,min(2vw,3.8vh),30px)}
.fg-bitepanels{flex:1;min-height:0;display:grid;grid-template-rows:1fr 1fr;gap:12px;margin-top:16px;width:100%}
.fg-bitepanel{position:relative;overflow:hidden;border-radius:16px;padding:16px 18px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.34);display:flex;flex-direction:column;justify-content:center;min-height:0}
.fg-bitepanel-img{position:absolute;inset:0;opacity:.30;filter:saturate(.8);pointer-events:none}
.fg-bitepanel-img img{width:100%;height:100%;object-fit:cover;object-position:top right;display:block}
.fg-bitepanel-txt{position:relative;z-index:2}
/* Material panel fills the foot of the L, same outline as Quick/Deep */
.fg-intro-2{padding:14px 16px}
.fg-materialpanel{height:100%}
.fg-introcard .fg-bitepanel b{font-size:clamp(17px,min(1.45vw,2.8vh),22px);margin-top:6px}
.fg-introcard .fg-bitepanel span{font-size:clamp(12px,min(.95vw,1.8vh),14px);line-height:1.4;margin-top:6px;max-width:26ch}
.fg-introcard-img img{width:100%;height:100%;object-fit:cover;object-position:top right;display:block}
@media(min-width:1024px) and (max-width:1279px){.fg-introcard{padding:20px}.fg-introcard b{font-size:22px}.fg-intro-0 b{font-size:29px}.fg-introcard span{font-size:13px}.fg-introcard .fg-bitepanel b{font-size:17px}.fg-bitepanel{padding:12px 14px}}
.fg-feedstage-d{position:absolute;top:0;bottom:0;right:clamp(24px,6vw,96px);width:min(440px,42vw);display:flex;align-items:stretch;justify-content:center;min-height:0}
.fg-splithead{display:grid;grid-template-columns:1.4fr 1fr;gap:48px;align-items:end}
@media(max-width:1023px){.fg-splithead{grid-template-columns:1fr;gap:20px}.fg-cards{padding:0 20px 64px!important}}
.fg-feedstage::before{content:'';position:absolute;inset:0;background:radial-gradient(60% 55% at 50% 45%,rgba(139,61,255,.28),rgba(34,195,238,.10) 55%,transparent 75%);opacity:calc(.25 + var(--fg-feed-p,0) * .75);transition:opacity .3s linear;pointer-events:none}
.fg-feedintro{position:absolute;left:64px;top:50%;transform:translateY(-50%);z-index:3;width:min(500px,40vw);pointer-events:none}
.fg-feedintro .fg-feedintro-d{font-size:12px;line-height:1.45;color:#5B6472}
@media(max-width:1023px){.fg-hero>*{grid-column:auto!important}.fg-feedstage{position:absolute!important;left:0;right:0;bottom:0;top:calc(var(--fg-lock,0)*var(--fg-intro-h,122px));z-index:0;width:auto!important}.fg-feedphone{--fg-phone-h:calc(100svh - 64px - var(--fg-lock,0)*var(--fg-intro-h,122px));width:100vw;height:100%;border:none;border-radius:0}.fg-herobanner{align-items:stretch;padding:16px 16px 12px}.fg-herocopy{align-items:flex-start;text-align:left;max-width:none}.fg-herocopy .fg-h1{font-size:clamp(34px,9.5vw,40px);margin-top:10px!important}.fg-herocopy .fg-body{display:block;font-size:13px;line-height:1.4;margin-top:10px!important}.fg-herocopy .fg-btn,.fg-herocopy .fg-btn2{height:40px;padding:0 10px;font-size:12.5px;white-space:nowrap;flex:1;justify-content:center}.fg-herobtns{margin-top:14px!important;gap:10px!important;flex-wrap:nowrap!important;width:100%}.fg-keepscroll{margin-top:8px!important}.fg-introcards{grid-template-columns:1fr 1fr;grid-template-rows:.95fr .85fr .75fr;gap:7px;margin-top:10px}.fg-intro-0{grid-column:1;grid-row:1}.fg-introcards .fg-intro-1{grid-column:2;grid-row:1/4;border-radius:16px 16px 16px 0}.fg-intro-3{grid-column:1;grid-row:2}.fg-introcards .fg-intro-2{grid-column:1;grid-row:3;margin-right:-7px;border-radius:16px 0 0 16px;padding:7px}.fg-materialpanel{padding:7px 9px}.fg-introcard .fg-eyebrow i{display:none}.fg-introcard{padding:10px 11px;border-radius:16px}.fg-introcard-txt{max-width:92%;min-height:0}.fg-introcard .fg-eyebrow{font-size:10.5px;letter-spacing:.13em;line-height:1.2;padding:4px 8px}.fg-introcard b{font-size:clamp(13.5px,1.95vh,16px);line-height:1.12;margin-top:4px;letter-spacing:-.02em}.fg-intro-0 b{font-size:clamp(17px,2.5vh,21px)}.fg-explore-txt>b{font-size:clamp(15px,2.2vh,18px)}.fg-bitepanels{gap:7px;margin-top:9px}.fg-bitepanel{padding:9px 10px;border-radius:13px}.fg-introcard .fg-bitepanel b{font-size:clamp(12.5px,1.8vh,14.5px);margin-top:3px}.fg-introcard .fg-bitepanel span{font-size:clamp(9px,1.3vh,10px);line-height:1.28;margin-top:3px}.fg-introcard span{font-size:clamp(9.5px,1.35vh,10.5px);line-height:1.3;margin-top:5px;color:rgba(255,255,255,.94)}.fg-introcard-img{inset:0;height:auto;width:auto;transform:none;border-radius:0;opacity:.26}.fg-feedintro{left:0;right:0;top:0;transform:none;width:auto;padding:10px 16px 8px;background:#fff;border-bottom:1px solid #E8E2F2;box-shadow:0 10px 28px rgba(20,24,36,.10)}.fg-feedintro .fg-h2{font-size:20px!important;line-height:1.15;margin-top:0!important}.fg-feedintro .fg-feedintro-d{font-size:11px!important;line-height:1.35;margin-top:5px!important}}
@media(max-width:1023px) and (max-height:720px){.fg-introcard .fg-eyebrow{font-size:9.5px;padding:3px 7px}.fg-herocopy .fg-body{display:none}.fg-introcard b,.fg-intro-0 b,.fg-explore-txt>b{font-size:13px}.fg-introcard .fg-bitepanel b{font-size:11.5px}.fg-introcard span,.fg-introcard .fg-bitepanel span{font-size:8.5px;line-height:1.22}.fg-bitepanel{padding:7px 9px}}
@media(prefers-reduced-motion:reduce){.fg-feedphone{animation:none}.fg-feedphone img{transform:translateY(-1.66%)}}
.fg-winphone{--fg-phone-h:min(calc(100svh - 64px),940px);width:min(440px,100%);height:var(--fg-phone-h);margin:0 auto;border:3px solid #141824;border-radius:26px;overflow:hidden;background:#fff;position:relative;box-shadow:0 0 calc(24px + var(--fg-win-p,0) * 72px) rgba(139,61,255,calc(.18 + var(--fg-win-p,0) * .34)),0 24px 70px rgba(59,91,255,.20)}
.fg-winphone .fg-winimg{position:absolute;left:0;top:0;width:100%;height:auto;display:block;will-change:transform,opacity}
.fg-appnav{position:absolute;left:10px;right:10px;bottom:10px;z-index:6;display:flex;align-items:flex-end;justify-content:space-around;gap:2px;background:rgba(255,255,255,.96);border:1px solid #E8E2F2;border-radius:99px;padding:8px 10px 7px;box-shadow:0 10px 28px rgba(20,24,36,.16)}
.fg-appnav button{border:none;background:none;cursor:pointer;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#5B6472;display:flex;flex-direction:column;align-items:center;gap:1px;padding:1px 4px}
.fg-appnav button .fg-navico{font-size:20px;line-height:1}
.fg-appnav button[aria-current="page"]{color:#2F6BFF;font-weight:700}
.fg-appnav .fg-navplus{width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#22C3EE,#3B5BFF);color:#fff;font-size:28px;align-items:center;justify-content:center;margin-top:-22px;box-shadow:0 10px 24px rgba(59,91,255,.45);padding:0}
.fg-winhead{margin:0 0 14px}.fg-winhead .fg-h2{font-size:clamp(30px,3.4vw,46px);margin-top:8px;max-width:560px}
@media(max-width:1023px){.fg-winhead{margin-bottom:6px}.fg-winhead .fg-eyebrow{display:none}.fg-winhead .fg-h2{font-size:24px!important;margin-top:0}}
.fg-wintabs{display:flex;gap:8px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-top:20px;padding:4px 2px;max-width:100%}.fg-wintabs::-webkit-scrollbar{display:none}.fg-wintabs button{flex:0 0 auto}
.fg-wintabs button,.fg-wintabs a{height:44px;padding:0 18px;border-radius:99px;border:1px solid #E8E2F2;background:#fff;font-size:15px;font-weight:600;cursor:pointer;color:#1F2430;display:inline-flex;align-items:center;flex:0 0 auto;white-space:nowrap}
.fg-wintabs button[aria-current="true"]{background:linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6);color:#fff;border-color:transparent}
@media(max-width:1023px){.fg-winstage{position:absolute!important;inset:0;z-index:0}.fg-winphone{--fg-phone-h:100svh;width:100vw;height:100%;border:none;border-radius:0}.fg-wintext{position:relative;z-index:3;align-self:start;padding:14px 16px 12px!important;justify-content:flex-start!important;align-items:center;text-align:center;background:linear-gradient(180deg,#FFFBF4,#F7F3FF);border-bottom:1px solid #E8E2F2;box-shadow:0 10px 28px rgba(20,24,36,.10)}.fg-wintext .fg-body{display:none}.fg-wintext .fg-h2{font-size:30px}.fg-wintext .fg-body{display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13px!important;line-height:1.45;margin-top:0!important;max-width:560px}.fg-wintext .fg-winprog{display:none!important}.fg-wintext .fg-btn{height:36px!important;padding:0 16px!important;font-size:13px!important}.fg-wintext p{margin-top:6px!important}.fg-wintabs{margin-top:10px!important;flex-wrap:nowrap!important;overflow-x:auto;padding-bottom:4px;width:100%;justify-content:center}.fg-wintabs button,.fg-wintabs a{height:34px;padding:0 13px;font-size:12px;white-space:nowrap}}
@media(prefers-reduced-motion:reduce){.fg-winphone .fg-winimg{transition:none!important}}

.fg-trydemo{padding:72px 64px;position:relative;overflow:hidden}.fg-tryskip{position:absolute;top:20px;right:20px;z-index:5}.fg-trygrid{display:grid;grid-template-columns:minmax(0,1fr);width:100%;max-width:100%}.fg-trygrid>*{min-width:0}
/* Demo opens as its own popup window (founder 2026-12-25): the Try
   section itself stays compact — one heading, one button, no empty
   phone placeholder — and the live rendering fills the popup. */
.fg-trypopup{position:fixed;inset:0;z-index:120;background:#FFFBF4;display:flex;flex-direction:column}
.fg-trypophead{display:flex;align-items:center;gap:12px;padding:14px 20px;border-bottom:1px solid #E8E2F2;background:#fff}
.fg-trypophead .fg-trytabs{margin-top:0;padding-bottom:0;flex:1;min-width:0}
.fg-trypopskip{flex:0 0 auto;height:44px;padding:0 20px}
.fg-trypopup .fg-tryphone{flex:1;min-height:0;height:auto;width:min(440px,100%);margin:0 auto}.fg-trytabs{display:flex;gap:8px;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;margin-top:28px;padding-bottom:6px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.fg-trytabs::-webkit-scrollbar{display:none}.fg-trytabs button{height:44px;padding:0 18px;border-radius:99px;border:1px solid #E8E2F2;background:#fff;font-size:15px;font-weight:600;cursor:pointer;color:#1F2430;flex:0 0 auto;white-space:nowrap}.fg-tryauth{height:100%;display:flex;flex-direction:column;justify-content:flex-end;background:radial-gradient(80% 55% at 50% 30%,#fff,#F7F3FF 60%,#FFFBF4)}.fg-tryauth-icon{align-self:center;margin:auto auto 0;width:92px;height:92px;border-radius:28px;box-shadow:0 24px 60px rgba(139,61,255,.35);animation:fgTryFloat 2.6s ease-in-out infinite}.fg-tryauth-sheet{background:#fff;border-radius:30px 30px 0 0;padding:14px 24px 28px;box-shadow:0 -18px 50px rgba(20,24,36,.16);text-align:center;animation:fgTryUp .45s cubic-bezier(.2,.9,.25,1)}.fg-tryauth-sheet:before{content:'';display:block;width:46px;height:5px;border-radius:99px;background:#E8E2F2;margin:0 auto 20px}@keyframes fgTryFloat{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-12px) scale(1.04)}}@keyframes fgTryUp{from{transform:translateY(60px);opacity:.4}to{transform:none;opacity:1}}@media(prefers-reduced-motion:reduce){.fg-tryauth-icon,.fg-tryauth-sheet{animation:none}}.fg-trytabs button[aria-current=true]{background:linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6);color:#fff;border-color:transparent}.fg-tryphone{width:min(440px,100%);height:min(820px,calc(100svh - 96px));margin:0 auto;border:3px solid #141824;border-radius:26px;overflow:hidden;background:#fff;box-shadow:0 24px 70px rgba(59,91,255,.20)}.fg-tryphone iframe{width:100%;height:100%;border:0;display:block;background:#fff}.fg-tryplaceholder{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px;background:radial-gradient(70% 55% at 50% 42%,#fff,#F7F3FF 58%,#FFFBF4)}
.fg-tryphone{position:relative}.fg-tryphone iframe{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}.fg-trybottomnav{position:absolute;left:10px;right:10px;bottom:10px;z-index:6;display:flex;align-items:center;justify-content:space-around;background:rgba(255,255,255,.96);border:1px solid #E8E2F2;border-radius:99px;padding:8px 6px;box-shadow:0 14px 40px rgba(20,24,36,.18)}.fg-trybottomnav button{border:0;background:none;cursor:pointer;font-size:10px;font-weight:700;letter-spacing:.08em;color:#6B7280;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 8px}.fg-trybottomnav button[aria-current=true]{color:#8B3DFF}.fg-trybottomnav .fg-tryplus{width:46px;height:46px;border-radius:50%;background:linear-gradient(135deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6);color:#fff;font-size:26px;line-height:1;justify-content:center;box-shadow:0 10px 26px rgba(139,61,255,.4)}.fg-tryauth{position:absolute;inset:0;z-index:7}
@media(max-width:1023px){.fg-trydemo{padding:56px 0}.fg-trygrid{grid-template-columns:minmax(0,1fr)}.fg-trygrid>div:first-child{padding:0 20px}.fg-trytabs{max-width:100%}.fg-trypophead{padding:12px}.fg-trypopup .fg-tryphone{width:100%;max-width:100%;margin:0;border:none;border-radius:0;box-shadow:none}.fg-tryphone iframe{width:100%;max-width:100%}}
/* Loading before live rendering: shown inside the popup phone until
   the real page iframe has loaded, then it fades away. */
.fg-tryloading{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(80% 60% at 50% 38%,#fff,#F7F3FF 58%,#FFFBF4);transition:opacity .4s ease}
.fg-tryloading[data-done="true"]{opacity:0;pointer-events:none}
.fg-dots{display:flex;gap:10px}.fg-dots i{width:14px;height:14px;border-radius:50%;background:linear-gradient(135deg,#22C3EE,#8B3DFF 60%,#FF3DA6);animation:fgDotBounce 1s ease-in-out infinite}.fg-dots i:nth-child(2){animation-delay:.15s}.fg-dots i:nth-child(3){animation-delay:.3s}
@keyframes fgDotBounce{0%,100%{transform:translateY(0);opacity:.45}50%{transform:translateY(-14px);opacity:1}}
@media(prefers-reduced-motion:reduce){.fg-dots i{animation:none}}
/* Full-screen loading popup (founder 2026-12-25): covers the whole screen
   until the site has fully loaded, then fades out. */
.fg-loader{position:fixed;inset:0;width:100vw;height:100dvh;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;text-align:center;padding:24px;background:radial-gradient(80% 60% at 50% 38%,#fff,#F7F3FF 58%,#FFFBF4);opacity:1;transition:opacity .45s ease}
.fg-loader[data-leaving="true"]{opacity:0;pointer-events:none}
.fg-loader-icon{width:96px;height:96px;border-radius:28px;box-shadow:0 24px 60px rgba(139,61,255,.35);animation:fgTryFloat 2.6s ease-in-out infinite}
.fg-loader-word{height:30px;width:auto;display:block}
.fg-loader-bar{width:min(280px,72vw);height:6px;border-radius:99px;background:#E8E2F2;overflow:hidden}
.fg-loader-bar i{display:block;height:100%;width:42%;border-radius:99px;background:linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6);animation:fgLoadSlide 1.15s ease-in-out infinite}
@keyframes fgLoadSlide{0%{transform:translateX(-110%)}100%{transform:translateX(280%)}}
.fg-loader p{margin:0;font-family:${MONO};font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#7A6AA0}
@media(prefers-reduced-motion:reduce){.fg-loader-icon,.fg-loader-bar i{animation:none}.fg-loader{transition:none}}
`;
/* Full-screen loading popup (founder 2026-12-25, optimised same day):
   it used to wait for the window load event, fonts AND the ~1.66MB
   screenshot chunk — and window load also waited for the 2.96MB long
   Feed screenshot, so the loader sat for seconds and the page behind
   it still was not ready. Now it leaves as soon as the first screen
   is usable: DOM interactive + fonts with an 800ms race, minimum
   500ms so it does not flash, hard cap 2.2s. Screenshots keep
   loading in the background and fade into their cards; quality
   untouched. Scroll is locked only while the loader is up. */
function SiteLoader(){
 const [leaving,setLeaving]=useState(false);const [gone,setGone]=useState(false);
 useEffect(()=>{
  const prev=document.body.style.overflow;document.body.style.overflow='hidden';
  const start=performance.now();let done=false;let fadeT;
  const leave=()=>{if(done)return;done=true;
   const wait=Math.max(0,500-(performance.now()-start));
   fadeT=setTimeout(()=>{setLeaving(true);document.body.style.overflow='';
    setTimeout(()=>setGone(true),480);},wait);};
  const domReady=document.readyState!=='loading'
   ?Promise.resolve()
   :new Promise(res=>document.addEventListener('DOMContentLoaded',res,{once:true}));
  const fontsReady=(document.fonts&&document.fonts.ready)
   ?Promise.race([document.fonts.ready,new Promise(res=>setTimeout(res,800))])
   :Promise.resolve();
  Promise.all([domReady,fontsReady]).then(leave);
  const cap=setTimeout(leave,2200);
  return()=>{clearTimeout(cap);clearTimeout(fadeT);document.body.style.overflow=prev;};
 },[]);
 if(gone)return null;
 return(<div className="fg-loader" data-leaving={leaving} role="status" aria-live="polite" aria-label="Loading FocusGram">
  <img className="fg-loader-icon" src="/focusgram_logo.webp" alt="" width={96} height={96}/>
  <img className="fg-loader-word" src="/focusgram-logo.svg" alt="FocusGram"/>
  <div className="fg-loader-bar" aria-hidden><i/></div>
  <p>Loading FocusGram…</p>
  <noscript><style>{'.fg-loader{display:none!important}'}</style></noscript>
 </div>);
}
function Wordmark(){return(<a href="/" style={{display:'flex',alignItems:'center',gap:10}} aria-label="FocusGram home"><img src="/focusgram_logo.webp" alt="" width={34} height={34} style={{borderRadius:10,display:'block'}}/><img src="/focusgram-logo.svg" alt="FocusGram" className="fg-wordmark-svg" loading="eager"/></a>)}
const MENUS=[
 ['Explore',[['Quick Bites','/explore','Short videos that say one thing completely.'],['Deep Bites','/explore','Longer videos for topics that cannot be rushed.'],['Articles','/articles','Step-by-step reading when you want the full picture.']]],
 ['Material',[['Material library','/notes','Research papers, PDFs and long material, filed by topic.'],['Search material','/notes','Find the exact paper or document you need.'],['Share material','/register','What you saved can become useful to everyone.']]],
 ['Create',[['Creator Studio','/creator','Upload and manage content — early and basic today, improving in the open.'],['Download the app','/download','Take your people, posts and material in your pocket.'],['About FocusGram','/about','Why we built a social app that points somewhere.']]],
];
function Nav(){
 const [open,setOpen]=useState(false);const [hide,setHide]=useState(false);
 useEffect(()=>{const f=()=>{const el=document.getElementById('fg-windows');const feed=document.getElementById('fg-feed-scroll');let h=false;if(el){const r=el.getBoundingClientRect();h=r.top<=window.innerHeight*1.3&&r.bottom>=window.innerHeight;}if(feed){const r=feed.getBoundingClientRect();const total=Math.max(1,r.height-window.innerHeight);const pr=(64-r.top)/total;if(pr>0.54&&r.bottom>=window.innerHeight)h=true;}setHide(h);};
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
   <a href="/register" style={{marginLeft:'auto',display:'flex',alignItems:'center',padding:'0 28px',background:GRAD,color:'#fff',fontFamily:MONO,fontSize:12,letterSpacing:'.14em',textTransform:'uppercase',whiteSpace:'nowrap'}}>Join FocusGram free</a>
   <button onClick={()=>setOpen(!open)} aria-label="Menu" aria-expanded={open} style={{width:64,border:'none',borderLeft:`1px solid ${LINE}`,background:'#fff',fontSize:20,cursor:'pointer'}}>{open?'✕':'☰'}</button>
  </div>
  {open&&<nav style={{borderTop:`1px solid ${LINE}`,background:'#fff',maxHeight:'calc(100vh - 64px)',overflowY:'auto'}}>{MENUS.map(([label,items])=>(<div key={label} style={{borderBottom:`1px solid ${LINE}`,padding:'18px 24px'}}>
   <p className="fg-eyebrow" style={{margin:0}}>{label}</p>
   {items.map(([t,h,d])=>(<a key={t} href={h} style={{display:'block',padding:'12px 0 0'}}><b style={{fontSize:17}}>{t}</b><span style={{display:'block',fontSize:14,color:'#444',marginTop:3}}>{d}</span></a>))}
  </div>))}<a href="/login" style={{display:'block',padding:'18px 24px',fontFamily:MONO,fontSize:13,letterSpacing:'.12em',textTransform:'uppercase'}}>Log in</a></nav>}
 </header></>);
}
function Hero(){
 const shots=useShots();
 const wrapRef=useRef(null);const [prog,setProg]=useState(0);const [phase,setPhase]=useState('before');const [pinned,setPinned]=useState(true);
 useEffect(()=>{const mq=window.matchMedia('(prefers-reduced-motion: no-preference)');
  const update=()=>{setPinned(mq.matches);if(!wrapRef.current)return;const r=wrapRef.current.getBoundingClientRect();const total=Math.max(1,r.height-window.innerHeight);
   setProg(Math.min(1,Math.max(0,(64-r.top)/total)));
   setPhase(r.top>64?'before':(r.bottom<window.innerHeight?'after':'during'));};
  update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
  return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};},[]);
 // Snap the first-page lift: it must never rest half-lifted (25%/50%).
 // When scrolling stops inside the lift (prog 0.02–0.14), settle to the
 // nearest full screen — back to the first page, or down to the banner.
 useEffect(()=>{const mq=window.matchMedia('(prefers-reduced-motion: no-preference)');
  let timer=null,busy=false,touching=false;
  const snap=()=>{if(busy||touching||!mq.matches||!wrapRef.current)return;
   const r=wrapRef.current.getBoundingClientRect();const total=Math.max(1,r.height-window.innerHeight);
   const p=(64-r.top)/total;if(p<=0.041||p>=0.379)return;
   const startY=window.scrollY+r.top-64;const target=startY+total*(p<0.21?0:0.55);
   const start=window.scrollY;if(Math.abs(target-start)<2)return;
   busy=true;const t0=performance.now(),dur=450;
   const step=(t)=>{const q=Math.min(1,(t-t0)/dur);const ease=1-Math.pow(1-q,3);
    window.scrollTo(0,start+(target-start)*ease);
    if(q<1)requestAnimationFrame(step);else busy=false;};
   requestAnimationFrame(step);};
  const schedule=()=>{if(busy)return;clearTimeout(timer);timer=setTimeout(snap,140);};
  const onTouchStart=()=>{touching=true;clearTimeout(timer);};
  const onTouchEnd=()=>{touching=false;schedule();};
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('touchstart',onTouchStart,{passive:true});
  window.addEventListener('touchend',onTouchEnd,{passive:true});
  window.addEventListener('touchcancel',onTouchEnd,{passive:true});
  return()=>{clearTimeout(timer);window.removeEventListener('scroll',schedule);
   window.removeEventListener('touchstart',onTouchStart);
   window.removeEventListener('touchend',onTouchEnd);
   window.removeEventListener('touchcancel',onTouchEnd);};},[]);
 const scrollBanner=(e)=>{if(!pinned||!wrapRef.current)return;e.preventDefault();
  const r=wrapRef.current.getBoundingClientRect();const start=window.scrollY;
  const end=start+r.top-64+Math.max(0,r.height-window.innerHeight)*0.55;
  if(end<=start+4)return;const t0=performance.now(),dur=1500;
  const step=(t)=>{const p=Math.min(1,(t-t0)/dur);const ease=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
   window.scrollTo(0,start+(end-start)*ease);if(p<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);};
 const seg=(a,b)=>pinned?Math.min(1,Math.max(0,(prog-a)/(b-a))):1;
 // Founder order (2026-12-25): 1) first section, 2) Explorer L section,
 // then the Try FocusGram rendering section right after. The Feed
 // screenshot scroll (FeedScroll) comes after the rendering.
 const firstP=seg(0.04,0.38);              // first page lifts up on scroll, L banner shows directly
 const bannerOut=0;                        // L section stays as it is until Hero ends
 const panelStyle=!pinned?{position:'relative',height:'calc(100vh - 64px)',overflow:'hidden',background:PAPER}:phase==='during'
  ?{position:'fixed',top:64,left:0,right:0,height:'calc(100vh - 64px)',zIndex:5,background:PAPER,overflow:'hidden'}
  :{position:'absolute',left:0,right:0,height:'calc(100vh - 64px)',overflow:'hidden',background:PAPER,...(phase==='before'?{top:0}:{bottom:0})};
 return(<section className="fg-frame fg-gridbg" style={{background:PAPER,position:'relative',zIndex:2}}>
  <div ref={wrapRef} style={{height:pinned?'210vh':'auto',position:'relative'}}>
   <div style={panelStyle}>
    <div className="fg-heropanel">
     <div className="fg-firstpage" aria-hidden={firstP>0.5} style={{transform:`translateY(${-102*firstP}%)`,visibility:firstP>=1?'hidden':'visible',pointerEvents:firstP>0.5?'none':'auto'}}>
      {['fg-firstlines fg-firstlines-l','fg-firstlines fg-firstlines-r'].map(cls=>(
       <svg key={cls} className={cls} viewBox="0 0 300 800" preserveAspectRatio="none" aria-hidden>
        {[18,42,66,90,114,138].map((x,i)=>(<path key={x} d={`M ${x} -10 L ${x} ${470+i*18} Q ${x} ${690+i*10} 310 810`} fill="none" stroke={i%3===0?'#8B3DFF':i%3===1?'#3B5BFF':'#FF3DA6'} strokeOpacity={0.34-i*0.035} strokeWidth="1.2"/>))}
        {[[42,210],[90,330],[18,430],[114,540],[66,620]].map(([cx,cy],i)=>(<circle key={i} cx={cx} cy={cy} r="3.2" fill={i%2?'#FF3DA6':'#8B3DFF'} fillOpacity="0.75"/>))}
       </svg>))}
      <svg className="fg-firstnet" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden>
       <ellipse cx="500" cy="350" rx="440" ry="308" fill="none" stroke="#8B3DFF" strokeOpacity="0.30" strokeWidth="1.4" strokeDasharray="6 7"/>
       <ellipse cx="500" cy="350" rx="368" ry="248" fill="none" stroke="#3B5BFF" strokeOpacity="0.20" strokeWidth="1.2" strokeDasharray="3 8"/>
       {[[500,42],[240,78],[760,78],[110,168],[890,168],[80,266],[920,266],[110,532],[890,532],[130,602],[870,602],[280,651],[720,651],[500,658]].map(([cx,cy],i)=>(<g key={i}><circle cx={cx} cy={cy} r="15" fill="none" stroke="#8B3DFF" strokeOpacity="0.32"/><circle cx={cx} cy={cy} r="3.6" fill={i%2?'#FF3DA6':'#22C3EE'} fillOpacity="0.85"/></g>))}
      </svg>
      {shots&&[['FEED_SHOT',{left:'2%',top:'4%',transform:'rotate(-5deg)'}],['EXPLORE_WIN_SHOT',{right:'2%',top:'3%',transform:'rotate(5deg)'}],['QUICK_SHOT',{left:'3%',bottom:'-10%',transform:'rotate(4deg)'}],['DEEP_SHOT',{right:'3%',bottom:'-10%',transform:'rotate(-4deg)'}]].map(([img,st])=>shots[img]&&<img key={img} className="fg-firstbg" src={shots[img]} alt="" aria-hidden loading="lazy" decoding="async" style={st}/>)}
      {/* Ring, outer: content types (gradient leaf shape). Inner/offset:
          categories (outline pills). Positions keep the heading copy zone
          (centre) completely clear on mobile and desktop. */}
      {[['Feed',{left:'50%',top:'6%'}],['Articles',{left:'24%',top:'11%'}],['Material',{left:'76%',top:'11%'}],['Posts',{left:'11%',top:'24%'}],['Explore',{left:'89%',top:'24%'}],['Quick Bites',{left:'14%',top:'86%'}],['Deep Bites',{left:'86%',top:'86%'}]].map(([label,st])=>(<span key={label} className="fg-firsttype" style={st}>{label}</span>))}
      {[['Biology',{left:'20%',top:'19%'}],['Politics',{left:'80%',top:'19%'}],['Tech',{left:'8%',top:'38%'}],['Podcast',{left:'88%',top:'38%'}],['Notes',{left:'11%',top:'74%'}],['PDF',{left:'89%',top:'74%'}],['Published Papers',{left:'28%',top:'91%'}],['Research Papers',{left:'72%',top:'91%'}]].map(([label,st])=>(<span key={label} className="fg-firstcat" style={st}>{label}</span>))}
      <div className="fg-firstcopy">
       <p className="fg-eyebrow" style={{margin:0}}>FocusGram</p>
       <h1 className="fg-h1" style={{marginTop:18}}>Not Just Social. <span style={GRADT}>Social with Focus.</span></h1>
       <p className="fg-body" style={{marginTop:20,maxWidth:600}}>One social app for your people, your videos and the material you want to keep.</p>
       <div style={{marginTop:28,display:'flex',gap:12,flexWrap:'wrap',justifyContent:'center'}}><a href="/explore" onClick={scrollBanner} className="fg-btn">Start exploring ↓</a><a href="#fg-try" className="fg-btn2">Try FocusGram</a></div>
      </div>
      <p className="fg-firstscroll" aria-hidden>Scroll ↓</p>
     </div>
     <div className="fg-herobanner" style={{opacity:1-bannerOut,visibility:bannerOut>=1?'hidden':'visible',pointerEvents:bannerOut>0.5||firstP<0.5?'none':'auto',transform:`translateY(${(1-firstP)*26-18*bannerOut}px)`}}>
      <div className="fg-herocopy">
       <p className="fg-eyebrow" style={{margin:0}}>For everyone, everywhere</p>
       <h2 className="fg-h1" style={{marginTop:16}}>Open your phone for people. <span style={GRADT}>Stay for what matters.</span></h2>
       <p className="fg-body" style={{marginTop:16}}>Posts from people you follow, videos worth your time, material worth keeping — a social app where the scroll points somewhere.</p>
       <div className="fg-herobtns" style={{marginTop:24,display:'flex',gap:14,flexWrap:'wrap'}}><a href="/register" className="fg-btn">Join FocusGram free</a><a href="#fg-try" className="fg-btn2">See what people share ↓</a></div>
      </div>
      <div className="fg-introcards" aria-hidden={false} style={{pointerEvents:'none'}}>
       <div className="fg-introcard fg-intro-0"><div className="fg-introcard-txt"><p className="fg-eyebrow" style={{margin:0}}>FEED</p><b>Posts from your people</b><span>Photos, thoughts and updates from people you follow.</span></div><div className="fg-introcard-img" aria-hidden>{shots?.FEED_SHOT&&<img src={shots.FEED_SHOT} alt="" loading="lazy" decoding="async"/>}</div></div>
       {/* One separate full-height vertical Explore card: Quick Bites and
           Deep Bites both live inside Explore, arranged as two clearly
           separate panels (Quick top, Deep bottom) inside this one card. */}
       <div className="fg-introcard fg-intro-1"><div className="fg-introcard-txt fg-explore-txt"><p className="fg-eyebrow" style={{margin:0}}>EXPLORE</p><b>Find what interests you</b><span>Topics, people and ideas beyond your circle.</span>
        <div className="fg-bitepanels">
         <div className="fg-bitepanel"><div className="fg-bitepanel-txt"><p className="fg-eyebrow" style={{margin:0}}>QUICK BITES</p><b>One idea, one short video</b><span>Sharp thoughts in the time of a short break.</span></div><div className="fg-bitepanel-img" aria-hidden>{shots?.QUICK_SHOT&&<img src={shots.QUICK_SHOT} alt="" loading="lazy" decoding="async"/>}</div></div>
         <div className="fg-bitepanel"><div className="fg-bitepanel-txt"><p className="fg-eyebrow" style={{margin:0}}>DEEP BITES</p><b>Full topics, full depth</b><span>Longer videos when a summary is not enough.</span></div><div className="fg-bitepanel-img" aria-hidden>{shots?.DEEP_SHOT&&<img src={shots.DEEP_SHOT} alt="" loading="lazy" decoding="async"/>}</div></div>
        </div></div></div>
       {/* Material gets the same outlined panel treatment as Quick/Deep
           Bites, with its own Material screenshot inside the outline. */}
       <div className="fg-introcard fg-intro-2"><div className="fg-bitepanel fg-materialpanel"><div className="fg-bitepanel-txt"><p className="fg-eyebrow" style={{margin:0}}><i>EXPLORE · </i>MATERIAL</p><b>Papers worth keeping</b><span>Research papers and PDFs, filed by topic.</span></div><div className="fg-bitepanel-img" aria-hidden>{shots?.NOTES_SHOT&&<img src={shots.NOTES_SHOT} alt="" loading="lazy" decoding="async"/>}</div></div></div>
       <div className="fg-introcard fg-intro-3"><div className="fg-introcard-txt"><p className="fg-eyebrow" style={{margin:0}}>NETWORK</p><b>Your circle, here</b><span>Messages and a network that shares your interests.</span></div><div className="fg-introcard-img" aria-hidden>{shots?.NETWORK_WIN_SHOT&&<img src={shots.NETWORK_WIN_SHOT} alt="" loading="lazy" decoding="async"/>}</div></div>
      </div>
      <div className="fg-keepscroll" style={{marginTop:16,width:'min(420px,100%)'}} aria-hidden>
       <p style={{fontFamily:MONO,fontSize:12,letterSpacing:'.14em',textTransform:'uppercase',color:PURPLE,margin:'0 0 10px',textAlign:'center'}}>{firstP<1?'Keep scrolling — Start exploring ↓':'Keep scrolling — Try FocusGram rendering ↓'}</p>
       <div style={{height:6,borderRadius:99,background:'#EFE9F8',position:'relative'}}><div style={{position:'absolute',left:0,top:0,bottom:0,width:`${firstP*100}%`,background:GRAD,borderRadius:99}}/></div>
      </div>
     </div>
    </div>
   </div>
  </div>
 </section>);
}

/* Feed screenshot scroll — after the Try FocusGram rendering section.
   Intro + full Feed starting screen, then the long screenshot scrolls. */
function FeedScroll(){
 const wrapRef=useRef(null);const introRef=useRef(null);const [introH,setIntroH]=useState(122);const [prog,setProg]=useState(0);const [phase,setPhase]=useState('before');const [pinned,setPinned]=useState(true);
 useEffect(()=>{if(!introRef.current||typeof ResizeObserver==='undefined')return;const ro=new ResizeObserver(()=>{if(introRef.current)setIntroH(introRef.current.offsetHeight);});ro.observe(introRef.current);return()=>ro.disconnect();},[]);
 useEffect(()=>{const mq=window.matchMedia('(prefers-reduced-motion: no-preference)');
  const update=()=>{setPinned(mq.matches);if(!wrapRef.current)return;const r=wrapRef.current.getBoundingClientRect();const total=Math.max(1,r.height-window.innerHeight);
   setProg(Math.min(1,Math.max(0,(64-r.top)/total)));
   setPhase(r.top>64?'before':(r.bottom<window.innerHeight?'after':'during'));};
  update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
  return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};},[]);
 const seg=(a,b)=>pinned?Math.min(1,Math.max(0,(prog-a)/(b-a))):1;
 const introIn=seg(0.04,0.18);
 const fullP=seg(0.34,0.48);
 const introP=introIn*(1-fullP);
 const feedP=seg(0.60,1);
 const panelStyle=!pinned?{position:'relative',height:'calc(100vh - 64px)',overflow:'hidden',background:PAPER}:phase==='during'
  ?{position:'fixed',top:64*(1-fullP),left:0,right:0,height:`calc(100vh - ${64*(1-fullP)}px)`,zIndex:5,background:`rgba(255,251,244,${1-feedP*0.88})`,overflow:'hidden',opacity:feedP<0.92?1:Math.max(0,1-(feedP-0.92)/0.08)}
  :{position:'absolute',left:0,right:0,height:'calc(100vh - 64px)',overflow:'hidden',background:PAPER,...(phase==='before'?{top:0}:{bottom:0})};
 return(<section className="fg-frame fg-gridbg" style={{background:PAPER,position:'relative',zIndex:2}}>
  <div ref={wrapRef} id="fg-feed-scroll" style={{height:pinned?'320vh':'auto',position:'relative'}}>
   <div style={{...panelStyle,'--fg-lock':introP,'--fg-intro-h':introH+'px'}}>
    <div className="fg-heropanel">
     <div ref={introRef} className="fg-feedintro" aria-hidden={introP<0.5} style={{opacity:introP,visibility:introP<=0?'hidden':'visible'}}>
      <h2 className="fg-h2">Your feed, <span style={GRADT}>pointed at what matters.</span></h2>
      <p className="fg-feedintro-d" style={{marginTop:10,maxWidth:460}}>Posts, videos and material from people you follow and topics you care about — opening the app starts with direction, not distraction.</p>
     </div>
     <div className="fg-feedstage fg-feedstage-d" style={{'--fg-feed-p':feedP,opacity:introIn,transform:`translateY(${(1-introIn)*18}vh)`}}>
      <div className="fg-feedphone" style={{'--fg-feed-p':feedP}}>
       <img src={LONG_FEED_SHOT} loading="lazy" fetchPriority="low" decoding="async" alt="FocusGram Feed — real long app screenshot, scrolling as you scroll the page"/>
      </div>
     </div>
    </div>
   </div>
  </div>
  <div style={{overflow:'hidden',borderTop:`1px solid ${LINE}`,background:'#fff'}} aria-label="FocusGram features">
   <div className="fg-marquee-track">
    {[0,1].map(copy=>(<div key={copy} aria-hidden={copy===1} style={{display:'flex'}}>{['POSTS','QUICK BITES','DEEP BITES','MATERIAL','ARTICLES','PEOPLE','SEARCH','YOUR INTERESTS'].map(x=>(<div key={x} style={{padding:'20px 40px',borderLeft:`1px solid ${LINE}`,fontFamily:MONO,fontSize:12,letterSpacing:'.14em',whiteSpace:'nowrap'}}>{x}&nbsp;&nbsp;<span style={GRADT}>●</span></div>))}</div>))}
   </div>
  </div>
 </section>);
}
/* Opt-in live demo (founder 2026-12-25): rendering never starts on its
   own. The user chooses Try FocusGram first; only then the real website
   pages render inside the phone — Feed first, then Explore with Quick
   Bites, Deep Bites, Material, Articles and Network. One page at a
   time, so the demo stays light. */
const TRY_TABS=[
 ['Feed','/feed','Posts from your people — the first screen you land on.'],
 ['Explore','/explore','Find topics, people and ideas beyond your circle.'],
 ['Quick Bites','/shorts','One idea, one short video.'],
 ['Deep Bites','/videos','Full topics, at full depth.'],
 ['Material','/notes','Research papers, PDFs and long material, filed by topic.'],
 ['Articles','/articles','Read it properly, step by step.'],
 ['Network','/network','Your people, on the same path.'],
];
function TryDemo(){
 /* Chips in order, Feed first; demo starts on Explore. Feed, Network
    and + need a logged-in user: wallet-style login popup over the
    live page, original bottom nav always visible. Visited pages stay
    mounted so switching back is instant; Deep Bites preloads in the
    background once the demo opens. */
 const [open,setOpen]=useState(false);const [tab,setTab]=useState(1);
 const [popup,setPopup]=useState(null);const [visited,setVisited]=useState([1]);
 const [loaded,setLoaded]=useState([]);
 const tabRef=useRef(1);const switchedRef=useRef(new Set());
 useEffect(()=>{tabRef.current=tab},[tab]);
 const [label]=TRY_TABS[tab];
 /* Deep Bites preloads only after Explore has loaded, so it never
    steals bandwidth from the first live page. */
 useEffect(()=>{if(!open||!loaded.includes(1))return;const t=setTimeout(()=>setVisited(v=>v.includes(3)?v:[...v,3]),600);return()=>clearTimeout(t)},[open,loaded]);
 /* Warm the Explore document on intent (hover/touch/focus on the Try
    button) so the popup's first live page starts faster. */
 const warm=()=>{if(document.querySelector('link[data-fg-warm]'))return;
  const l=document.createElement('link');l.rel='prefetch';l.href='/explore';l.dataset.fgWarm='1';document.head.appendChild(l);};
 /* Popup window: lock page scroll while the demo popup is open. */
 useEffect(()=>{if(!open)return;const prev=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=prev}},[open]);
 /* Content finished -> switch before the footer (founder 2026-12-25):
    scrolling near the end of the live page moves to the next section;
    Deep Bites finished goes to Quick Bites. Once per section. */
 const NEXT_TAB={1:2,2:3,3:2,4:5,5:1};
 const onFrameLoad=(i,e)=>{setLoaded(v=>v.includes(i)?v:[...v,i]);
  try{const w=e.currentTarget.contentWindow;if(!w||w.__fgScrollHook)return;w.__fgScrollHook=true;
   w.addEventListener('scroll',()=>{if(tabRef.current!==i||switchedRef.current.has(i))return;
    const d=w.document.documentElement;const total=Math.max(d.scrollHeight,w.document.body?w.document.body.scrollHeight:0);
    if(total>w.innerHeight*1.5&&w.scrollY+w.innerHeight>=total-1000){switchedRef.current.add(i);const n=NEXT_TAB[i];if(n!==undefined)pick(n)}},{passive:true});
  }catch(_){}};
 const pick=i=>{const l=TRY_TABS[i][0];if(l==='Feed'||l==='Network'){setPopup(l);return}setPopup(null);setTab(i);setVisited(v=>v.includes(i)?v:[...v,i])};
 const nav=[['HOME',0],['EXPLORE',1],['+',-1],['NETWORK',6],['PROFILE',-2]];
 return(<section id="fg-try" className="fg-frame fg-gridbg fg-trydemo" style={{background:PAPER,borderTop:`1px solid ${LINE}`,scrollMarginTop:64}}>
  <a href="#fg-windows" className="fg-btn2 fg-tryskip">Skip</a>
  <div className="fg-trygrid">
   <div>
    <h2 className="fg-h2" style={{maxWidth:760,fontSize:'clamp(52px,7vw,88px)'}}><span style={GRADT}>Try FocusGram</span></h2>
    <p style={{marginTop:32}}><button type="button" className="fg-btn" style={{cursor:'pointer',fontSize:18,height:56,padding:'0 34px'}} onClick={()=>setOpen(true)} onPointerEnter={warm} onTouchStart={warm} onFocus={warm}>Try FocusGram</button></p>
   </div>
  </div>
  {open&&<div className="fg-trypopup" role="dialog" aria-modal="true" aria-label="Try FocusGram live demo">
   <div className="fg-trypophead">
    <div className="fg-trytabs" role="tablist" aria-label="Try FocusGram demo">
     {TRY_TABS.map(([l],i)=>(<button key={l} type="button" role="tab" aria-current={i===tab&&!popup} aria-selected={i===tab} onClick={()=>pick(i)}>{l}</button>))}
    </div>
    <a href="#fg-windows" className="fg-btn2 fg-trypopskip" onClick={()=>setOpen(false)}>Skip</a>
   </div>
   <div className="fg-tryphone">
    <div className="fg-tryloading" data-done={loaded.includes(tab)} role="status" aria-label="Loading live demo">
     <img className="fg-loader-icon" src="/focusgram_logo.webp" alt="" width={96} height={96}/>
     <div className="fg-dots" aria-hidden><i/><i/><i/></div>
     <p style={{margin:0,fontFamily:MONO,fontSize:12,letterSpacing:'.16em',textTransform:'uppercase',color:'#7A6AA0'}}>Loading {label}…</p>
    </div>
    {TRY_TABS.map(([l,src],i)=>visited.includes(i)&&l!=='Feed'&&l!=='Network'
     ?<iframe key={src} src={src} title={`FocusGram ${l} — live demo`} loading="eager" onLoad={e=>onFrameLoad(i,e)} style={{display:i===tab?'block':'none'}}/>
     :null)}
    {popup&&<div className="fg-tryauth" role="dialog" aria-label={popup==='+'?'Login to create on FocusGram':`Login to explore ${popup}`}>
      <img src="/focusgram_logo.webp" alt="FocusGram" className="fg-tryauth-icon"/>
      <div className="fg-tryauth-sheet">
       <p style={{fontSize:24,fontWeight:700,letterSpacing:'-.02em',margin:0}}>{popup==='+'?'Login to create on FocusGram':`Login to explore ${popup}`}</p>
       <p style={{margin:'26px 0 0',display:'flex',gap:12,justifyContent:'center',flexWrap:'wrap'}}><a href="/login" className="fg-btn">Login</a><a href="/register" className="fg-btn2">Sign up</a></p>
       <p style={{margin:'14px 0 0'}}><button type="button" onClick={()=>setPopup(null)} style={{border:0,background:'none',cursor:'pointer',fontSize:14,fontWeight:600,color:'#6B7280'}}>Continue exploring</button></p>
      </div>
     </div>}
    <nav className="fg-trybottomnav" aria-label="FocusGram">
     {nav.map(([n,i])=>(<button key={n} type="button" className={n==='+'?'fg-tryplus':''} aria-current={i===tab&&!popup} aria-label={n==='+'?'Create':n} onClick={()=>i===-1?setPopup('+'):i===-2?setPopup('Profile'):pick(i)}>{n}</button>))}
    </nav>
   </div>
  </div>}
 </section>);
}

const WINDOWS=[
 {id:'explore',k:'Explore',nav:'explore',img:'EXPLORE_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Explore — real app screen, Videos tab',t:'Explore begins.',d:'The Feed ends and Explore begins — Posts, Quick Bites, Deep Bites, Material and Articles in one place — discovered by interest, not by noise.',h:'/explore',cta:'Explore now'},
 {id:'quick',k:'Quick Bites',nav:'explore',img:'QUICK_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Quick Bites — real app screen',t:'One concept. One short video.',d:'Quick Bites say a single idea completely — a sharp thought, a skill, a story, in the time of a short break.',h:'/shorts',cta:'Watch Quick Bites'},
 {id:'deep',k:'Deep Bites',nav:'explore',img:'DEEP_WIN_SHOT',crop:3.4,start:0.45,alt:'FocusGram Deep Bites videos — real app screen',t:'Full topics, at full depth.',d:'Deep Bites are longer videos for topics that cannot be rushed, skimmed or understood from a summary alone.',h:'/videos',cta:'Watch Deep Bites'},
 {id:'notes',k:'Material',nav:'explore',img:'NOTES_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Material — real app screen',t:'Material, filed where you find it.',d:'Research papers, PDFs and long material shared by people, organised by topic — searchable and ready when you need it.',h:'/notes',cta:'Browse Material'},
 {id:'articles',k:'Articles',nav:'explore',img:'ARTICLES_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Articles — real app screen',t:'Read it properly, step by step.',d:'Articles explain a topic in order — definitions, examples and reasoning — not just the final answer.',h:'/articles',cta:'Read Articles'},
 {id:'network',k:'Network',nav:'network',img:'NETWORK_WIN_SHOT',crop:3.4,start:0,alt:'FocusGram Network and Messages — real app screen',t:'Your people, on the same path.',d:'Messages and a network of people who share your interests — conversations, material and plans without leaving FocusGram.',h:'/network',cta:'Meet your network'},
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
 const wrapRef=useRef(null);const [prog,setProg]=useState(0);const [phase,setPhase]=useState('before');const [pinned,setPinned]=useState(true);const [near,setNear]=useState(false);
 const N=WINDOWS.length;
 useEffect(()=>{const mq=window.matchMedia('(prefers-reduced-motion: no-preference)');
  const update=()=>{setPinned(mq.matches);if(!wrapRef.current)return;const r=wrapRef.current.getBoundingClientRect();const total=Math.max(1,r.height-window.innerHeight);
   setProg(Math.min(1,Math.max(0,(64-r.top)/total)));
   setPhase(r.top>64?'before':(r.bottom<window.innerHeight?'after':'during'));
   setNear(r.top<=window.innerHeight*1.3&&r.bottom>=window.innerHeight);};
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
 useEffect(()=>{const box=chipsRef.current;if(!box)return;const chip=box.children[dispSeg+1];if(!chip)return;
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
  <div className="fg-sechead" style={{padding:'72px 64px 8px'}}>
   <p className="fg-eyebrow">Your feed, pointed at what matters.</p>
   <h2 className="fg-h2" style={{marginTop:16,maxWidth:760}}>The Feed ends. <span style={GRADT}>Explore begins.</span></h2>
   <div className="fg-wintabs" aria-label="Explore content">
    <a href="/explore">Posts</a><a href="/shorts">Quick Bites</a><a href="/videos">Deep Bites</a><a href="/notes">Material</a><a href="/articles">Articles</a>
   </div>
  </div>
  {WINDOWS.map((w,i)=>(<div key={w.id} id={'fg-win-'+w.id} className="fg-hero" style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',alignItems:'center',borderTop:i?`1px solid ${LINE}`:'none'}}>
   <div className="fg-sechead" style={{gridColumn:'1 / span 7',padding:'72px 64px'}}>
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
 const panelStyle=phase==='during'||near
  ?{position:'fixed',top:0,left:0,right:0,height:'100vh',zIndex:6,background:'#fff',overflow:'hidden',opacity:1}
  :phase==='before'
  ?{position:'fixed',top:0,left:0,right:0,height:'100vh',zIndex:1,overflow:'hidden',background:'#fff',opacity:0,visibility:'hidden',pointerEvents:'none'}
  :{position:'absolute',left:0,right:0,height:'100vh',overflow:'hidden',background:'#fff',bottom:0};
 return(<section id="fg-windows" className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div ref={wrapRef} style={{height:`${N*182}vh`,position:'relative'}}>
   {WINDOWS.map(w=>(<span key={w.id} id={'fg-win-'+w.id} aria-hidden/>))}
   <div style={{...panelStyle,'--fg-lock':lockP}}>
    <div className="fg-hero" style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',height:'100%',maxWidth:1440,margin:'0 auto'}}>
     <div className="fg-herotext fg-wintext" style={{gridColumn:'1 / span 6',padding:'24px 48px 32px 64px',display:'flex',flexDirection:'column',justifyContent:'flex-start',minWidth:0}}>
      {/* Combined in one section (founder 2026-12-25): Feed line, Explore
          line, and Posts / Quick / Deep / Material / Articles pills. */}
      <div className="fg-winhead">
       <p className="fg-eyebrow">Your feed, pointed at what matters.</p>
       <h2 className="fg-h2">The Feed ends. <span style={GRADT}>Explore begins.</span></h2>
      </div>
      <p className="fg-body" style={{marginTop:0,maxWidth:560,fontSize:16}}>{win.d}</p>
      <div ref={chipsRef} className="fg-wintabs" role="tablist" aria-label="App windows">
       <a href="/explore">Posts</a>
       {WINDOWS.map((w,i)=>(<button key={w.id} role="tab" aria-current={i===dispSeg} onClick={()=>goTo(i)}>{w.k}</button>))}
      </div>
      <p style={{marginTop:10}}><a href={win.h} className="fg-btn" style={{height:42,padding:'0 20px',fontSize:14,borderRadius:99}}>{win.cta}</a></p>
      <div className="fg-winprog" style={{marginTop:8,maxWidth:420}} aria-hidden>
       <p style={{fontFamily:MONO,fontSize:10,letterSpacing:'.12em',textTransform:'uppercase',color:PURPLE,margin:'0 0 8px'}}>{dispSeg<N-1?`Keep scrolling — next, ${WINDOWS[dispSeg+1].k} ↓`:'Keep scrolling — more inside ↓'}</p>
       <div style={{height:6,borderRadius:99,background:'#EFE9F8',position:'relative'}}><div style={{position:'absolute',left:0,top:0,bottom:0,width:`${prog*100}%`,background:GRAD,borderRadius:99}}/></div>
      </div>
     </div>
     <div className="fg-feedstage fg-winstage" style={{gridColumn:'7 / span 6',display:'flex',alignItems:'stretch',justifyContent:'center',padding:0,minHeight:0,'--fg-feed-p':dispLocal}}>
      <div className="fg-winphone" style={{'--fg-win-p':dispLocal,transform:`translateY(${seg===0&&holding?(1-local/HOLD)*5:0}vh)`}}>
       {WINDOWS.map((w,i)=>{
        const p=i===dispSeg?dispLocal:(i<dispSeg?1:0);
        const q=w.start+(1-w.start)*p;
        return(<img key={w.id} className="fg-winimg" src={shots?.[w.img]} alt={i===dispSeg?w.alt:''} aria-hidden={i!==dispSeg} loading="lazy" decoding="async"
         style={{opacity:i===dispSeg?1:0,transition:'opacity .3s ease',transform:`translateY(calc(-${w.crop}% - ${q} * (${100-w.crop}% - var(--fg-phone-h))))`}}/>);})}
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
  <div className="fg-sechead fg-splithead" style={{padding:'96px 64px 48px',maxWidth:1280,margin:'0 auto'}}><div><p className="fg-eyebrow">Inside the app</p>
  <h2 className="fg-h2" style={{marginTop:24,maxWidth:760}}>What you see when you open FocusGram</h2></div>
  <p className="fg-body" style={{maxWidth:520}}>These are real screens from the app — not designs. You start on the Feed, open Material for a topic, and watch Quick Bites one idea at a time.</p></div>
  <div className="fg-cards" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:22,maxWidth:1280,margin:'0 auto',padding:'0 64px 96px'}}>
   {BENEFITS.map((b,i)=>(<article key={b.k} className="fg-card" style={{border:`1px solid ${LINE}`,borderRadius:22,background:'#fff',overflow:'hidden',display:'flex',flexDirection:'column',minHeight:400}}>
    <div style={{height:220,overflow:'hidden',background:PAPER,borderBottom:`1px solid ${LINE}`}}><img src={shots?.[b.img]} alt={b.alt} loading="lazy" decoding="async" style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:'top',display:'block'}}/></div>
    <div className="fg-mpad" style={{padding:28}}><p className="fg-eyebrow" style={GRADT}>{b.k}</p>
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
  {img:'FEED_SHOT',alt:'FocusGram Feed — real app screen',k:'FEED',def:'Your feed, pointed at what matters.',job:'Shows posts, videos and material from people you follow and topics you care about — so opening the app starts with direction, not distraction.',who:'For everyone, every day — the first screen after you sign up.',h:'/feed',cta:'Open Feed'},
  {img:'DEEP_SHOT',alt:'FocusGram Explore — real app screen',k:'EXPLORE',def:'Find any topic, person or idea in seconds.',job:'Search and browse Deep Bites, Quick Bites, material and articles by topic — discovery by interest, not by noise.',who:'For when you know what you are looking for and want it now.',h:'/explore',cta:'Explore now'},
  {img:'QUICK_SHOT',alt:'FocusGram Quick Bites — real app screen',k:'QUICK BITES',def:'One concept, taught in one short video.',job:'Short vertical videos that each say a single idea completely — in the time of a break.',who:'For short breaks, bus rides and curious moments.',h:'/shorts',cta:'Watch Quick Bites'},
  {img:'DEEP_SHOT',alt:'FocusGram Deep Bites — real app screen',k:'DEEP BITES',def:'Full topics, at full depth.',job:'Longer videos with chapters, for topics that cannot be rushed, skimmed or understood from a summary alone.',who:'For deep topics, new fields and serious curiosity.',h:'/videos',cta:'Watch Deep Bites'},
  {img:'NOTES_SHOT',alt:'FocusGram Material — real app screen',k:'MATERIAL',def:'Papers and PDFs, filed where you can find them.',job:'Research papers and long material uploaded by people, organised by topic — searchable and ready offline.',who:'For research, work, study and sharing what you found.',h:'/notes',cta:'Browse Material'},
  {img:'ARTICLES_SHOT',alt:'FocusGram Articles — real app screen',k:'ARTICLES',def:'Step-by-step reading that builds real understanding.',job:'Long-form articles that explain a topic in order — definitions, examples and reasoning — not just the final answer.',who:'For when a video is too fast and you want to read it properly.',h:'/articles',cta:'Read Articles'},
  {img:'MESSAGES_SHOT',alt:'FocusGram Messages — real app screen',k:'MESSAGES / NETWORK',def:'Talk to your people, meet new ones.',job:'Direct messages and a network of people who share your interests — without leaving FocusGram.',who:'For conversations, questions, collaboration, staying in touch.',h:'/network',cta:'Meet your network'},
  {img:'FEED_SHOT',alt:'FocusGram community — real app screen',k:'COMMUNITY',def:'A circle that shares, improves and returns material.',job:'Your circle keeps knowledge moving: one person shares, the next improves it, everyone uses the better version.',who:'For friend groups, teams, communities and anyone tired of scrolling solo.',h:'/feed',cta:'Join the circle'},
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
 const items=[['01','Direction','The feed knows your interests','You came for your people and your topics. Recommendations and search pull toward those — not toward whatever keeps you scrolling longest.'],
 ['02','Library','Material that stays findable','Screenshots and chat forwards disappear. Here material is filed by topic, so finding it starts in seconds, not in a search through your gallery.'],
 ['03','Circle','People who share your interests','Your circle shares, improves and returns material. Social time stops feeling like time away from what matters.']];
 return(<section className="fg-frame fg-gridbg" style={{background:PAPER,borderTop:`1px solid ${LINE}`}}>
  <div className="fg-sechead" style={{padding:'96px 64px 48px'}}><p className="fg-eyebrow">The pain, named plainly</p>
  <h2 className="fg-h2" style={{marginTop:24,maxWidth:1000}}>You open the phone for one thing. Forty minutes later, the scroll decided.</h2>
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
 const items=[['Everyone','/explore','Posts and people, pointed somewhere','A feed of people you follow and topics you care about — social time that gives something back.'],
 ['Material','/notes','A library everyone keeps improving','Research papers, PDFs and long material by topic — save them, share them, find them in seconds.'],
 ['Deep dives','/videos','The long version, findable in seconds','Deep Bites and articles when a topic deserves depth, not a summary.'],
 ['Creators','/creator','Share what you know','Upload material, Quick Bites and articles through Creator Studio — early and basic today, described honestly, improving in the open.']];
 return(<section className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="fg-sechead" style={{padding:'96px 64px 48px'}}><p className="fg-eyebrow">Built for everyone</p>
  <h2 className="fg-h2" style={{marginTop:24,maxWidth:900}}>Same direction, whoever you are.</h2></div>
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
        <img src={shots?.[s.img]} alt={`FocusGram app screen — ${s.k}`} loading="lazy" decoding="async" style={{position:'absolute',right:0,top:0,height:'100%',width:'58%',objectFit:'cover',objectPosition:'top',display:'block'}}/>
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
 const items=[[5,'ways to share in one app — posts, Quick Bites, Deep Bites, material, articles'],[3,'honest paths to one paper — search, your interests, your people'],[6,'steps knowledge moves — share to give back'],[1,'direction everything points at — yours']];
 return(<section className="fg-frame fg-gridbg" style={{background:'#fff',borderTop:`1px solid ${LINE}`}}>
  <div className="fg-stats" style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)'}}>
   {items.map(([n,d],i)=>(<div key={n+d} className="fg-mpad" style={{padding:'56px 32px',borderLeft:i?`1px solid ${LINE}`:'none'}}>
    <p style={{fontSize:72,fontWeight:600,letterSpacing:'-.03em',margin:0,...GRADT}}><Counter to={n}/></p>
    <p style={{fontSize:16,lineHeight:1.6,color:'#222',marginTop:16}}>{d}</p></div>))}
  </div>
 </section>);
}
function Compare(){
 const rows=[['You open the app for one thing','You open it for one thing — and that is what you see'],['Papers sit in chats, screenshots and drawers','Material lives in one library, filed by topic'],['The scroll decides the next hour','Your interests decide what comes next'],['Social time feels like time away','Your people and your interests are the fun']];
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
 const goals=[['People','Your next scroll can start with your people.'],['Material','Your next scroll can open the library everyone built.'],['Ideas','Your next scroll can finish a thought, not start a new distraction.'],['Creating','Your next scroll can share what you just made.']];
 const [goal,setGoal]=useState(0);
 return(<section style={{background:'linear-gradient(120deg,#123A8F,#3B5BFF 30%,#8B3DFF 65%,#FF3DA6)',color:'#fff'}}>
  <div className="fg-frame fg-mpad" style={{borderLeft:'1px solid rgba(255,255,255,.25)',borderRight:'1px solid rgba(255,255,255,.25)',padding:'120px 64px'}}>
   <p className="fg-eyebrow" style={{color:'#E9D5FF'}}>Start today — pick your direction</p>
   <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:32}} role="group" aria-label="Choose your goal">
    {goals.map(([g],i)=>(<button key={g} className="fg-chip" aria-pressed={goal===i} onClick={()=>setGoal(i)}>{g}</button>))}
   </div>
   <h2 className="fg-h2" style={{marginTop:36,maxWidth:900}}>{goals[goal][1]}</h2>
   <p style={{fontSize:19,lineHeight:1.65,maxWidth:620,marginTop:28}}>Join people building one library of material, ideas and momentum — together.</p>
   <a href="/register" style={{marginTop:44,display:'inline-flex',alignItems:'center',height:60,padding:'0 36px',background:'#fff',color:'#6D28D9',borderRadius:16,fontWeight:700,fontFamily:MONO,fontSize:13,letterSpacing:'.12em',textTransform:'uppercase',whiteSpace:'nowrap'}}>Join FocusGram free</a>
  </div>
 </section>);
}
function Footer(){
 const cols=[
  ['Product',[['Feed','/feed'],['Explore','/explore'],['Quick Bites','/shorts'],['Deep Bites','/videos'],['Material','/notes'],['Articles','/articles']]],
  ['Explore',[['Material library','/notes'],['Explore topics','/explore'],['Search','/search'],['Community','/network'],['FAQ','/faq']]],
  ['Create / Studio',[['Creator Studio','/creator'],['Share your notes','/register'],['Download the app','/download'],['Join FocusGram free','/register']]],
  ['Learn & Support',[['Help Centre','/help'],['FAQ','/faq'],['Contact support','/support'],['Download help','/download']]],
  ['Company',[['About FocusGram','/about'],['Instagram — @_focusgram','https://www.instagram.com/_focusgram'],['Creator Studio','/creator'],['Download','/download']]],
  ['Legal',[['Legal hub','/legal'],['Terms','/terms'],['Privacy','/privacy'],['Cookie policy','/cookie-policy'],['Copyright','/copyright-policy'],['Grievance Officer','/legal/grievance-officer']]],
 ];
 const [open,setOpen]=useState(0);
 return(<footer style={{background:'#fff'}}>
  <div className="fg-frame fg-gridbg" style={{backgroundColor:'#fff'}}>
   <div className="fg-footer-top" style={{display:'grid',gridTemplateColumns:'1.2fr 1fr',borderBottom:`1px solid ${LINE}`}}>
    <div className="fg-mpad" style={{padding:'64px 48px'}}><Wordmark/>
     <p style={{fontSize:16,lineHeight:1.65,color:'#333',maxWidth:380,marginTop:20}}>Not Just Social. Social with Focus. Built for everyone who came to grow — posts, material and people pointing the same way.</p>
     <p style={{marginTop:24,display:'flex',gap:12,flexWrap:'wrap'}}>
      <a href="https://www.instagram.com/_focusgram" style={{display:'inline-flex',alignItems:'center',height:44,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:99,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',background:'#fff'}}>Instagram — @_focusgram</a>
      <a href="/download" style={{display:'inline-flex',alignItems:'center',height:44,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:99,fontFamily:MONO,fontSize:12,letterSpacing:'.12em',textTransform:'uppercase',background:'#fff'}}>Get the app</a>
     </p></div>
    <div className="fg-mpad" style={{padding:'64px 48px',borderLeft:`1px solid ${LINE}`}}>
     <p className="fg-eyebrow">Start today</p>
     <p style={{fontSize:24,fontWeight:600,letterSpacing:'-.02em',margin:'16px 0 0'}}>Your next scroll can point somewhere.</p>
     <form action="/register" method="get" style={{display:'flex',gap:10,marginTop:24,flexWrap:'wrap'}}>
      <input type="email" name="email" placeholder="Your email" aria-label="Your email" style={{flex:'1 1 220px',height:54,padding:'0 20px',border:`1px solid ${LINE}`,borderRadius:16,fontSize:16,background:'#fff',color:INK}}/>
      <button type="submit" className="fg-btn" style={{height:54,cursor:'pointer'}}>Join FocusGram free</button>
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
  <style>{CSS}</style><SiteLoader/><Nav/>
  <main><Hero/><TryDemo/><FeedScroll/><AppWindows/><Benefits/><AppSections/><Pillars/><KnowledgeFlow/><Compare/><Audience/><Stats/><Faq/><FinalCta/></main>
  <Footer/>
 </div>);
}
