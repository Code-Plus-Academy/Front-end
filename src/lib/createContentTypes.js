// Create New Content — content-type selection model (pure, testable).
// Explore-style pills (founder screenshots 2026-12-31): Post / Quick Bites /
// Deep Bites / Material / Article with official respective icons.
// Personal vs Professional rule (PR #146) is enforced here too: Personal
// (including missing/unknown account type) only ever sees Post; the
// Professional-only types are absent, never merely disabled.

export const CREATE_TYPES = [
  { key: 'post', label: 'Post', hint: 'Photos, video, code', iconType: null, action: 'select', tab: 'social', contentType: null },
  { key: 'quick', label: 'Quick Bites', hint: 'Short vertical video', iconType: 'quick', action: 'select', tab: 'video', contentType: 'short' },
  { key: 'deep', label: 'Deep Bites', hint: 'Long video, chapters', iconType: 'deep', action: 'select', tab: 'video', contentType: 'long' },
  { key: 'material', label: 'Material', hint: 'PDF & long material', iconType: 'material', action: 'material-soon', tab: null, contentType: null },
  { key: 'article', label: 'Article', hint: 'Opens Creator Studio', iconType: 'articles', action: 'open-studio', tab: null, contentType: null },
];

export function isProfessionalAccount(user) {
  return user?.account_type === 'professional' || user?.role === 'admin';
}

export function visibleCreateTypes(isProfessional) {
  return isProfessional ? CREATE_TYPES : CREATE_TYPES.filter(t => t.key === 'post');
}

// Resolve a pill activation. Returns null when the type is not available to
// this account (Personal tapping a Professional type must do nothing).
export function resolveCreateType(key, isProfessional) {
  const type = CREATE_TYPES.find(t => t.key === key);
  if (!type) return null;
  if (!isProfessional && type.key !== 'post') return null;
  return type;
}

// Roving-focus keyboard navigation for the pill row (arrow keys wrap,
// Home/End jump). Returns the next index, or the current one for other keys.
export function nextPillIndex(current, key, count) {
  if (!count || count < 1) return 0;
  if (key === 'ArrowRight' || key === 'ArrowDown') return (current + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (current - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return current;
}
