// Exact-count helpers for Notes Arena stats.
//
// Root cause of "Colleges Indexed = 1000" while the table held 1307 rows:
// the page fetched `colleges?select=id` with no limit/count and used the
// returned array's length. PostgREST caps a response at its max-rows setting
// (1000 by default), so the length silently saturated at 1000. The fix is to
// ask PostgREST for an exact count (`Prefer: count=exact`) and read the total
// from the `Content-Range: 0-0/1307` header instead of counting rows.

/** Parse the total out of a PostgREST Content-Range header. Null if absent. */
export function parseContentRangeTotal(header) {
  if (!header || typeof header !== 'string') return null;
  const match = header.match(/\/(\d+|\*)\s*$/);
  if (!match || match[1] === '*') return null;
  const total = Number.parseInt(match[1], 10);
  return Number.isFinite(total) && total >= 0 ? total : null;
}

/**
 * Prefer the exact server count; only fall back to a locally counted value
 * when the count request failed, and never let a capped page length win
 * over a real total.
 */
export function resolveStatCount(exactCount, fallback) {
  if (Number.isFinite(exactCount) && exactCount >= 0) return exactCount;
  if (Number.isFinite(fallback) && fallback >= 0) return fallback;
  return 0;
}
