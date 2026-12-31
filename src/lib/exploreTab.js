// Explore tab deep-linking: /explore?tab=material opens the Material
// (internal chip key "Notes") section directly. Sidebar Material uses
// this instead of the standalone /notes page.
export const EXPLORE_TAB_PARAM = {
  'deep-bites': 'Deep Bites',
  deep: 'Deep Bites',
  'quick-bites': 'Quick Bites',
  quick: 'Quick Bites',
  material: 'Notes',
  notes: 'Notes',
  articles: 'Articles',
  article: 'Articles',
};

export const EXPLORE_CHIP_PARAM = {
  'Deep Bites': 'deep-bites',
  'Quick Bites': 'quick-bites',
  Notes: 'material',
  Articles: 'articles',
};

export function exploreTabFromSearch(search) {
  if (!search) return null;
  const params = new URLSearchParams(
    typeof search === 'string' && search.startsWith('?') ? search.slice(1) : search,
  );
  const raw = (params.get('tab') || '').trim().toLowerCase();
  return EXPLORE_TAB_PARAM[raw] || null;
}

export function exploreTabPath(chip) {
  const param = EXPLORE_CHIP_PARAM[chip];
  return param ? `/explore?tab=${param}` : '/explore';
}

export const MATERIAL_EXPLORE_PATH = exploreTabPath('Notes');

export function isExploreMaterialLocation(pathname, search) {
  return pathname === '/explore' && exploreTabFromSearch(search) === 'Notes';
}

// Rewrite only the tab param, preserving q/try/etc. Returns path+search.
export function withExploreTab(pathname, search, chip) {
  const params = new URLSearchParams(
    typeof search === 'string' && search.startsWith('?') ? search.slice(1) : search || '',
  );
  const param = EXPLORE_CHIP_PARAM[chip];
  if (param) params.set('tab', param);
  else params.delete('tab');
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}
