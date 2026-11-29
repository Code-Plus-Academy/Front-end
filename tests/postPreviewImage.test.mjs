import assert from 'node:assert/strict';
import { resolvePostPreviewImage } from '../src/utils/postPreviewImage.js';

const baseUrl = 'https://www.codeplusacademy.in';
const cdnBase = 'https://cdn.codeplusacademy.in';

let passed = 0;
let failed = 0;

function testCase(name, run) {
  try {
    run();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;
    console.error(`[FAIL] ${name}: ${error.message}`);
  }
}

testCase('image posts use the first image in sort_order, not a later item', () => {
  const image = resolvePostPreviewImage({
    type: 'carousel',
    media: [
      { media_type: 'image', media_url: 'https://cdn.example.com/second.webp', sort_order: 2 },
      { media_type: 'image', media_url: 'https://cdn.example.com/first.webp', sort_order: 0 },
    ],
  }, baseUrl);
  assert.equal(image, 'https://cdn.example.com/first.webp');
});

testCase('video posts prefer their poster thumbnail over the video stream', () => {
  const image = resolvePostPreviewImage({
    type: 'video',
    thumbnail_url: 'https://cdn.example.com/video-poster.webp',
    media: [
      { media_type: 'video', media_url: 'https://cdn.example.com/video/master.m3u8', sort_order: 0 },
    ],
  }, baseUrl);
  assert.equal(image, 'https://cdn.example.com/video-poster.webp');
});

testCase('a video stream stored incorrectly in thumbnail_url is never returned as og:image', () => {
  const image = resolvePostPreviewImage({
    type: 'video',
    thumbnail_url: 'https://cdn.example.com/video/master.m3u8',
    media: [
      { media_type: 'video', media_url: 'https://cdn.example.com/video/master.m3u8', sort_order: 0 },
      { media_type: 'image', media_url: 'https://cdn.example.com/fallback-poster.jpg', sort_order: 1 },
    ],
  }, baseUrl);
  assert.equal(image, 'https://cdn.example.com/fallback-poster.jpg');
});

testCase('uploaded files use the first image and skip videos and PDFs', () => {
  const image = resolvePostPreviewImage({
    files: [
      { file_type: 'video/mp4', storage_url: 'https://cdn.example.com/clip.mp4' },
      { file_type: 'application/pdf', storage_url: 'https://cdn.example.com/notes.pdf' },
      { file_type: 'image/jpeg', storage_url: 'https://cdn.example.com/first-photo.jpg' },
      { file_type: 'image/png', storage_url: 'https://cdn.example.com/second-photo.png' },
    ],
  }, baseUrl);
  assert.equal(image, 'https://cdn.example.com/first-photo.jpg');
});

testCase('S3 media URLs are rewritten to the configured CDN', () => {
  const image = resolvePostPreviewImage({
    media: [{
      media_type: 'image',
      media_url: 'https://cpacontentstream.s3.ap-south-1.amazonaws.com/uploads/posts/first.webp',
      sort_order: 0,
    }],
  }, baseUrl);
  assert.equal(image, `${cdnBase}/uploads/posts/first.webp`);
});

testCase('relative upload thumbnails become absolute CDN URLs', () => {
  const image = resolvePostPreviewImage({
    thumbnail_url: '/uploads/posts/cover.webp',
  }, baseUrl);
  assert.equal(image, `${cdnBase}/uploads/posts/cover.webp`);
});

testCase('posts with no usable image do not return a video or document URL', () => {
  const image = resolvePostPreviewImage({
    type: 'video',
    thumbnail_url: 'https://cdn.example.com/clip.mp4',
    media: [{ media_type: 'video', media_url: 'https://cdn.example.com/clip.m3u8' }],
    files: [{ file_type: 'application/pdf', storage_url: 'https://cdn.example.com/notes.pdf' }],
  }, baseUrl);
  assert.equal(image, null);
});

console.log(`\\nPost preview image tests: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exitCode = 1;
