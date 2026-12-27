import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pickVideoSourceUrl,
  isUsableVideoSourceUrl,
  getOrCreateClientOperationId,
  clearClientOperationId,
  nextPollDelayMs,
  resolveProcessingState,
  publishStageLabel,
  POLL_MAX_ATTEMPTS,
  POLL_MAX_DELAY_MS,
} from '../src/utils/uploadPipeline.js';

test('thumbnail is never picked as video source (regression)', () => {
  const post = { thumbnail_url: 'https://cdn.example.com/thumb.jpg', media: [], files: [{ storage_url: 'https://cdn.example.com/thumb.jpg', file_type: 'image/jpeg' }] };
  assert.equal(pickVideoSourceUrl(post), null);
});

test('video media is picked; files[0] image is not a fallback', () => {
  const post = {
    thumbnail_url: 'https://cdn.example.com/t.jpg',
    files: [{ storage_url: 'https://cdn.example.com/t.jpg', file_type: 'image/jpeg' }],
    media: [{ media_type: 'video', media_url: 'https://cdn.example.com/v.mp4' }],
  };
  assert.equal(pickVideoSourceUrl(post), 'https://cdn.example.com/v.mp4');
});

test('video_url equal to thumbnail_url (query differs) is rejected', () => {
  assert.equal(isUsableVideoSourceUrl('https://cdn.example.com/x.mp4?a=1', 'https://cdn.example.com/x.mp4?b=2'), false);
  assert.equal(isUsableVideoSourceUrl('https://cdn.example.com/x.jpg', null), false);
  assert.equal(isUsableVideoSourceUrl('https://cdn.example.com/stream', null), true);
  assert.equal(isUsableVideoSourceUrl('', null), false);
});

test('clientOperationId persists across retries and clears on success', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  let n = 0;
  const gen = () => `uuid-${++n}`;
  const first = getOrCreateClientOperationId(storage, 'social', gen);
  const retry = getOrCreateClientOperationId(storage, 'social', gen);
  assert.equal(first, retry);
  assert.notEqual(getOrCreateClientOperationId(storage, 'video', gen), first);
  clearClientOperationId(storage, 'social');
  assert.notEqual(getOrCreateClientOperationId(storage, 'social', gen), first);
});

test('poll backoff grows and caps', () => {
  assert.equal(nextPollDelayMs(0), 2000);
  assert.ok(nextPollDelayMs(3) > nextPollDelayMs(2));
  assert.equal(nextPollDelayMs(50), POLL_MAX_DELAY_MS);
});

test('processing state: failed, timeout, ready transitions', () => {
  assert.equal(resolveProcessingState({ status: 'failed', videoUrl: null }).kind, 'failed');
  assert.equal(resolveProcessingState({ status: 'processing', videoUrl: null, pollAttempts: POLL_MAX_ATTEMPTS }).kind, 'failed');
  assert.equal(resolveProcessingState({ status: 'processing', videoUrl: null, pollAttempts: 1 }).kind, 'processing');
  assert.equal(resolveProcessingState({ status: '', videoUrl: null }).kind, 'processing');
  assert.equal(resolveProcessingState({ status: 'published', videoUrl: 'https://cdn.example.com/v.m3u8' }).kind, 'ready');
  assert.equal(resolveProcessingState({ status: 'chunking', videoUrl: 'https://cdn.example.com/v.mp4' }).kind, 'processing');
});

test('publish stage labels cover the pipeline', () => {
  for (const s of ['uploading', 'verifying', 'processing', 'published', 'failed']) {
    assert.ok(publishStageLabel(s).length > 0, s);
  }
});
