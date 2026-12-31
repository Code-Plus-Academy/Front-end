import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateThumbnailFile,
  validateThumbnailUrl,
  THUMBNAIL_MAX_BYTES,
} from '../src/lib/thumbnailInput.js';

test('accepts jpg/png/webp within size', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
    assert.equal(validateThumbnailFile({ name: 't.img', type, size: 1024 }).ok, true);
  }
  // extension fallback when browser gives no MIME
  assert.equal(validateThumbnailFile({ name: 'thumb.PNG', type: '', size: 10 }).ok, true);
});

test('rejects non-image, empty and oversize files', () => {
  assert.equal(validateThumbnailFile(null).ok, false);
  assert.equal(validateThumbnailFile({ name: 'v.mp4', type: 'video/mp4', size: 10 }).ok, false);
  assert.equal(validateThumbnailFile({ name: 't.gif', type: 'image/gif', size: 10 }).ok, false);
  assert.equal(validateThumbnailFile({ name: 't.jpg', type: 'image/jpeg', size: 0 }).ok, false);
  assert.equal(
    validateThumbnailFile({ name: 't.jpg', type: 'image/jpeg', size: THUMBNAIL_MAX_BYTES + 1 }).ok,
    false,
  );
});

test('url: empty is ok (auto snapshot), https ok', () => {
  assert.deepEqual(validateThumbnailUrl(''), { ok: true, error: '', value: '' });
  assert.equal(validateThumbnailUrl('https://cdn.example.com/t.jpg').ok, true);
  assert.equal(validateThumbnailUrl('http://example.com/t.png').ok, true);
});

test('url: dangerous schemes and credentials rejected', () => {
  assert.equal(validateThumbnailUrl('javascript:alert(1)').ok, false);
  assert.equal(validateThumbnailUrl('data:image/png;base64,AAAA').ok, false);
  assert.equal(validateThumbnailUrl('https://user:pass@example.com/t.jpg').ok, false);
  assert.equal(validateThumbnailUrl('not a url').ok, false);
});
