import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INPUT_LIMITS, clampInput, sanitizeBio, sanitizePlainText,
  sanitizeOtp, sanitizePhoneInput, sanitizeSkills, safeHttpHref, validateHttpUrl, validateIndianMobile, validateUsername,
} from '../src/lib/inputLimits.js';

test('limits table has bio 300 and caption 2200 (existing caps preserved)', () => {
  assert.equal(INPUT_LIMITS.bio, 300);
  assert.equal(INPUT_LIMITS.postCaption, 2200);
  assert.equal(INPUT_LIMITS.displayName, 50);
  assert.equal(INPUT_LIMITS.username, 30);
});

test('clampInput caps length and strips HTML/script/control chars', () => {
  assert.equal(clampInput('a'.repeat(100), 50).length, 50);
  assert.equal(sanitizePlainText('<script>alert(1)</script>Hello'), 'Hello');
  assert.equal(sanitizePlainText('<b>Hi</b> <img src=x onerror=alert(1)>there'), 'Hi there');
  assert.equal(sanitizePlainText('a\u0000b\u001fc'), 'abc');
  assert.equal(sanitizePlainText('line1\nline2'), 'line1 line2');
});

test('sanitizeBio caps at 300 and collapses excessive blank lines', () => {
  assert.equal(sanitizeBio('x'.repeat(500)).length, 300);
  assert.equal(sanitizeBio('a\n\n\n\n\nb'), 'a\n\nb');
});

test('validateUsername charset and length', () => {
  assert.equal(validateUsername('@atharva_k_2006').ok, true);
  assert.equal(validateUsername('ab').ok, false);
  assert.equal(validateUsername('a'.repeat(31)).ok, false);
  assert.equal(validateUsername('bad name!').ok, false);
  assert.equal(validateUsername('.abc').ok, false);
  assert.equal(validateUsername('a..b').ok, false);
});

test('validateHttpUrl allowlist blocks javascript/data and accepts https/bare domain', () => {
  assert.equal(validateHttpUrl('javascript:alert(1)').ok, false);
  assert.equal(validateHttpUrl('data:text/html,<script>1</script>').ok, false);
  assert.equal(validateHttpUrl('vbscript:msgbox').ok, false);
  assert.equal(validateHttpUrl('https://codeplusacademy.in').ok, true);
  assert.equal(validateHttpUrl('codeplusacademy.in/atharva').value, 'https://codeplusacademy.in/atharva');
  assert.equal(validateHttpUrl('').value, '');
  assert.equal(validateHttpUrl('https://' + 'a'.repeat(250) + '.in').ok, false);
});

test('safeHttpHref returns null for unsafe schemes', () => {
  assert.equal(safeHttpHref('javascript:alert(1)'), null);
  assert.equal(safeHttpHref('https://example.com'), 'https://example.com/');
});

test('sanitizeSkills trims, dedupes, caps each skill and count', () => {
  const skills = sanitizeSkills([' React ', 'react', '<b>Node</b>', ...Array(20).fill('x')]);
  assert.deepEqual(skills.slice(0, 2), ['React', 'Node']);
  assert.ok(skills.length <= INPUT_LIMITS.maxSkills);
  assert.equal(sanitizeSkills(['y'.repeat(50)])[0].length, INPUT_LIMITS.skill);
});

test('phone: letters stripped, Indian mobile normalized, invalid rejected', () => {
  assert.equal(sanitizePhoneInput('+91 abc 98765-43210'), '+919876543210');
  assert.equal(sanitizePhoneInput('98a76b5432109999').length, 13);
  assert.equal(validateIndianMobile('9876543210').value, '+919876543210');
  assert.equal(validateIndianMobile('+91 98765 43210').value, '+919876543210');
  assert.equal(validateIndianMobile('09876543210').value, '+919876543210');
  assert.equal(validateIndianMobile('1234567890').ok, false);
  assert.equal(validateIndianMobile('98765').ok, false);
  assert.equal(validateIndianMobile('').ok, false);
});

test('otp: digits only, exact length cap', () => {
  assert.equal(sanitizeOtp('12a34b5678'), '123456');
  assert.equal(INPUT_LIMITS.otp, 6);
});

import { LINK_PLATFORMS, validatePlatformLink } from '../src/lib/inputLimits.js';

test('platform links: bare username and full URL normalize to canonical https', () => {
  assert.equal(validatePlatformLink('github', '@atharvakapse831').value, 'https://github.com/atharvakapse831');
  assert.equal(validatePlatformLink('github', 'https://github.com/Mark').value, 'https://github.com/Mark');
  assert.equal(validatePlatformLink('github', 'github.com/Mark/').handle, 'Mark');
  assert.equal(validatePlatformLink('linkedin', 'atharvakapse2006').value, 'https://linkedin.com/in/atharvakapse2006');
  assert.equal(validatePlatformLink('linkedin', 'https://www.linkedin.com/company/code-plus-academy/').value, 'https://linkedin.com/company/code-plus-academy');
  assert.equal(validatePlatformLink('instagram', '@_atharva___006').value, 'https://instagram.com/_atharva___006');
  assert.equal(validatePlatformLink('twitter', '@Mark_85_06').value, 'https://x.com/Mark_85_06');
  assert.equal(validatePlatformLink('youtube', '@code_plus_academy').value, 'https://youtube.com/@code_plus_academy');
  assert.equal(validatePlatformLink('youtube', 'code_plus_academy').value, 'https://youtube.com/@code_plus_academy');
  assert.equal(validatePlatformLink('youtube', 'https://youtube.com/c/CodePlusAcademy').value, 'https://youtube.com/c/CodePlusAcademy');
  assert.equal(validatePlatformLink('youtube', 'https://youtube.com/channel/UC1234567890abcdefghijkl').ok, true);
  assert.equal(validatePlatformLink('website', 'creators.codeplusacademy.in/atharva_k_2006').value, 'https://creators.codeplusacademy.in/atharva_k_2006');
  assert.equal(validatePlatformLink('github', '').value, '');
});

test('platform links: twitter.com normalizes to x.com, tracking params stripped', () => {
  assert.equal(validatePlatformLink('twitter', 'https://twitter.com/Mark_85_06?s=20').value, 'https://x.com/Mark_85_06');
  assert.equal(validatePlatformLink('instagram', 'https://www.instagram.com/atharva/?igsh=abc123&utm_source=share').value, 'https://instagram.com/atharva');
  assert.equal(validatePlatformLink('youtube', 'https://youtube.com/@handle?si=xyz&feature=share').value, 'https://youtube.com/@handle');
  assert.equal(validatePlatformLink('website', 'https://example.com/?utm_campaign=x&keep=1').value, 'https://example.com/?keep=1');
});

test('platform links: wrong-platform domain and dangerous schemes rejected', () => {
  assert.equal(validatePlatformLink('github', 'https://instagram.com/atharva').ok, false);
  assert.equal(validatePlatformLink('instagram', 'https://github.com/Mark').ok, false);
  assert.equal(validatePlatformLink('linkedin', 'https://linkedin.evil.com/in/mark').ok, false);
  for (const bad of ['javascript:alert(1)', 'data:text/html;base64,PHNjcmlwdD4=', 'file:///etc/passwd', 'vbscript:msgbox']) {
    assert.equal(validatePlatformLink('github', bad).ok, false, bad);
    assert.equal(validatePlatformLink('website', bad).ok, false, bad);
  }
  assert.equal(validatePlatformLink('github', 'https://user:pass@github.com/Mark').ok, false);
  assert.equal(validatePlatformLink('website', 'https://user:pass@example.com').ok, false);
  assert.equal(validatePlatformLink('github', 'bad name').ok, false);
  assert.equal(validatePlatformLink('github', 'https://github.com/' + 'a'.repeat(220)).ok, false);
});

test('platform links: per-platform username charset/length enforced', () => {
  assert.equal(validatePlatformLink('github', '-bad').ok, false);
  assert.equal(validatePlatformLink('github', 'a'.repeat(40)).ok, false);
  assert.equal(validatePlatformLink('instagram', 'bad..dots').ok, false);
  assert.equal(validatePlatformLink('instagram', '.leading').ok, false);
  assert.equal(validatePlatformLink('twitter', 'a'.repeat(16)).ok, false);
  assert.equal(validatePlatformLink('twitter', 'bad-handle').ok, false);
  assert.equal(validatePlatformLink('youtube', '@ab').ok, false);
  assert.equal(validatePlatformLink('linkedin', 'https://linkedin.com/feed/').ok, false);
  assert.equal(LINK_PLATFORMS.length, INPUT_LIMITS.maxLinks);
});
