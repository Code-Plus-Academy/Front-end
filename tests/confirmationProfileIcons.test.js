import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const dialog = read('../src/components/ui/ConfirmationDialog.jsx');
const toast = read('../src/context/ToastContext.jsx');
const profile = read('../src/components/profile/ProfileRedesign.jsx');
const settings = read('../src/views/Settings.jsx');

test('confirmation dialog: visible title/body contrast in both themes, compact', () => {
  // The bug: white "Success" title on white dialog. Title/body colors
  // are theme tokens that contrast with the surface in both modes.
  assert.match(dialog, /surface = isDark \? '#17141F' : '#FFFFFF'/);
  assert.match(dialog, /titleColor = isDark \? '#F5F3FF' : '#111827'/);
  assert.match(dialog, /bodyColor = isDark \? '#C9C4D6' : '#374151'/);
  assert.doesNotMatch(dialog, /color: '#FFFFFF'[^}]*title/);
  // success check icon + compact padding + normal button height
  assert.match(dialog, /CheckCircle2/);
  assert.match(dialog, /padding: '22px 22px 18px'/);
  assert.match(dialog, /minHeight: 44/);
  assert.doesNotMatch(dialog, /minHeight: (6\d|7\d|8\d)/);
});

test('confirmation dialog: accessible alertdialog, Esc, focus handling', () => {
  assert.match(dialog, /role="alertdialog"/);
  assert.match(dialog, /aria-modal="true"/);
  assert.match(dialog, /aria-labelledby="fg-confirm-title"/);
  assert.match(dialog, /e\.key === 'Escape'/);
  assert.match(dialog, /confirmRef\.current\?\.focus\(\)/);
  for (const v of ['success', 'error', 'info', 'danger']) assert.match(dialog, new RegExp(v + ': \\{ Icon:'));
});

test('toast: styled contrast-safe surfaces, no unstyled toast classes', () => {
  assert.doesNotMatch(toast, /className=\{`toast/);
  assert.match(toast, /success: \{ Icon: CheckCircle2, background: '#065F46', color: '#FFFFFF' \}/);
  assert.match(toast, /error: \{ Icon: AlertCircle, background: '#991B1B', color: '#FFFFFF' \}/);
  assert.match(toast, /role=\{t\.type === 'error' \? 'alert' : 'status'\}/);
  assert.match(toast, /aria-label="Dismiss notification"/);
});

test('settings: window.confirm replaced by ConfirmationDialog', () => {
  assert.doesNotMatch(settings, /window\.confirm/);
  assert.match(settings, /import ConfirmationDialog from '..\/components\/ui\/ConfirmationDialog'/);
  assert.match(settings, /title="Delete account permanently\?"/);
  assert.match(settings, /title="Disable Two-Factor Authentication\?"/);
});

test('profile content: official Quick/Deep/Material/Articles icons by headings', () => {
  assert.match(profile, /import \{ OfficialTypeIcon \} from '..\/icons\/OfficialIcons'/);
  assert.match(profile, /SECTION_ICON = \{ quick: 'quick', deep: 'deep', notes: 'material', articles: 'articles' \}/);
  assert.match(profile, /<OfficialTypeIcon type=\{SECTION_ICON\[key\]\} size=\{26\} \/>/);
});

test('profile content: reduced section spacing, no reserved blank gap', () => {
  assert.match(profile, /margin: '14px 0 8px'/);
  assert.doesNotMatch(profile, /margin: '20px 0 10px'/);
  assert.match(profile, /contain-intrinsic-size:auto 320px/);
  assert.doesNotMatch(profile, /contain-intrinsic-size:auto 600px/);
  assert.match(profile, /fg-tab-content" style=\{\{ paddingTop: 4 \}\}/);
});
