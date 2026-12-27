// YouTube-style responsive card grid: columns grow/shrink with screen width,
// and API page limits are derived from columns x rows so bigger screens
// load more content per call and smaller screens load less.
//
// kind 'wide'  = Deep Bites / Material (Notes) / Articles (16:9 cards)
// kind 'short' = Quick Bites (9:16 cards)
export function columnsFor(width, kind = 'wide') {
  const w = width || 1024;
  if (kind === 'short') {
    if (w < 600) return 2;    // mobile: 2 (unchanged)
    if (w < 900) return 3;
    if (w < 1024) return 4;
    if (w < 1280) return 5;   // small desktop
    if (w < 1440) return 6;   // ~1280
    if (w < 1800) return 7;   // 1440-1600+
    if (w < 2200) return 8;   // 1920+
    return 10;                // ultrawide
  }
  // Founder 50% zoom comparison (2026-12-27): YouTube keeps 4 large
  // columns even on very wide screens; 5-6 columns made Deep Bites
  // cards tiny/dense. Cap wide cards at 4, thumbnail stays dominant.
  if (w < 600) return 1;      // mobile: 1
  if (w < 900) return 2;      // tablet
  if (w < 1600) return 3;     // laptop / small desktop
  return 4;                   // desktop, ultrawide, zoomed-out
}

// Items to request per API call / page: full rows only, so the grid never
// ends mid-row. Wide cards: 4 rows; Quick Bites: 3 rows (taller cards).
export function pageLimitFor(width, kind = 'wide') {
  return Math.max(12, columnsFor(width, kind) * (kind === 'short' ? 3 : 4));
}

export function gridStyle(width, kind = 'wide') {
  return {
    display: 'grid',
    gridTemplateColumns: `repeat(${columnsFor(width, kind)}, minmax(0, 1fr))`,
    columnGap: kind === 'short' ? 16 : 20,
    rowGap: kind === 'short' ? 20 : 40,
  };
}
