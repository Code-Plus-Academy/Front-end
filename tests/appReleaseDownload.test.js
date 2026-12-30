import test from 'node:test';
import assert from 'node:assert/strict';
import { formatFileSize, formatPublishedDate, isSafeDownloadUrl, buildDownloadEndpoint, androidRequirement } from '../src/utils/appReleaseDownload.js';

test('formats APK sizes and published dates', () => {
  assert.equal(formatFileSize(1024 * 1024), '1.0 MB');
  assert.equal(formatPublishedDate('2026-12-29T00:00:00Z'), '29 Dec 2026');
});

test('requires HTTPS for production download URLs', () => {
  assert.equal(isSafeDownloadUrl('https://cdn.example.test/focusgram.apk', true), true);
  assert.equal(isSafeDownloadUrl('http://cdn.example.test/focusgram.apk', true), false);
  assert.equal(isSafeDownloadUrl('https://user:pass@cdn.example.test/file.apk', true), false);
});

test('builds download routes only from a valid version code and safe API origin', () => {
  assert.equal(buildDownloadEndpoint('https://api.example.test/api', 24, true), 'https://api.example.test/api/v1/app-releases/android/24/download');
  assert.throws(() => buildDownloadEndpoint('https://api.example.test/api', 0, true), /INVALID_VERSION_CODE/);
  assert.throws(() => buildDownloadEndpoint('http://api.example.test/api', 24, true), /UNSAFE_DOWNLOAD_ENDPOINT/);
});

test('renders minimum SDK as an Android API-level requirement', () => {
  assert.equal(androidRequirement(23), 'Android API level 23 or later');
  assert.equal(androidRequirement(null), 'Android version requirement unavailable');
});
