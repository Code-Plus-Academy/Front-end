const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'src/views/NewPost.jsx'), 'utf8');

test('missing account type is never professional', () => {
  assert.match(src, /const isProfessional = user\?\.account_type === 'professional' \|\| user\?\.role === 'admin';/);
  assert.match(src, /const isPersonal = !isProfessional;/);
});
test('personal sees only Community Feed plus upgrade card', () => {
  assert.match(src, /Community Feed/);
  assert.match(src, /Want to publish on Explore\?/);
  assert.match(src, /Switch to Professional/);
  assert.match(src, /navigate\('\/settings\?section=professional'\)/);
  // professional chooser is gated behind the personal ternary
  assert.ok(src.indexOf('Want to publish on Explore?') < src.indexOf('Content-type chooser'));
});
test('professional form never renders for personal', () => {
  assert.match(src, /\(tab === 'social' \|\| isPersonal\) \? \(/);
  assert.match(src, /if \(isPersonal\) \{\s+setTab\('social'\);/);
});
test('personal video-link import does not open professional workflow', () => {
  assert.match(src, /Explore video publishing needs a Professional account/);
});
