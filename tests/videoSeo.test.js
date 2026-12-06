import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVideoJsonLd, buildVideoSitemap, buildVideoSitemapIndex, durationToISO8601,
  isDirectVideoUrl, isHlsVideoUrl, isShortVideo, resolveVideoMedia, toAbsoluteHttpUrl,
} from '../src/lib/videoSeo.js';

const baseUrl = 'https://www.codeplusacademy.in';
const video = {
  id: '7d1c99ac-40c5-4cbf-ae7f-0a2f68c6e2fd', title: 'HLS delivery design',
  description: 'A practical video on resilient media delivery.', content_type: 'long',
  video_url: 'https://cdn.codeplusacademy.in/videos/hls-delivery/master.m3u8',
  thumbnail_url: 'https://cdn.codeplusacademy.in/thumbs/hls-delivery.webp',
  created_at: '2026-11-30T10:30:00.000Z', updated_at: '2026-12-01T10:30:00.000Z', duration: 245,
};

test('canonical content_type takes precedence over the legacy is_short flag', () => {
  assert.equal(isShortVideo({ content_type: 'long', is_short: true }), false);
  assert.equal(isShortVideo({ content_type: 'short', is_short: false }), true);
  assert.equal(isShortVideo({ content_type: null, is_short: true }), true);
});

test('direct file classification is strict and excludes page URLs and executable schemes', () => {
  assert.equal(isDirectVideoUrl('https://cdn.example.com/clip.mp4?sig=x'), true);
  assert.equal(isDirectVideoUrl('https://cdn.example.com/watch/123'), false);
  assert.equal(isDirectVideoUrl('javascript:alert(1)'), false);
  assert.equal(isHlsVideoUrl('https://cdn.example.com/master.m3u8?sig=x'), true);
});

test('relative and S3 thumbnail URLs are normalized to an HTTP CDN URL', () => {
  assert.equal(toAbsoluteHttpUrl('/uploads/thumb.jpg', baseUrl), 'https://cdn.codeplusacademy.in/uploads/thumb.jpg');
  assert.equal(toAbsoluteHttpUrl('javascript:alert(1)', baseUrl), null);
});

test('YouTube embed metadata contains a real player URL, not the watch-page URL', () => {
  const media = resolveVideoMedia({ video_url: 'https://www.youtube.com/watch?v=abcdefghijk', source_platform: 'youtube' }, baseUrl);
  assert.equal(media.contentUrl, null);
  assert.equal(media.embedUrl, 'https://www.youtube.com/embed/abcdefghijk?rel=0&modestbranding=1');
  assert.notEqual(media.embedUrl, baseUrl + '/videos/' + video.id);
});

test('HLS metadata points at a distinct FocusGram embed player page', () => {
  const media = resolveVideoMedia(video, baseUrl);
  assert.equal(media.contentUrl, null);
  assert.equal(media.embedUrl, baseUrl + '/embed/videos/' + video.id);
});

test('VideoObject is omitted unless real name, thumbnail, upload date and playback location exist', () => {
  assert.equal(buildVideoJsonLd({ ...video, thumbnail_url: null }, { baseUrl }), null);
  assert.equal(buildVideoJsonLd({ ...video, created_at: null }, { baseUrl }), null);
  assert.equal(buildVideoJsonLd({ ...video, video_url: 'https://example.com/watch/123' }, { baseUrl }), null);
});

test('HLS VideoObject carries the real thumbnail, first-published date and distinct embed URL', () => {
  const data = buildVideoJsonLd(video, { baseUrl });
  assert.equal(data['@type'], 'VideoObject');
  assert.equal(data.url, baseUrl + '/videos/' + video.id);
  assert.equal(data.uploadDate, video.created_at);
  assert.equal(data.embedUrl, baseUrl + '/embed/videos/' + video.id);
  assert.equal(data.thumbnailUrl[0], video.thumbnail_url);
  assert.equal(data.duration, 'PT4M5S');
});

test('duration conversion handles MM:SS, HH:MM:SS and numeric seconds', () => {
  assert.equal(durationToISO8601('45:30'), 'PT45M30S');
  assert.equal(durationToISO8601('1:02:15'), 'PT1H2M15S');
  assert.equal(durationToISO8601(65), 'PT1M5S');
  assert.equal(durationToISO8601('not-a-duration'), null);
});

test('video sitemap XML emits content_loc for files and player_loc for HLS embeds and escapes text', () => {
  const xml = buildVideoSitemap(baseUrl, [{ ...video, title: 'HLS & CDN <delivery>', description: 'A <video> sitemap & indexing guide.' }]);
  assert.match(xml, /xmlns:video="http:\/\/www\.google\.com\/schemas\/sitemap-video\/1\.1"/);
  assert.match(xml, /<video:player_loc>https:\/\/www\.codeplusacademy\.in\/embed\/videos\//);
  assert.match(xml, /HLS &amp; CDN &lt;delivery&gt;/);
  assert.match(xml, /<video:thumbnail_loc>/);
});

test('video sitemap index exposes every numbered page', () => {
  const xml = buildVideoSitemapIndex(baseUrl, 3);
  assert.match(xml, /<sitemapindex/);
  assert.match(xml, /video-sitemaps\/1/);
  assert.match(xml, /video-sitemaps\/3/);
});
