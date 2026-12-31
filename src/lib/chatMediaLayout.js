// Chat media rendering helpers — pure logic, unit-tested.
// Reference behaviour: WhatsApp-style collage bubbles (founder screenshots
// 2026-12-31), adapted to FocusGram branding. Layout only, no copied assets.

export function safeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    return u.toString();
  } catch { return null; }
}

export function domainOf(raw) {
  const safe = safeHttpUrl(raw);
  if (!safe) return '';
  try { return new URL(safe).hostname.replace(/^www\./, ''); } catch { return ''; }
}

const PLATFORMS = [
  [/facebook\.com|fb\.watch/, 'Facebook'],
  [/instagram\.com/, 'Instagram'],
  [/youtube\.com|youtu\.be/, 'YouTube'],
  [/(^|\.)x\.com|twitter\.com/, 'X'],
  [/linkedin\.com/, 'LinkedIn'],
  [/github\.com/, 'GitHub'],
];
export function platformFromUrl(raw) {
  const d = domainOf(raw);
  for (const [re, name] of PLATFORMS) if (re.test(d)) return name;
  return '';
}

// Normalize single + multi media attachment shapes into item list.
// Supports attachment.items[] / media[] / urls[] (future multi-send) and
// the current single {url, media_type, thumbnail_url, duration, width, height}.
export function normalizeMediaItems(attachment) {
  if (!attachment) return [];
  const raw = attachment.items || attachment.media || attachment.urls || null;
  const list = Array.isArray(raw) && raw.length ? raw : [attachment];
  return list.map((it) => {
    const url = typeof it === 'string' ? it : (it.url || it.media_url || it.src);
    const type = (typeof it === 'object' && (it.media_type || it.type)) ||
      (/\.(mp4|webm|mov|ogg)(\?|$)/i.test(url || '') ? 'video' : 'image');
    return {
      url,
      type: type === 'video' ? 'video' : 'image',
      thumbnail: (typeof it === 'object' && (it.thumbnail_url || it.poster_url || it.thumbnail)) || null,
      duration: typeof it === 'object' ? (it.duration ?? it.duration_seconds ?? null) : null,
      width: typeof it === 'object' ? it.width : null,
      height: typeof it === 'object' ? it.height : null,
      hd: Boolean(typeof it === 'object' && (it.hd || it.is_hd || (it.width >= 1600))),
    };
  }).filter((i) => i.url);
}

// Collage layout for n items. Returns visible cells with grid spans.
// 1: full · 2: side-by-side · 3: 1 large left + 2 stacked · 4: 2x2 ·
// 5+: 2x2 with "+N" overlay on last visible cell.
export function collageLayout(count) {
  if (count <= 0) return { cells: [], overflow: 0, aspect: '4 / 3' };
  if (count === 1) return { cells: [{ index: 0, span: '1 / 1 / 3 / 3' }], overflow: 0, aspect: null };
  if (count === 2) return { cells: [0, 1].map((index) => ({ index })), overflow: 0, aspect: '4 / 3', columns: 2, rows: 1 };
  if (count === 3) return {
    cells: [{ index: 0, span: '1 / 1 / 3 / 2' }, { index: 1 }, { index: 2 }],
    overflow: 0, aspect: '4 / 3', columns: 2, rows: 2,
  };
  const overflow = count - 4;
  return {
    cells: [0, 1, 2, 3].map((index) => ({ index, overlay: index === 3 && overflow > 0 ? `+${overflow}` : null })),
    overflow, aspect: '1 / 1', columns: 2, rows: 2,
  };
}

export function formatDuration(sec) {
  if (sec == null || !Number.isFinite(Number(sec))) return '';
  const s = Math.max(0, Math.round(Number(sec)));
  const m = Math.floor(s / 60); const r = s % 60;
  const h = Math.floor(m / 60);
  return h > 0
    ? `${h}:${String(m % 60).padStart(2, '0')}:${String(r).padStart(2, '0')}`
    : `${m}:${String(r).padStart(2, '0')}`;
}

// Group sender label: name only, never a phone number.
export function senderLabel(msg) {
  const name = msg?.sender_name || msg?.sender?.name || '';
  if (!name || /^[+\d][\d\s-]{6,}$/.test(name.trim())) {
    return msg?.sender_username ? `@${msg.sender_username}` : '';
  }
  return name;
}
export function senderColor(name = '') {
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 70% 62%)`;
}
