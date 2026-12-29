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
  assert.match(actions, /getCurrentUser\\(\\)/);
  assert.doesNotMatch(actions, /decodeJwtPayload|cached_user|formData\\.get\\(['\"]access_token['\"]\\)/);
  assert.doesNotMatch(notesApi, /Buffer\\.from\\(parts\\[1\\],\\s*['\"]base64url['\"]\\)/);
  assert.match(notesApi, /if \\(!res\\.ok\\) return null/);
});

test('Notes Server Actions never fall back to anonymous Supabase mutations', () => {
  assert.doesNotMatch(actions, /SUPABASE_ANON_KEY|rest\\/v1\\/(notes|colleges|universities)/);
  assert.ok(actions.includes(\"fetchApi('/notes'\"));
  assert.ok(actions.includes(\"fetchApi(`/notes/${encodeURIComponent(noteId)}`\"));
});

test('the client upload form does not send access tokens or cached user identity in FormData', () => {
  assert.doesNotMatch(uploadForm, /formData\\.append\\(['\"]access_token['\"]/);
  assert.doesNotMatch(uploadForm, /formData\\.append\\(['\"]cached_user['\"]/);
});
