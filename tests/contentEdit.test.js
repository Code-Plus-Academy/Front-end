import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTENT_EDIT_LIMITS, buildEditRequest, deleteEndpointFor, editFieldsFor,
  formFromRecord, menuOptionsFor, parseTagsInput, validateEdit,
} from '../src/lib/contentEdit.js';

test('owner menu has Edit first; visitor menu has no Edit/Delete', () => {
  assert.equal(menuOptionsFor(true)[0], 'edit');
  assert.ok(menuOptionsFor(true).includes('delete'));
  assert.ok(!menuOptionsFor(false).includes('edit'));
  assert.ok(!menuOptionsFor(false).includes('delete'));
  assert.ok(menuOptionsFor(false).includes('report'));
});

test('limits mirror PR #152 values', () => {
  assert.equal(CONTENT_EDIT_LIMITS.deep.title, 200);
  assert.equal(CONTENT_EDIT_LIMITS.quick.description, 2000);
  assert.equal(CONTENT_EDIT_LIMITS.articles.title, 150);
  assert.equal(CONTENT_EDIT_LIMITS.notes.description, 1000);
});

test('fields only where backend can save them', () => {
  assert.equal(editFieldsFor('deep').visibility, true);
  assert.equal(editFieldsFor('articles').visibility, false);
  assert.equal(editFieldsFor('notes').tags, false);
  assert.equal(editFieldsFor('post').caption, true);
});

test('video PUT preserves untouched full-row fields', () => {
  const record = {
    title: 'Old', description: 'd', video_url: 'https://cdn/v.mp4',
    thumbnail_url: 'https://cdn/t.jpg', duration: 20, category: 'CS',
    difficulty: 'advanced', learning_outcomes: ['a'], resource_links: [{ url: 'x' }],
    language: 'Hindi', source_url: 'https://youtube.com/watch?v=1',
    source_platform: 'youtube', original_creator_name: 'Creator',
    original_creator_handle: '@c', original_creator_url: 'https://youtube.com/@c',
    content_type: 'short', visibility: 'public',
  };
  const req = buildEditRequest('quick', 'v1', record,
    { title: 'New', description: 'nd', visibility: 'private', tags: ['React', '#react', ''] });
  assert.equal(req.method, 'put');
  assert.equal(req.url, '/videos/v1');
  assert.equal(req.data.video_url, record.video_url);
  assert.equal(req.data.thumbnail_url, record.thumbnail_url);
  assert.equal(req.data.duration, 20);
  assert.equal(req.data.content_type, 'short');
  assert.equal(req.data.visibility, 'private');
  assert.deepEqual(req.data.tags, ['React', 'react']);
});

test('notes PUT preserves file and taxonomy', () => {
  const record = {
    title: 'Old', type: 'notes', file_url: 'https://cdn/f.pdf', file_type: 'pdf',
    scope: 'college', college_id: 'c1', course_id: 'co1', semester: 6,
    subject_id: 's1', field_id: 'f1', topic_id: 't1',
  };
  const req = buildEditRequest('notes', 'n1', record, { title: 'New', description: 'd' });
  assert.equal(req.data.file_url, record.file_url);
  assert.equal(req.data.college_id, 'c1');
  assert.equal(req.data.scope, 'college');
  assert.equal(req.data.title, 'New');
});

test('article PATCH merges meta and keeps other meta keys', () => {
  const req = buildEditRequest('articles', 'a1',
    { meta: { description: 'old', og_image: 'https://cdn/o.jpg', seo: 1 } },
    { title: 'T', description: 'new desc' });
  assert.equal(req.method, 'patch');
  assert.equal(req.data.meta.description, 'new desc');
  assert.equal(req.data.meta.og_image, 'https://cdn/o.jpg');
  assert.equal(req.data.meta.seo, 1);
});

test('post PATCH sends caption/tags/visibility', () => {
  const req = buildEditRequest('post', 'p1', {}, { caption: ' hi ', tags: ['a'], visibility: 'unlisted' });
  assert.deepEqual(req.data, { description: 'hi', tags: ['a'], visibility: 'unlisted' });
});

test('validation blocks empty title and over-limit description', () => {
  assert.match(validateEdit('deep', { title: ' ', description: '' }), /Title is required/);
  assert.match(validateEdit('notes', { title: 'x', description: 'y'.repeat(1001) }), /1000/);
  assert.equal(validateEdit('deep', { title: 'x', description: 'y', visibility: 'public' }), '');
  assert.match(validateEdit('deep', { title: 'x', visibility: 'friends' }), /visibility/);
});

test('tags parsing and delete endpoints per type', () => {
  assert.deepEqual(parseTagsInput('React, #Next, React, '), ['React', 'Next']);
  assert.equal(deleteEndpointFor('quick', '1'), '/videos/1');
  assert.equal(deleteEndpointFor('notes', '1'), '/notes/1');
  assert.equal(deleteEndpointFor('articles', '1'), '/articles/1');
  assert.equal(deleteEndpointFor('post', '1'), '/posts/1');
});

test('formFromRecord reads article meta description', () => {
  const f = formFromRecord('articles', { title: 'T', meta: { description: 'md' } }, {});
  assert.equal(f.title, 'T');
  assert.equal(f.description, 'md');
});
