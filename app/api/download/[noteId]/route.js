import { NextResponse } from 'next/server';
import { getNoteForFile, streamNoteFile, getCurrentUser } from '../../../../src/lib/notesFileProxy';
import { fetchApi } from '../../../../src/utils/notesApi';

export const dynamic = 'force-dynamic';

// Download is button-only (bug 15): authenticated POST streams the file as
// an attachment. GET is refused so the URL cannot be shared/hotlinked, and
// the source URL is never redirected to or exposed.
export async function GET() {
  return NextResponse.json({ error: 'Use the Download button' }, { status: 405, headers: { Allow: 'POST' } });
}

export async function POST(request, { params }) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { noteId } = await params;
  const note = await getNoteForFile(noteId);
  if (!note?.file_url) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (note.file_type === 'link') return NextResponse.json({ error: 'External link resource' }, { status: 409 });
  const res = await streamNoteFile(note, { disposition: 'attachment' });
  if (!res) return NextResponse.json({ error: 'Download unavailable' }, { status: 502 });
  fetchApi(`/notes/${note.id || noteId}/download`, { method: 'POST' }).catch(() => {});
  return res;
}
