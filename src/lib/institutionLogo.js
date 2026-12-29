// Shared helpers for showing a college/university logo (`logo_url`) with an
// initials fallback. Pure functions so they can be unit-tested with node:test
// and reused by server and client components alike.
//
// API shapes seen in the wild (all optional — absence must never break a card):
//   college/university row : { name, logo_url }
//   note/material row      : { college_name, college_logo_url,
//                              university_name, university_logo_url,
//                              college: { name, logo_url },
//                              university: { name, logo_url } | 'Name', logo_url }

const STOP_WORDS = new Set(['of', 'and', 'in', 'the', '&', 'for']);

/** First usable logo URL from the candidates, or null. */
export function pickLogoUrl(...candidates) {
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const url = candidate.trim();
    if (!url) continue;
    // Only web-safe sources: absolute http(s), protocol-relative, site-relative
    // or inline image data. Anything else (javascript:, blob: leftovers, bare
    // filenames) is treated as "no logo" so the initials fallback renders.
    if (/^(https?:)?\/\//i.test(url) || url.startsWith('/') || /^data:image\//i.test(url)) {
      return url;
    }
  }
  return null;
}

/** Up-to-two-letter initials for an institution name, e.g. SPPU name -> "SP". */
export function getInstitutionInitials(name, fallback = 'C') {
  if (!name || typeof name !== 'string') return fallback;
  const parts = name
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[^A-Za-z0-9]/g, ''))
    .filter((word) => word && !STOP_WORDS.has(word.toLowerCase()));
  if (parts.length === 0) return fallback;
  const initials = parts
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return initials || fallback;
}

function cleanName(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/**
 * Resolve which institution a Material/note card should credit, keeping the
 * name and logo from the same institution (a college logo is never paired
 * with its university's name or vice versa):
 *   1. university name + university logo, when both are present
 *   2. college name + college logo, when both are present
 *   3. university name alone (initials fallback), then college name alone
 *   4. a lone logo with a generic name
 * Returns { name, logoUrl } or null when the row carries no institution info.
 */
export function resolveNoteInstitution(item) {
  if (!item || typeof item !== 'object') return null;

  const universityName =
    cleanName(item.university_name) ||
    cleanName(typeof item.university === 'string' ? item.university : item.university?.name);
  const universityLogo = pickLogoUrl(
    item.university_logo_url,
    item.university_logo,
    typeof item.university === 'object' ? item.university?.logo_url : null,
  );
  const collegeName =
    cleanName(item.college_name) || cleanName(item.college?.name) || cleanName(item._collegeName);
  const collegeLogo = pickLogoUrl(
    item.college_logo_url,
    item.college_logo,
    item.college?.logo_url,
    item.logo_url,
  );

  if (universityName && universityLogo) return { name: universityName, logoUrl: universityLogo };
  if (collegeName && collegeLogo) return { name: collegeName, logoUrl: collegeLogo };
  if (universityName) return { name: universityName, logoUrl: null };
  if (collegeName) return { name: collegeName, logoUrl: null };
  const loneLogo = universityLogo || collegeLogo;
  if (loneLogo) return { name: 'Institution', logoUrl: loneLogo };
  return null;
}
