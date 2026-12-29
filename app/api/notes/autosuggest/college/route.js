import { NextResponse } from 'next/server';
import { searchCollegesPage } from '../../../../../src/lib/supabaseContent';
import { parseCollegeSearchParams } from '../../../../../src/lib/collegeSearch';

// GET /api/notes/autosuggest/college?q=&limit=&offset=&type=all|university|college|institute
// (`institution_type` accepted as an alias for `type`.)
// Always returns one page plus the exact total — never the whole table.
// Previously this passed q='' to the search_colleges RPC and returned all
// ~1305 universities to the Contribute form's native <select>.
export async function GET(request) {
  const { q, limit, offset, institutionType } = parseCollegeSearchParams(
    new URL(request.url).searchParams,
  );
  try {
    const page = await searchCollegesPage({ q, limit, offset, institutionType });
    return NextResponse.json(page);
  } catch (err) {
    console.error('[autosuggest/college] Supabase error:', err.message);
    return NextResponse.json(
      {
        colleges: [], total: 0, limit, offset,
        has_more: false, next_offset: null,
        institution_type: institutionType, error: 'backend_unavailable',
      },
      { status: 502 },
    );
  }
}
