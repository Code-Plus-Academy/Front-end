'use client';
import { useEffect, useRef, useState } from 'react';
import { CareerShell, CareerSection } from '@/src/components/static/CareerPages';

// About redesign (PR #96 preview only) — Polygon About environment softened
// for FocusGram: grid hero with abstract gradient rings, mission statement,
// full-bleed blue stats block with the auto-rotating 3D ring of frosted
// stat cards around a central gem (founder asked to keep it exactly like
// Polygon's; CSS 3D, drag to rotate, reduced-motion respected), story rows,
// real builders team, blue CTA. No invented stats, years, partners or
// people: ring numbers are live API counts or counts of real named product
// surfaces; story rows carry no fake dates.

const INK = '#1F2430', LINE = '#E8E2F2', BLUE = '#1D3FD1';
const MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';
const GRAD = 'linear-gradient(92deg,#22C3EE,#3B5BFF 38%,#8B3DFF 72%,#FF3DA6)';
const CSS = `
.ab-rings{position:relative;height:420px;overflow:hidden}
.ab-ring{position:absolute;border-radius:50%;border:26px solid transparent;background:linear-gradient(#FFFBF4,#FFFBF4) padding-box,${GRAD} border-box;opacity:.9}
.ab-mission{display:grid;grid-template-columns:.9fr 1.1fr;gap:48px;align-items:start}
.ab-story-row{display:grid;grid-template-columns:180px 1fr;gap:32px;padding:36px 0;border-top:1px solid ${LINE}}
.ab-team{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;padding-bottom:72px}
.ab-team>*:nth-child(2){transform:translateY(44px)}
.ab-team>*:nth-child(3){transform:translateY(88px)}
.ab-tcard{clip-path:polygon(38px 0,100% 0,100% calc(100% - 38px),calc(100% - 38px) 100%,0 100%,0 38px);background:linear-gradient(160deg,#fff 55%,#F6F0FF);border:1px solid ${LINE};padding:36px;min-height:340px;display:flex;flex-direction:column}
.ab-tphoto{width:118px;height:118px;border-radius:50%;padding:3px;background:${GRAD}}
.ab-tphoto img,.ab-tphoto span{display:flex;width:100%;height:100%;border-radius:50%;object-fit:cover;filter:grayscale(1);background:#EDE7FA;color:#6D28D9;align-items:center;justify-content:center;font-weight:800;font-size:34px}
.ab-blue-cta{background:linear-gradient(150deg,#2748E0,${BLUE} 55%,#17309E);color:#fff;clip-path:polygon(0 56px,18% 56px,18% 28px,38% 28px,38% 0,62% 0,62% 28px,82% 28px,82% 56px,100% 56px,100% 100%,0 100%)}
/* 3D stats ring */
.ab-ring-stage{position:relative;height:460px;perspective:1200px;overflow:hidden;cursor:grab;touch-action:pan-y}
.ab-ring-stage:active{cursor:grabbing}
.ab-ring-rotor{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;will-change:transform}
.ab-stat-card{position:absolute;left:-95px;top:-75px;width:190px;height:150px;border-radius:18px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.45);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:16px;text-align:center;backface-visibility:hidden}
.ab-stat-num{font-size:44px;font-weight:700;letter-spacing:-.03em;line-height:1}
.ab-stat-label{font-family:${MONO};font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#DCE6FF;line-height:1.5}
.ab-gem{position:absolute;left:50%;top:50%;width:110px;height:110px;transform:translate(-50%,-50%) rotate(45deg);background:conic-gradient(from 45deg,#22C3EE,#3B5BFF,#8B3DFF,#FF3DA6,#22C3EE);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);box-shadow:0 24px 60px rgba(0,0,0,.35)}
.ab-gem-core{position:absolute;left:50%;top:50%;width:52px;height:52px;transform:translate(-50%,-50%) rotate(45deg);background:rgba(255,255,255,.85);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
@media(max-width:900px){.ab-mission{grid-template-columns:1fr}.ab-rings{height:260px}.ab-story-row{grid-template-columns:1fr;gap:10px}.ab-team{grid-template-columns:1fr;padding-bottom:8px}.ab-team>*{transform:none!important}.ab-ring-stage{height:400px}.ab-stat-card{width:150px;height:124px;left:-75px;top:-62px}.ab-stat-num{font-size:34px}}
`;

function StatsRing({ stats }) {
  const stageRef = useRef(null);
  const rotorRef = useRef(null);
  const state = useRef({ angle: 0, dragging: false, lastX: 0, velocity: 0.12, visible: true, reduced: false });
  useEffect(() => {
    const s = state.current;
    s.reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; }, { threshold: 0.1 });
    if (stageRef.current) io.observe(stageRef.current);
    let raf;
    const tick = () => {
      if (s.visible && !s.dragging && !s.reduced) s.angle += s.velocity;
      if (rotorRef.current) rotorRef.current.style.transform = `rotateX(-8deg) rotateY(${s.angle}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);
  const onDown = (e) => { const s = state.current; s.dragging = true; s.lastX = e.clientX ?? e.touches?.[0]?.clientX ?? 0; };
  const onMove = (e) => {
    const s = state.current; if (!s.dragging) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX ?? s.lastX;
    s.angle += (x - s.lastX) * 0.35; s.lastX = x;
  };
  const onUp = () => { state.current.dragging = false; };
  const radius = typeof window !== 'undefined' && window.innerWidth < 700 ? 210 : 330;
  return (
    <div ref={stageRef} className="ab-ring-stage" role="img"
      aria-label={`FocusGram in numbers: ${stats.map((s) => `${s.value} ${s.label}`).join(', ')}. Drag sideways to rotate.`}
      onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
      onTouchStart={onDown} onTouchMove={onMove} onTouchEnd={onUp}>
      <div className="ab-gem" aria-hidden /><div className="ab-gem-core" aria-hidden />
      <div ref={rotorRef} className="ab-ring-rotor" aria-hidden>
        {stats.map((s, i) => (
          <div key={s.label} className="ab-stat-card"
            style={{ transform: `rotateY(${(360 / stats.length) * i}deg) translateZ(${radius}px)` }}>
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
    ...(contributors ? [{ value: contributors, label: 'Contributors sharing material' }] : []),
    ...(buildersCount ? [{ value: buildersCount, label: 'Builders on the team page' }] : []),
    { value: 7, label: 'App sections — Feed to Network' },
    { value: 5, label: 'Content types to share' },
    { value: 2, label: 'Platforms — app & web' },
    { value: 1, label: 'Feed, pointed at your goal' },
  ];

  return (
    <CareerShell>
      <style>{CSS}</style>
      <section className="cg-gridbg cg-pad" style={{ padding: '72px 64px 56px', borderBottom: `1px solid ${LINE}`, overflow: 'hidden' }}>
        <div className="cg-hero">
          <div>
            <p className="cg-eyebrow">Who we are</p>
            <h1 className="cg-h1" style={{ marginTop: 16 }}>Giving the scroll a direction</h1>
            <p style={{ fontSize: 18, lineHeight: 1.6, maxWidth: 540, marginTop: 24 }}>
              FocusGram is a focused social media platform for everyone — posts, Quick Bites, Deep Bites, Material and Articles, with your people around what you are building toward.
            </p>
          </div>
          <div className="ab-rings" aria-hidden>
            <div className="ab-ring" style={{ width: 340, height: 340, right: -60, top: -40 }} />
            <div className="ab-ring" style={{ width: 240, height: 240, right: 130, top: 120, opacity: .65 }} />
            <div className="ab-ring" style={{ width: 150, height: 150, right: 20, top: 240, opacity: .45 }} />
          </div>
        </div>
      </section>

      <CareerSection>
        <div className="ab-mission">
          <div className="ab-rings" aria-hidden style={{ height: 300 }}>
            <div className="ab-ring" style={{ width: 260, height: 260, left: -40, top: 0 }} />
            <div className="ab-ring" style={{ width: 160, height: 160, left: 150, top: 130, opacity: .6 }} />
          </div>
          <div>
            <h2 style={{ fontSize: 40, letterSpacing: '-.025em', lineHeight: 1.15, fontWeight: 600, margin: 0 }}>
              <span className="cg-eyebrow" style={{ display: 'inline-block', border: `1px solid ${LINE}`, borderRadius: 99, padding: '6px 14px', background: '#fff', verticalAlign: 'middle', marginRight: 14 }}>Why FocusGram</span>
              You open your phone for one thing. Forty minutes later, the scroll decided.
            </h2>
            <div style={{ fontSize: 17, lineHeight: 1.75, color: '#333', maxWidth: 620, marginTop: 28, display: 'grid', gap: 18 }}>
              <p style={{ margin: 0 }}>Social apps are built to keep attention, not to aim it. The people, the videos and the chat are not the problem — the missing direction is.</p>
              <p style={{ margin: 0 }}>FocusGram keeps the social part and changes what fills it: material worth keeping, short and deep videos that teach one thing well, articles that explain, and a feed arranged around your interests and your people.</p>
              <p style={{ margin: 0 }}>It is early, and it is being built in the open — small team, basic-stage studio and hiring, real content from real contributors.</p>
            </div>
          </div>
        </div>
      </CareerSection>

      <div className="cg-pad" style={{ padding: '0 64px' }}>
        <div className="cg-blue" style={{ padding: '120px 32px 56px' }}>
          <p className="cg-eyebrow" style={{ textAlign: 'center' }}>Stats</p>
          <h2 className="cg-h2" style={{ textAlign: 'center', margin: '14px 0 8px' }}>FocusGram, in real numbers</h2>
          <p style={{ textAlign: 'center', color: '#DCE6FF', fontSize: 15, margin: 0 }}>Drag sideways to rotate</p>
          <StatsRing stats={stats} />
        </div>
      </div>

      <CareerSection>
        <p className="cg-eyebrow">Our story</p>
        <h2 className="cg-h2" style={{ margin: '12px 0 20px' }}>Building it, step by step</h2>
        {[
          ['The problem', 'Attention without direction', 'Feeds full of everything except what you came for. The scroll wins, the goal waits.'],
          ['The idea', 'Social, with focus', 'Keep people, posts and chat — fill them with material, bites and articles that point somewhere.'],
          ['Building now', 'Feed, Explore, Material, Studio', 'Quick Bites and Deep Bites in Explore, research papers and long material in Material, Creator Studio at a basic stage and growing.'],
          ['Next', 'More contributors, better direction', 'More people sharing what helped them, and a feed that learns what your goal needs.'],
        ].map(([chip, title, body]) => (
          <div key={chip} className="ab-story-row">
            <p style={{ margin: 0 }}><span className="cg-eyebrow" style={{ display: 'inline-block', border: `1px solid ${LINE}`, padding: '6px 12px', background: '#fff' }}>{chip}</span></p>
            <div>
              <h3 style={{ fontSize: 26, letterSpacing: '-.02em', margin: '0 0 8px', fontWeight: 600 }}>{title}</h3>
              <p style={{ fontSize: 16.5, lineHeight: 1.7, color: '#444', margin: 0, maxWidth: 680 }}>{body}</p>
            </div>
          </div>
        ))}
      </CareerSection>

      <CareerSection style={{ paddingTop: 8 }}>
        <p className="cg-eyebrow">Leadership</p>
        <h2 className="cg-h2" style={{ margin: '12px 0 40px' }}>Meet the team</h2>
        <div className="ab-team">
          {team.slice(0, 3).map((b) => {
            const socials = Object.entries(b.socials || {}).filter(([, v]) => v);
            return (
              <article key={b.id || b.name} className="ab-tcard">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                  <div className="ab-tphoto">
                    {b.avatar ? <img src={b.avatar} alt={b.name} /> : <span aria-hidden>{initials(b.name)}</span>}
                  </div>
                  {socials.length > 0 && (
                    <p style={{ display: 'grid', gap: 6, margin: 0 }}>
                      {socials.slice(0, 3).map(([k, v]) => (
                        <a key={k} href={v} target="_blank" rel="noreferrer" aria-label={`${b.name} on ${k}`}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, border: `1px solid ${LINE}`, background: '#fff', fontFamily: MONO, fontSize: 11, fontWeight: 700, color: '#6D28D9', textTransform: 'uppercase' }}>
                          {k.slice(0, 2)}
                        </a>
                      ))}
                    </p>
                  )}
                </div>
                <h3 style={{ fontSize: 30, letterSpacing: '-.02em', margin: '26px 0 8px', fontWeight: 600 }}>{b.name}</h3>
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
        <div className="ab-blue-cta" style={{ padding: '140px 32px 96px', textAlign: 'center' }}>
          <h2 style={{ fontSize: 'clamp(36px,6vw,64px)', letterSpacing: '-.03em', lineHeight: 1.08, fontWeight: 600, margin: '0 auto', maxWidth: 820 }}>
            Your next scroll can point somewhere.
          </h2>
          <p style={{ marginTop: 40, display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            <a href="/register" style={{ background: 'rgba(255,255,255,.16)', border: '1px solid rgba(255,255,255,.6)', color: '#fff', fontWeight: 800, padding: '16px 34px', borderRadius: 14, clipPath: 'polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px)' }}>Get Started Free</a>
            <a href="/explore" style={{ border: '1px solid rgba(255,255,255,.6)', color: '#fff', fontWeight: 700, padding: '16px 34px', borderRadius: 14 }}>Explore FocusGram</a>
          </p>
        </div>
      </div>
    </CareerShell>
  );
}
