import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../src/components/attendance/AttendanceDashboard.jsx', import.meta.url), 'utf8');
const boundary = readFileSync(new URL('../src/components/providers/GlobalErrorBoundary.jsx', import.meta.url), 'utf8');

test('attendance tab normalizer is defined before use', () => {
  const definition = dashboard.indexOf('function normalizeTabId(tabId)');
  const use = dashboard.indexOf('useState(() => normalizeTabId(initialTab))');
  assert.ok(definition >= 0, 'normalizeTabId must be defined');
  assert.ok(use > definition, 'normalizeTabId must be defined before the hook that calls it');
  assert.match(dashboard, /tab\.aliases\.includes\(value\)/);
  assert.match(dashboard, /return match \? match\.id : 'recent'/);
});

test('generic render errors do not masquerade as an application update', () => {
  assert.match(boundary, /isChunkLoadError\(this\.state\.error\) \? 'Application Updated' : 'Something went wrong'/);
  assert.match(boundary, /isChunkLoadError\(this\.state\.error\) \? this\.handleReload : this\.handleRetry/);
  assert.doesNotMatch(boundary, /msg\.includes\('text\/plain'\)/);
});
