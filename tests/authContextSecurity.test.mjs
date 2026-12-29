import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'src/context/AuthContext.jsx'), 'utf8');

test('cached localStorage credentials never initialize the app as authenticated', () => {
  assert.match(source, /const \[authStatus, setAuthStatus\] = useState\('loading'\)/);
  assert.doesNotMatch(source, /const \[authStatus, setAuthStatus\] = useState\(\(\) => \{[\s\S]{0,500}return 'authenticated'/);
});

test('authenticated state is assigned only after a verified user is returned', () => {
  assert.match(source, /const resolvedUser = await fetchAuthenticatedUser\(\);[\s\S]{0,300}if \(resolvedUser\) \{[\s\S]{0,200}setAuthStatus\('authenticated'\)/);
  assert.match(source, /const recoveredUser = await fetchAuthenticatedUser\(\);[\s\S]{0,300}if \(recoveredUser\) \{[\s\S]{0,200}setAuthStatus\('authenticated'\)/);
});

test('a transient backend failure is not converted into an authenticated state', () => {
  assert.match(source, /setAuthStatus\('temporarily_unavailable'\)/);
});
