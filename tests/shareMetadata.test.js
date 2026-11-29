import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPostShareMetadata,
  buildUnavailablePostMetadata,
  selectPostShareImage,
  toAbsoluteHttpUrl,
} from '../src/lib/shareMetadata.js';

const baseUrl = 'https://www.codeplusacademy.in';

test('prefers a post thumbnail when one exists', () => {
  assert.equal(
    selectPostShareImage({ thumbnail_url: 'https://cdn.example.com/thumb.jpg', media: [{ media_type: 'image', media_url: 'https://cdn.example.com/first.png' }] }, baseUrl),
    'https://cdn.example.com/thumb.jpg',
  );
});

test('uses the first ordered image for a carousel when thumbnail is absent', () => {
  const post = {
    media: [
      { media_type: 'image', media_url: 'https://cdn.example.com/second.jpg', sort_order: 2 },
      { media_type: 'image', media_url: 'https://cdn.example.com/first.jpg', sort_order: 1 },
    ],
  };
  assert.equal(selectPostShareImage(post, baseUrl), 'https://cdn.example.com/first.jpg');
});

test('does not use a video URL as the social preview image', () => {
  const post = { type: 'video', media: [{ media_type: 'video', media_url: 'https://cdn.example.com/video.mp4' }] };
  assert.equal(selectPostShareImage(post, baseUrl), null);
});

test('uses image file storage URLs as a final image fallback', () => {
  const post = { files: [{ file_type: 'image/jpeg', storage_url: '/uploads/post.jpg' }] };
  assert.equal(selectPostShareImage(post, baseUrl), 'https://www.codeplusacademy.in/uploads/post.jpg');
});

test('rejects non-http image schemes', () => {
  assert.equal(toAbsoluteHttpUrl('javascript:alert(1)', baseUrl), null);
  assert.equal(toAbsoluteHttpUrl('data:image/png;base64,abc', baseUrl), null);
});

test('generates complete post-specific Open Graph and Twitter metadata', () => {
  const metadata = buildPostShareMetadata(
    { title: 'A post', description: 'A useful post', media: [{ media_type: 'image', media_url: 'https://cdn.example.com/post.jpg' }] },
    { id: 'post-123', baseUrl },
  );
  assert.equal(metadata.openGraph.title, 'A post');
  assert.equal(metadata.openGraph.description, 'A useful post');
  assert.equal(metadata.openGraph.url, 'https://www.codeplusacademy.in/posts/post-123');
  assert.equal(metadata.openGraph.images[0].url, 'https://cdn.example.com/post.jpg');
  assert.equal(metadata.twitter.images[0], 'https://cdn.example.com/post.jpg');
});

test('unavailable posts do not inherit the generic website preview image', () => {
  const metadata = buildUnavailablePostMetadata({ id: 'missing', baseUrl });
  assert.deepEqual(metadata.openGraph.images, []);
  assert.deepEqual(metadata.twitter.images, []);
  assert.deepEqual(metadata.robots, { index: false, follow: false });
});
