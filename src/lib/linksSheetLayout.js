// Profile Links sheet layout (founder 2026-12-31): sheet is portalled
// to document.body and the overlay is position:fixed inset:0, so it is
// anchored to the VIEWPORT bottom/center — never the page bottom after
// the footer (founder: user had to scroll down to see links). Mobile
// keeps the
// bottom sheet, desktop (>=768px, same breakpoint CommentSheet uses)
// gets a centered popup modal instead of a near-fullscreen sheet.
// ShareSheet already follows this pattern (sm:items-center, max-w-480);
// LinkEditorSheet centers at >=720px. Links now matches.
export const LINKS_SHEET_DESKTOP_MIN_WIDTH = 768;
export const LINKS_POPUP_MAX_WIDTH = 520;

export function linksSheetCss() {
  return `
    .fg-links-overlay{display:flex;align-items:flex-end;justify-content:center}
    .fg-links-sheet{position:relative;width:100%;height:auto;max-height:92dvh;border-radius:28px 28px 0 0;transform:translateY(100%);transition:transform 300ms cubic-bezier(0.32,0.72,0,1)}
    .fg-links-sheet[data-shown="true"]{transform:translateY(0)}
    @media (min-width:${LINKS_SHEET_DESKTOP_MIN_WIDTH}px){
      .fg-links-overlay{align-items:center;padding:24px;box-sizing:border-box}
      .fg-links-sheet{width:min(${LINKS_POPUP_MAX_WIDTH}px,calc(100vw - 48px));height:auto;max-height:min(85dvh,720px);border-radius:24px;transform:translateY(14px) scale(0.98);opacity:0;transition:transform 240ms cubic-bezier(0.32,0.72,0,1),opacity 240ms ease}
      .fg-links-sheet[data-shown="true"]{transform:translateY(0) scale(1);opacity:1}
      .fg-links-handle{display:none}
      .fg-links-header{padding-top:22px!important}
    }
    @media (prefers-reduced-motion: reduce){.fg-links-sheet{transition:none!important}}
  `;
}
