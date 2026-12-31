import test from 'node:test';
import assert from 'node:assert/strict';
import { linksSheetCss, LINKS_SHEET_DESKTOP_MIN_WIDTH, LINKS_POPUP_MAX_WIDTH } from '../src/lib/linksSheetLayout.js';

test('mobile keeps bottom sheet', () => {
  const css = linksSheetCss();
  assert.match(css, /align-items:flex-end/);
  assert.match(css, /height:auto;max-height:92dvh/);
  assert.match(css, /border-radius:28px 28px 0 0/);
});

test('desktop is centered popup, not bottom sheet', () => {
  const css = linksSheetCss();
  assert.equal(LINKS_SHEET_DESKTOP_MIN_WIDTH, 768);
  assert.equal(LINKS_POPUP_MAX_WIDTH, 520);
  assert.match(css, /@media \(min-width:768px\)/);
  assert.match(css, /align-items:center/);
  assert.match(css, /width:min\(520px,calc\(100vw - 48px\)\)/);
  assert.match(css, /max-height:min\(85dvh,720px\)/);
  assert.match(css, /\.fg-links-handle\{display:none\}/);
});

test('reduced motion respected', () => {
  assert.match(linksSheetCss(), /prefers-reduced-motion: reduce/);
});
