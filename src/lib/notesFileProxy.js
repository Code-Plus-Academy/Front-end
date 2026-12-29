import { queryTable } from './supabaseContent';
import { fetchApi, getCurrentUser } from '../utils/notesApi';
import { sanitizePdfFilename } from '../utils/sanitizeFilename';

export async function getNoteForFile(idOrSlug) {
  if (!idOrSlug) return null;
  const decoded = decodeURIComponent(idOrSlug).trim();
  for (const filter of [{ id: `eq.${decoded}` }, { slug: `ilike.${decoded}` }]) {
    const notes = await queryTable('notes', '*', { ...filter, limit: '1' }).catch(() => []);
    if (notes?.length) return notes[0];
  }
  try {
    const res = await fetchApi(`/notes/resources/${encodeURIComponent(decoded)}`);
    if (res.ok) { const d = await res.json(); return d.note || d; }
  } catch {}
  return null;
}

// Server-side only: resolve the stored source to a fetchable URL.
// The result must NEVER be sent to the client (bug 15).
function upstreamUrl(note) {
  const url = String(note.file_url || '').trim();
  const drive = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/);
  if (drive) return `https://drive.google.com/uc?export=download&id=${drive[1]}`;
  return url;
}

export async function streamNoteFile(note, { disposition, range } = {}) {
  const url = upstreamUrl(note);
  if (!/^https?:\/\//i.test(url)) return null;
  const headers = { 'User-Agent': 'FocusGramNotesProxy/1.0' };
  if (range) headers.Range = range;
  const upstream = await fetch(url, { headers, redirect: 'follow' }).catch(() => null);
  if (!upstream || (!upstream.ok && upstream.status !== 206) || !upstream.body) return null;
  const filename = sanitizePdfFilename(note.original_filename || `${note.title || 'Document'}.pdf`, note.title);
  const out = new Headers();
  out.set('Content-Type', upstream.headers.get('content-type') || 'application/pdf');
  out.set('Content-Disposition', `${disposition}; filename="${filename.replace(/"/g, '')}"`);
  out.set('Cache-Control', 'private, no-store');
  out.set('X-Robots-Tag', 'noindex');
  out.set('X-Content-Type-Options', 'nosniff');
  for (const h of ['content-length', 'content-range', 'accept-ranges']) {
    const v = upstream.headers.get(h); if (v) out.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export { getCurrentUser };
