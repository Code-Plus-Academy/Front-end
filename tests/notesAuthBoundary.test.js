import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

const actions = read('app/notes/actions.js');
const notesApi = read('src/utils/notesApi.js');
const uploadForm = read('src/components/notes/UploadForm.jsx');

test('Notes identity is obtained only from the backend-verified auth endpoint', () => {
  assert.ok(actions.includes('getCurrentUser()'));
  assert.ok(!actions.includes('decodeJwtPayload'));
  assert.ok(!actions.includes('cached_user'));
  assert.ok(!actions.includes("formData.get('access_token')"));
  assert.ok(!notesApi.includes("Buffer.from(parts[1], 'base64url')"));
  assert.ok(notesApi.includes('if (!res.ok) return null'));
});

test('Notes Server Actions never fall back to anonymous Supabase mutations', () => {
  assert.ok(!actions.includes('SUPABASE_ANON_KEY'));
  assert.ok(!actions.includes('/rest/v1/notes'));
  assert.ok(!actions.includes('/rest/v1/colleges'));
  assert.ok(!actions.includes('/rest/v1/universities'));
  assert.ok(actions.includes("fetchApi('/notes'"));
  assert.ok(actions.includes('encodeURIComponent(noteId)'));
});

test('the client upload form does not send access tokens or cached user identity in FormData', () => {
  assert.ok(!uploadForm.includes("formData.append('access_token'"));
  assert.ok(!uploadForm.includes("formData.append('cached_user'"));
});
