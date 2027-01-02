import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));


// contentLinks.js is ESM; load via data URL transform for node --test CJS harness.
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'lib', 'contentLinks.js'), 'utf8')
  .replace(/export function/g, 'function');
const mod = {};
new Function('module', 'exports', src + '\nmodule.exports = { cleanSegment, contentSegment, contentPath, articlePath };')(mod, mod.exports = {});
const { articlePath, contentPath } = mod.exports;

test('slug present -> slug URL', () => {
  assert.equal(articlePath({ slug: 'react-hooks-abc', id: 'uuid-1' }), '/articles/react-hooks-abc');
});
test('slug missing -> id fallback (detail API accepts UUID)', () => {
  assert.equal(articlePath({ id: 'uuid-1' }), '/articles/uuid-1');
});
test('metadata.slug (search V2 shape) used', () => {
  assert.equal(articlePath({ id: 'x', metadata: { slug: 'meta-slug' } }), '/articles/meta-slug');
});
test('undefined/null slug strings never leak into URL', () => {
  assert.equal(articlePath({ slug: 'undefined', id: 'uuid-2' }), '/articles/uuid-2');
  assert.equal(articlePath({ slug: undefined }), null);
  assert.equal(articlePath({ slug: null, id: null }), null);
  assert.equal(articlePath(null), null);
  assert.equal(articlePath({}), null);
});
test('segment is URI-encoded', () => {
  assert.equal(articlePath({ slug: 'a b/c' }), '/articles/a%20b%2Fc');
});
test('other content types + unknown type', () => {
  assert.equal(contentPath('video', { id: 'v1' }), '/videos/v1');
  assert.equal(contentPath('note', { slug: 'n1' }), '/notes/resource/n1');
  assert.equal(contentPath('bogus', { id: 'x' }), null);
});
