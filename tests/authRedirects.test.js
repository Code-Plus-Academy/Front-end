import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stripAuthCredentialsFromRedirect,
  isSimulationArenaRequest,
  extractSsoTransaction,
  buildSsoAuthorizePayload,
  stripLegacyAuthTokensFromLocation,
} from '../src/utils/authRedirects.js';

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

test('isSimulationArenaRequest only accepts explicit simulation_arena client/app identifiers', () => {
  assert.equal(isSimulationArenaRequest('?client_id=simulation_arena'), true);
  assert.equal(isSimulationArenaRequest('?app=simulation_arena'), true);
  assert.equal(isSimulationArenaRequest('?redirect=https://evil.example/?simularena=1'), false);
  assert.equal(isSimulationArenaRequest('?app=simulation_evil&redirect=https://simularena.vercel.app'), false);
  assert.equal(isSimulationArenaRequest(''), false);
});

test('extractSsoTransaction enforces S256 PKCE, state, code flow, and simulation_arena client_id', () => {
  const validQuery =
    '?client_id=simulation_arena&redirect_uri=https%3A%2F%2Fsimularena.vercel.app%2Fapi%2Fauth%2Fcallback&response_type=code&code_challenge=abc123_challenge&code_challenge_method=S256&state=state_xyz&scope=openid%20profile';

  const tx = extractSsoTransaction(validQuery);
  assert.deepEqual(tx, {
    client_id: 'simulation_arena',
    redirect_uri: 'https://simularena.vercel.app/api/auth/callback',
    response_type: 'code',
    code_challenge: 'abc123_challenge',
    code_challenge_method: 'S256',
    state: 'state_xyz',
    scope: 'openid profile',
  });

  const payload = buildSsoAuthorizePayload(tx);
  assert.deepEqual(payload, tx);

  // Rejects plain method, missing state, wrong client_id, wrong response_type
  assert.equal(
    extractSsoTransaction(validQuery.replace('code_challenge_method=S256', 'code_challenge_method=plain')),
    null,
  );
  assert.equal(extractSsoTransaction(validQuery.replace('&state=state_xyz', '')), null);
  assert.equal(extractSsoTransaction(validQuery.replace('client_id=simulation_arena', 'client_id=other_app')), null);
  assert.equal(extractSsoTransaction(validQuery.replace('response_type=code', 'response_type=token')), null);
});

test('strips legacy auth credentials from callback URLs without persisting or copying them', () => {
  const result = stripLegacyAuthTokensFromLocation({
    pathname: '/login',
    search: '?access_token=access-secret&token=refresh-secret&next=%2Ffeed&state=oidc-state',
    hash: '#section',
  });

  assert.equal(result, '/login?next=%2Ffeed&state=oidc-state#section');
});

test('strips every supported legacy credential alias and preserves unrelated query parameters', () => {
  const cleanPath = stripLegacyAuthTokensFromLocation({
    pathname: '/feed',
    search: '?accessToken=a&refresh_token=b&refreshToken=c&cpa_access_token=d&cpa_refresh_token=e&cpa_token=f&focusgram_token=g&tab=following',
    hash: '',
  });
  const result = new URL('https://www.codeplusacademy.in' + cleanPath);

  for (const key of [
    'accessToken', 'refresh_token', 'refreshToken', 'cpa_access_token',
    'cpa_refresh_token', 'cpa_token', 'focusgram_token',
  ]) {
    assert.equal(result.searchParams.has(key), false);
  }
  assert.equal(result.searchParams.get('tab'), 'following');
});

test('does not consume reset-password or recovery flow token parameters', () => {
  for (const pathname of ['/reset-password', '/reset-password/confirm', '/recovery']) {
    assert.equal(
      stripLegacyAuthTokensFromLocation({ pathname, search: '?token=purpose-bound-reset-token', hash: '' }),
      null,
    );
  }
});

test('does nothing when no legacy credentials are present or the location is invalid', () => {
  assert.equal(
    stripLegacyAuthTokensFromLocation({ pathname: '/feed', search: '?tab=following', hash: '' }),
    null,
  );
  assert.equal(stripLegacyAuthTokensFromLocation(null), null);
});
