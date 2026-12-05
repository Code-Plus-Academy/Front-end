import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMediaUrl } from '../src/utils/mediaClassifier.js';

test('rejects YouTube Shorts URLs instead of routing them to video import', () => {
  for (const url of [
    'https://www.youtube.com/shorts/abcdefghijk',
    'https://youtube.com/shorts/abcdefghijk?feature=share',
    'https://m.youtube.com/shorts/abcdefghijk',
  ]) {
    const result = classifyMediaUrl(url);
    assert.equal(result.isValid, false, url);
    assert.equal(result.provider, 'youtube', url);
    assert.equal(result.type, 'unsupported', url);
    assert.match(result.error, /YouTube Shorts links cannot be imported/i, url);
  }
});

test('continues accepting standard long-form YouTube watch URLs', () => {
  const result = classifyMediaUrl('https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(result.isValid, true);
  assert.equal(result.type, 'video');
  assert.equal(result.targetWorkflow, 'video');
  assert.equal(result.mediaId, 'abcdefghijk');
});

test('continues accepting standard youtu.be long-form URLs', () => {
  const result = classifyMediaUrl('https://youtu.be/abcdefghijk');
  assert.equal(result.isValid, true);
  assert.equal(result.type, 'video');
  assert.equal(result.canonicalUrl, 'https://www.youtube.com/watch?v=abcdefghijk');
});
