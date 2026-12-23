import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resolveUploadMimeType } from '../src/components/notes/uploadMime.js';

test('preserves explicit browser MIME type when not octet-stream', () => {
  assert.equal(resolveUploadMimeType('notes.pdf', 'application/pdf'), 'application/pdf');
  assert.equal(resolveUploadMimeType('doc.txt', 'text/plain; charset=utf-8'), 'text/plain');
});

test('infers MIME type from lowercase extension when file.type is empty', () => {
  assert.equal(resolveUploadMimeType('lecture.PDF', ''), 'application/pdf');
  assert.equal(resolveUploadMimeType('paper.doc', ''), 'application/msword');
  assert.equal(
    resolveUploadMimeType('paper.docx', ''),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  assert.equal(resolveUploadMimeType('deck.ppt', ''), 'application/vnd.ms-powerpoint');
  assert.equal(
    resolveUploadMimeType('deck.pptx', ''),
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  );
  assert.equal(resolveUploadMimeType('sheet.xls', ''), 'application/vnd.ms-excel');
  assert.equal(
    resolveUploadMimeType('sheet.xlsx', ''),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  assert.equal(resolveUploadMimeType('readme.txt', ''), 'text/plain');
  assert.equal(resolveUploadMimeType('guide.md', ''), 'text/markdown');
  assert.equal(resolveUploadMimeType('data.csv', ''), 'text/csv');
  assert.equal(resolveUploadMimeType('notes.rtf', ''), 'application/rtf');
  assert.equal(resolveUploadMimeType('bundle.zip', ''), 'application/zip');
  assert.equal(resolveUploadMimeType('photo.jpg', ''), 'image/jpeg');
  assert.equal(resolveUploadMimeType('photo.jpeg', ''), 'image/jpeg');
  assert.equal(resolveUploadMimeType('diagram.png', ''), 'image/png');
  assert.equal(resolveUploadMimeType('banner.webp', ''), 'image/webp');
});

test('infers MIME type when browser reports application/octet-stream', () => {
  assert.equal(resolveUploadMimeType('notes.md', 'application/octet-stream'), 'text/markdown');
});

test('returns null for unsupported or extensionless files instead of octet-stream', () => {
  assert.equal(resolveUploadMimeType('book.epub', ''), null);
  assert.equal(resolveUploadMimeType('malware.exe', ''), null);
  assert.equal(resolveUploadMimeType('noextension', ''), null);
  assert.equal(resolveUploadMimeType('page.html', 'application/octet-stream'), null);
});

test('UploadForm no longer sends application/octet-stream fallback', () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), 'src', 'components', 'notes', 'UploadForm.jsx'),
    'utf8'
  );
  assert.equal(src.includes('application/octet-stream'), false);
  assert.equal(src.includes('resolveUploadMimeType'), true);
});
