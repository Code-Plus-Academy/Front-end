import test from 'node:test';
import assert from 'node:assert/strict';
import { stripAuthCredentialsFromRedirect } from '../src/utils/authRedirects.js';

test('removes bearer credentials and serialized user data from app redirects', () => {
  const result = new URL(stripAuthCredentialsFromRedirect(
    'https://simularena.codeplusacademy.in/lab?token=access-secret&cpa_access_token=jwt-secret&refresh_token=refresh-secret&user=%7B%22id%22%3A%22u1%22%7D&course=biology',
  ));

  for (const key of ['token', 'cpa_access_token', 'refresh_token', 'user']) {
    assert.equal(result.searchParams.has(key), false, `expected ${key} to be removed`);
  }
  assert.equal(result.searchParams.get('course'), 'biology');
  assert.equal(result.origin, 'https://simularena.codeplusacademy.in');
});

test('removes supported legacy credential aliases without deleting unrelated parameters', () => {
  const result = new URL(stripAuthCredentialsFromRedirect(
    'https://simularena.codeplusacademy.in/callback?access_token=a&accessToken=b&refreshToken=c&focusgram_token=d&mode=student',
  ));

  for (const key of ['access_token', 'accessToken', 'refreshToken', 'focusgram_token']) {
    assert.equal(result.searchParams.has(key), false);
  }
  assert.equal(result.searchParams.get('mode'), 'student');
});

test('leaves non-URL and relative targets unchanged rather than guessing an origin', () => {
  assert.equal(stripAuthCredentialsFromRedirect('/feed?token=x'), '/feed?token=x');
  assert.equal(stripAuthCredentialsFromRedirect('not a URL'), 'not a URL');
});
