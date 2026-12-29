import { NextResponse } from 'next/server';
import { getNoteForFile, streamNoteFile } from '../../../../../src/lib/notesFileProxy';

export const dynamic = 'force-dynamic';

// Same-origin inline preview proxy (bug 15): the browser only ever sees
// this URL, never the storage/Drive source URL. Inline only — saving is
// gated behind the authenticated Download button (POST /api/download).
export async function GET(request, { params }) {
  const { noteId } = await params;
  const note = await getNoteForFile(noteId);
  if (!note?.file_url) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (note.file_type === 'link') return NextResponse.json({ error: 'External link resource' }, { status: 409 });
  const res = await streamNoteFile(note, { disposition: 'inline', range: request.headers.get('range') });
  return res || NextResponse.json({ error: 'Preview unavailable' }, { status: 502 });
}
