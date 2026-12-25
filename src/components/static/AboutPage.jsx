'use client';
import { useEffect, useRef, useState } from 'react';
import { CareerShell, CareerSection } from '@/src/components/static/CareerPages';
import { SocialIconLink, socialLinksFor } from '@/src/components/static/SocialIcons';

// About (PR #96 preview only) — FocusGram's own take on the environment the
// founder liked: hairline grid, mono eyebrows, one deep stats block with a
// rotating 3D ring of real numbers. Customised to FocusGram identity after
// founder feedback (2026-12-25): gradient navy instead of royal blue, softer
// corners, orbit of the real app sections around the real logo instead of
// abstract rings, section names/copy in FocusGram's voice. No invented
// stats, years, partners or people: ring numbers are live API counts or
// counts of named product surfaces that exist today.

const INK = '#1F2430', LINE = '#E8E2F2';
const MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';
const GRAD = 'linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)';
const NAVY = 'radial-gradient(720px 420px at 12% -10%,rgba(34,195,238,.34),transparent 60%),radial-gradient(720px 460px at 92% 112%,rgba(255,61,166,.30),transparent 60%),radial-gradient(560px 380px at 55% 45%,rgba(139,61,255,.28),transparent 65%),linear-gradient(155deg,#131A4A,#1B1050 52%,#2A0A4A)';
const CSS = `
.ab-orbit{position:relative;height:440px}
.ab-orbit-ring{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;border:1px dashed rgba(109,40,217,.30)}
.ab-orbit-core{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:128px;height:128px;border-radius:36px;padding:4px;background:${GRAD};box-shadow:0 28px 64px rgba(59,91,255,.30)}
.ab-orbit-core img{width:100%;height:100%;border-radius:32px;display:block;object-fit:cover;background:#fff}
.ab-orbit-chip{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:7px;padding:9px 16px;border-radius:99px;background:#fff;border:1px solid ${LINE};font-family:${MONO};font-size:11.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${INK};box-shadow:0 12px 30px rgba(31,36,48,.10);white-space:nowrap}
.ab-orbit-chip i{width:8px;height:8px;border-radius:50%;background:${GRAD};flex:none}
.ab-mission{display:grid;grid-template-columns:.85fr 1.15fr;gap:52px;align-items:start}
.ab-moment{background:${NAVY};border-radius:30px;color:#fff;padding:40px 36px;position:relative;overflow:hidden}
.ab-moment::after{content:'';position:absolute;inset:0;background-image:linear-gradient(to right,rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.05) 1px,transparent 1px);background-size:72px 100%,100% 72px;pointer-events:none}
.ab-clock{font-family:${MONO};font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:#9FD8FF}
.ab-story-row{display:grid;grid-template-columns:190px 1fr;gap:32px;padding:36px 0;border-top:1px solid ${LINE}}
.ab-team{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;padding-bottom:76px}
.ab-team>*:nth-child(2){transform:translateY(44px)}
.ab-team>*:nth-child(3){transform:translateY(88px)}
.ab-tcard{border-radius:30px;background:linear-gradient(165deg,#fff 52%,#F6F0FF);border:1px solid ${LINE};padding:36px;min-height:340px;display:flex;flex-direction:column;position:relative;overflow:hidden}
.ab-tcard::before{content:'';position:absolute;top:0;left:0;right:0;height:5px;background:${GRAD}}
.ab-tcard{transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}
.ab-tcard:hover,.ab-tcard:focus-within{border-color:#C9B8F2;box-shadow:0 22px 48px rgba(139,61,255,.16)}
/* Whole card opens the expanded builder profile (stretched link);
   social icons sit above it and keep their own destination. */
.ab-tcard-link::after{content:'';position:absolute;inset:0;z-index:1;cursor:pointer}
.ab-tcard-link:focus-visible{outline:none}
.ab-tcard-socials{position:relative;z-index:2;display:grid;gap:8px;margin:0}
.ab-tcard-socials a{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border:1px solid ${LINE};border-radius:13px;background:#fff;color:#3B2A6B;transition:all .18s ease}
.ab-tcard-socials a:hover,.ab-tcard-socials a:focus-visible{background:${GRAD};border-color:transparent;color:#fff;transform:translateY(-2px);box-shadow:0 12px 24px rgba(139,61,255,.28);outline:none}
.ab-tphoto{width:118px;height:118px;border-radius:50%;padding:3px;background:${GRAD}}
.ab-tphoto img,.ab-tphoto span{display:flex;width:100%;height:100%;border-radius:50%;object-fit:cover;background:#EDE7FA;color:#6D28D9;align-items:center;justify-content:center;font-weight:800;font-size:34px}
.ab-cta{background:${NAVY};color:#fff;border-radius:36px;position:relative;overflow:hidden}
.ab-cta::after{content:'';position:absolute;inset:0;background-image:linear-gradient(to right,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.045) 1px,transparent 1px);background-size:96px 100%,100% 96px;pointer-events:none}
/* ---- 3D stats ring, FocusGram finish ---- */
.ab-stats{background:${NAVY};border-radius:36px;position:relative;overflow:hidden}
.ab-stats::after{content:'';position:absolute;inset:0;background-image:linear-gradient(to right,rgba(255,255,255,.055) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.04) 1px,transparent 1px);background-size:96px 100%,100% 96px;pointer-events:none}
.ab-ring-stage{position:relative;height:500px;perspective:1500px;perspective-origin:50% 42%;overflow:hidden;cursor:grab;touch-action:pan-y;z-index:1}
.ab-ring-stage:active{cursor:grabbing}
.ab-ring-floor{position:absolute;left:50%;bottom:44px;width:min(680px,86%);height:110px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,rgba(34,195,238,.34),rgba(139,61,255,.18) 55%,transparent 72%);filter:blur(10px)}
.ab-ring-rotor{position:absolute;left:50%;top:47%;width:0;height:0;transform-style:preserve-3d;will-change:transform}
.ab-stat-card{position:absolute;left:-104px;top:-82px;width:208px;height:164px;border-radius:24px;border:1.5px solid transparent;background:linear-gradient(160deg,rgba(255,255,255,.20),rgba(255,255,255,.07)) padding-box,linear-gradient(150deg,rgba(34,195,238,.95),rgba(59,91,255,.75) 38%,rgba(139,61,255,.85) 72%,rgba(255,61,166,.95)) border-box;backdrop-filter:blur(16px) saturate(160%);-webkit-backdrop-filter:blur(16px) saturate(160%);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -18px 34px rgba(11,8,48,.28),0 26px 54px rgba(4,2,32,.42);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px 18px;text-align:center;will-change:transform,opacity,filter}
.ab-stat-card::before{content:'';position:absolute;top:0;left:12%;right:12%;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent)}
.ab-stat-num{font-size:52px;font-weight:800;letter-spacing:-.035em;line-height:1;background:linear-gradient(92deg,#fff,#CDEBFF 55%,#FFD7F0);-webkit-background-clip:text;background-clip:text;color:transparent}
.ab-stat-label{font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:#DCE9FF;line-height:1.55}
.ab-core{position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);width:132px;height:132px;z-index:0}
.ab-core-halo{position:absolute;inset:-34px;border-radius:50%;background:conic-gradient(from 0deg,rgba(34,195,238,.0),rgba(34,195,238,.55),rgba(139,61,255,.0) 34%,rgba(255,61,166,.5),rgba(34,195,238,.0) 72%);filter:blur(14px);animation:ab-spin 14s linear infinite}
.ab-core-mark{position:absolute;inset:0;border-radius:38px;padding:4px;background:${GRAD};box-shadow:0 30px 70px rgba(4,2,32,.5),0 0 54px rgba(139,61,255,.45)}
.ab-core-mark img{width:100%;height:100%;border-radius:34px;display:block;object-fit:cover;background:#fff}
@keyframes ab-spin{to{transform:rotate(360deg)}}
@media(max-width:900px){.ab-mission{grid-template-columns:1fr}.ab-orbit{height:340px}.ab-orbit-core{width:104px;height:104px;border-radius:30px}.ab-orbit-chip{padding:7px 12px;font-size:10.5px}.ab-story-row{grid-template-columns:1fr;gap:10px}.ab-team{grid-template-columns:1fr;padding-bottom:8px}.ab-team>*{transform:none!important}.ab-ring-stage{height:430px}.ab-stat-card{width:164px;height:136px;left:-82px;top:-68px;border-radius:20px}.ab-stat-num{font-size:40px}.ab-core{width:104px;height:104px}.ab-moment{padding:32px 26px}}
@media(prefers-reduced-motion:reduce){.ab-core-halo{animation:none}}
`;

const ORBIT = [
  ['Feed', '50%', '4%'], ['Explore', '86%', '20%'], ['Quick Bites', '94%', '52%'],
  ['Deep Bites', '80%', '84%'], ['Material', '46%', '97%'], ['Articles', '12%', '82%'],
  ['Network', '5%', '44%'],
];

function StatsRing({ stats }) {
  const stageRef = useRef(null);
  const rotorRef = useRef(null);
  const cardRefs = useRef([]);
  const state = useRef({
    angle: 0, velocity: 0.14, dragging: false, lastX: 0, lastT: 0,
    visible: true, reduced: false, radius: 340,
  });

  useEffect(() => {
    const s = state.current;
    s.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; }, { threshold: 0.08 });
    if (stageRef.current) io.observe(stageRef.current);
    const measure = () => {
      const w = stageRef.current?.clientWidth || 900;
      s.radius = Math.max(168, Math.min(368, w * 0.375));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro && stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('resize', measure);

    let raf; let last = performance.now();
    const BASE = 0.14; // deg per 16.7ms frame at rest
    const tick = (now) => {
      const dt = Math.min(50, now - last); last = now;
      const step = dt / 16.7;
      if (s.visible && !s.dragging && !s.reduced) {
        // Inertia: fling velocity eases back to the calm base spin.
        s.velocity += (BASE - s.velocity) * Math.min(1, 0.028 * step);
        s.angle += s.velocity * step;
      }
      if (rotorRef.current) {
        rotorRef.current.style.transform = `rotateX(-9deg) rotateY(${s.angle}deg)`;
      }
      const n = stats.length;
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const a = ((s.angle + (360 / n) * i) * Math.PI) / 180;
        const depth = (Math.cos(a) + 1) / 2; // 1 = front, 0 = back
        const scale = 0.8 + depth * 0.28;
        el.style.transform = `rotateY(${(360 / n) * i}deg) translateZ(${s.radius}px) scale(${scale.toFixed(3)})`;
        el.style.opacity = (0.32 + depth * 0.68).toFixed(3);
        el.style.filter = depth > 0.72 ? 'none' : `blur(${((0.72 - depth) * 3.2).toFixed(2)}px) brightness(${(0.72 + depth * 0.28).toFixed(3)})`;
        el.style.zIndex = String(Math.round(depth * 100));
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [stats.length]);

  const xOf = (e) => e.clientX ?? e.touches?.[0]?.clientX ?? 0;
  const onDown = (e) => {
    const s = state.current;
    s.dragging = true; s.lastX = xOf(e); s.lastT = performance.now(); s.velocity = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const s = state.current; if (!s.dragging) return;
    const x = xOf(e); const now = performance.now();
    const dx = x - s.lastX;
    const dAngle = dx * 0.32;
    s.angle += dAngle;
    const dt = Math.max(1, now - s.lastT);
    // Track fling velocity in deg/frame, smoothed.
    s.velocity = s.velocity * 0.65 + (dAngle / (dt / 16.7)) * 0.35;
    s.lastX = x; s.lastT = now;
  };
  const onUp = () => {
    const s = state.current;
    s.dragging = false;
    s.velocity = Math.max(-3.2, Math.min(3.2, s.velocity || 0.14));
    if (Math.abs(s.velocity) < 0.05) s.velocity = 0.14;
  };

  return (
    <div ref={stageRef} className="ab-ring-stage" role="img"
      aria-label={`FocusGram in real numbers: ${stats.map((s) => `${s.value} ${s.label}`).join(', ')}. Drag sideways to rotate.`}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp}>
      <div className="ab-ring-floor" aria-hidden />
      <div className="ab-core" aria-hidden>
        <div className="ab-core-halo" />
        <div className="ab-core-mark"><img src="/focusgram_logo.webp" alt="" /></div>
      </div>
      <div ref={rotorRef} className="ab-ring-rotor" aria-hidden>
        {stats.map((s, i) => (
          <div key={s.label} ref={(el) => { cardRefs.current[i] = el; }} className="ab-stat-card">
            <span className="ab-stat-num">{s.value}</span>
            <span className="ab-stat-label">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const FALLBACK_TEAM = [{
  id: 'sayaji-kapse', name: 'Sayaji Kapse', role: 'Founder',
  avatar: 'https://res.cloudinary.com/dw5aqjqur/image/upload/v1779995620/cpa/avatars/hyonbsm8ojekkds5fk9l.png',
  socials: {},
}];
const initials = (name = '') => name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

export function AboutRedesignPage() {
  const [team, setTeam] = useState(FALLBACK_TEAM);
  const [contributors, setContributors] = useState(null);
  const [buildersCount, setBuildersCount] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/builders', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        const rows = (d?.builders || []).filter((b) => b?.name);
        if (alive && rows.length) { setTeam(rows); setBuildersCount(rows.length); }
      })
      .catch(() => {});
    fetch('/api/contributors', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        const rows = d?.contributors || d?.data || [];
        const total = d?.total ?? d?.count ?? (Array.isArray(rows) ? rows.length : null);
        if (alive && total) setContributors(total);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  // Only real numbers: live API counts when they load, plus counts of the
  // named product surfaces that actually exist in the app today.
  const stats = [
    ...(contributors ? [{ value: contributors, label: 'People sharing material' }] : []),
    ...(buildersCount ? [{ value: buildersCount, label: 'Builders behind FocusGram' }] : []),
    { value: 7, label: 'Sections, Feed to Network' },
    { value: 5, label: 'Ways to share, post to article' },
    { value: 2, label: 'App and web, same account' },
    { value: 1, label: 'Feed, pointed at your goal' },
  ];

  return (
    <CareerShell>
      <style>{CSS}</style>
      <section className="cg-gridbg cg-pad" style={{ padding: '72px 64px 56px', borderBottom: `1px solid ${LINE}`, overflow: 'hidden' }}>
        <div className="cg-hero">
          <div>
            <p className="cg-eyebrow">About FocusGram</p>
            <h1 className="cg-h1" style={{ marginTop: 16 }}>Giving the scroll a direction</h1>
            <p style={{ fontSize: 18, lineHeight: 1.6, maxWidth: 540, marginTop: 24 }}>
              FocusGram is a focused social media platform for everyone — posts, Quick Bites, Deep Bites, Material and Articles, with your people around what you are building toward.
            </p>
            <p style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
              <a className="cg-btn" href="/explore">See it in Explore</a>
              <a className="cg-btn-ghost" href="/builders">Who is building it</a>
            </p>
          </div>
          <div className="ab-orbit" aria-hidden>
            <div className="ab-orbit-ring" style={{ width: 380, height: 380 }} />
            <div className="ab-orbit-ring" style={{ width: 262, height: 262, borderStyle: 'solid', borderColor: 'rgba(109,40,217,.16)' }} />
            <div className="ab-orbit-core"><img src="/focusgram_logo.webp" alt="" /></div>
            {ORBIT.map(([label, left, top]) => (
              <span key={label} className="ab-orbit-chip" style={{ left, top }}><i />{label}</span>
            ))}
          </div>
        </div>
      </section>

      <CareerSection>
        <div className="ab-mission">
          <div className="ab-moment">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <p className="ab-clock" style={{ margin: 0 }}>9:41 PM · One quick check</p>
              <p style={{ fontSize: 30, fontWeight: 600, letterSpacing: '-.02em', lineHeight: 1.25, margin: '22px 0 0' }}>
                “Just five minutes.”
              </p>
              <p className="ab-clock" style={{ margin: '34px 0 0', color: '#FFB3DC' }}>10:21 PM · Still scrolling</p>
              <p style={{ fontSize: 16.5, lineHeight: 1.7, color: '#E4EBFF', margin: '18px 0 0' }}>
                The phone was opened for one thing. Forty minutes later, the scroll had decided — and the goal was still waiting where it was left.
              </p>
            </div>
          </div>
          <div>
            <p className="cg-eyebrow">Why we are building this</p>
            <h2 style={{ fontSize: 40, letterSpacing: '-.025em', lineHeight: 1.15, fontWeight: 600, margin: '16px 0 0' }}>
              The people were never the problem. The missing direction was.
            </h2>
            <div style={{ fontSize: 17, lineHeight: 1.75, color: '#333', maxWidth: 620, marginTop: 28, display: 'grid', gap: 18 }}>
              <p style={{ margin: 0 }}>Social apps are built to keep attention, not to aim it. Friends, videos and chat are the good part — what fills the hours between them is where the day quietly goes.</p>
              <p style={{ margin: 0 }}>FocusGram keeps the social part and changes what fills it: material worth keeping, short and deep videos that teach one thing well, articles that explain, and a feed arranged around your interests and your people.</p>
              <p style={{ margin: 0 }}>It is early, and it is being built in the open — small team, basic-stage studio and hiring, real content from real contributors.</p>
            </div>
          </div>
        </div>
      </CareerSection>

      <div className="cg-pad" style={{ padding: '0 64px' }}>
        <div className="ab-stats" style={{ padding: '84px 32px 40px' }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <p className="cg-eyebrow" style={{ textAlign: 'center', color: '#9FD8FF' }}>In real numbers</p>
            <h2 className="cg-h2" style={{ textAlign: 'center', margin: '14px 0 8px', color: '#fff' }}>Small numbers, honestly counted</h2>
            <p style={{ textAlign: 'center', color: '#C9D8FF', fontSize: 15, margin: 0 }}>No inflated counters — drag the ring, every number here is real.</p>
          </div>
          <StatsRing stats={stats} />
        </div>
      </div>

      <CareerSection>
        <p className="cg-eyebrow">How it is taking shape</p>
        <h2 className="cg-h2" style={{ margin: '12px 0 20px' }}>From a moment to a platform</h2>
        {[
          ['The moment', 'Attention without direction', 'Feeds full of everything except what you came for. The scroll wins, the goal waits.'],
          ['The idea', 'Social, with focus', 'Keep people, posts and chat — fill them with material, bites and articles that point somewhere.'],
          ['Building now', 'Feed, Explore, Material, Studio', 'Quick Bites and Deep Bites in Explore, research papers and long material in Material, Creator Studio at a basic stage and growing.'],
          ['Next', 'More contributors, better direction', 'More people sharing what helped them, and a feed that learns what your goal needs.'],
        ].map(([chip, title, body]) => (
          <div key={chip} className="ab-story-row">
            <p style={{ margin: 0 }}><span className="cg-eyebrow" style={{ display: 'inline-block', border: `1px solid ${LINE}`, borderRadius: 99, padding: '7px 14px', background: '#fff' }}>{chip}</span></p>
            <div>
              <h3 style={{ fontSize: 26, letterSpacing: '-.02em', margin: '0 0 8px', fontWeight: 600 }}>{title}</h3>
              <p style={{ fontSize: 16.5, lineHeight: 1.7, color: '#444', margin: 0, maxWidth: 680 }}>{body}</p>
            </div>
          </div>
        ))}
      </CareerSection>

      <CareerSection style={{ paddingTop: 8 }}>
        <p className="cg-eyebrow">The builders</p>
        <h2 className="cg-h2" style={{ margin: '12px 0 40px' }}>The people behind it</h2>
        <div className="ab-team">
          {team.slice(0, 3).map((b) => {
            const socials = socialLinksFor(b.socials);
            const profileId = b.id || b.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            return (
              <article key={b.id || b.name} className="ab-tcard">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                  <div className="ab-tphoto">
                    {b.avatar ? <img src={b.avatar} alt={b.name} /> : <span aria-hidden>{initials(b.name)}</span>}
                  </div>
                  {socials.length > 0 && (
                    <p className="ab-tcard-socials">
                      {socials.map((link) => (
                        <SocialIconLink key={link.kind} link={link} name={b.name} />
                      ))}
                    </p>
                  )}
                </div>
                <h3 style={{ fontSize: 30, letterSpacing: '-.02em', margin: '26px 0 8px', fontWeight: 600 }}>
                  <a className="ab-tcard-link" href={`/builders/${profileId}`} aria-label={`View ${b.name}'s full profile`} style={{ color: 'inherit', textDecoration: 'none' }}>{b.name}</a>
                </h3>
                <p aria-hidden="true" style={{ margin: 0, fontWeight: 700, color: '#6D28D9' }}>View profile →</p>
                <p style={{ marginTop: 'auto', paddingTop: 28 }}>
                  <span className="cg-eyebrow" style={{ display: 'block', marginBottom: 6 }}>{b.status || 'Core Team'}</span>
                  <span style={{ fontSize: 16, color: '#333' }}>{b.role}</span>
                </p>
              </article>
            );
          })}
        </div>
        <p style={{ marginTop: 8 }}><a href="/builders" style={{ fontWeight: 700, color: '#6D28D9' }}>All builders & team →</a></p>
      </CareerSection>

      <div className="cg-pad" style={{ padding: '0 64px 72px' }}>
        <div className="ab-cta" style={{ padding: '104px 32px 88px', textAlign: 'center' }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <p className="cg-eyebrow" style={{ color: '#9FD8FF', margin: 0 }}>Start where you are</p>
            <h2 style={{ fontSize: 'clamp(36px,6vw,64px)', letterSpacing: '-.03em', lineHeight: 1.08, fontWeight: 600, margin: '20px auto 0', maxWidth: 820 }}>
              Your next scroll can point somewhere.
            </h2>
            <p style={{ marginTop: 40, display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
              <a href="/register" style={{ background: GRAD, color: '#fff', fontWeight: 800, padding: '16px 34px', borderRadius: 16, boxShadow: '0 18px 42px rgba(139,61,255,.42)' }}>Get Started Free</a>
              <a href="/explore" style={{ border: '1px solid rgba(255,255,255,.55)', color: '#fff', fontWeight: 700, padding: '16px 34px', borderRadius: 16, background: 'rgba(255,255,255,.08)' }}>Explore FocusGram</a>
            </p>
          </div>
        </div>
      </div>
    </CareerShell>
  );
}
