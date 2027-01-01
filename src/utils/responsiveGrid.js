// YouTube-style responsive card grid: columns grow/shrink with screen width,
// and API page limits are derived from columns x rows so bigger screens
// load more content per call and smaller screens load less.
//
// kind 'wide'  = Deep Bites / Material (Notes) / Articles (16:9 cards)
// kind 'short' = Quick Bites (9:16 cards)
export function contentWidthFor(viewportWidth) {
  const w = viewportWidth || 1024;
  const sidebar = w >= 1400 ? 248 : w >= 769 ? 92 : 0;
  return Math.max(320, w - sidebar - 48);
}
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
    if (w < 2800) return 10;  // 50% zoom-out / 2560
    if (w < 3400) return 12;
    return 14;                // extreme zoom-out
  }
  // width = CONTENT width (sidebar+gutters removed by caller)
  if (w < 600) return 1;
  if (w < 900) return 2;
  if (w < 1050) return 3;
  if (w < 1500) return 4;
  if (w < 1850) return 5;
  if (w < 2200) return 6;
  if (w < 2800) return 7;
  if (w < 3400) return 9;
  return 11;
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
    columnGap: 16,
    rowGap: kind === 'short' ? 20 : 32,
  };
}
