import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CREATE_TYPES, isProfessionalAccount, visibleCreateTypes,
  resolveCreateType, nextPillIndex,
} from '../src/lib/createContentTypes.js';

test('five types in founder order with official icon mapping', () => {
  assert.deepEqual(CREATE_TYPES.map(t => t.key), ['post', 'quick', 'deep', 'material', 'article']);
  assert.deepEqual(CREATE_TYPES.map(t => t.iconType), [null, 'quick', 'deep', 'material', 'articles']);
});

test('unknown/missing account type is Personal, never Professional', () => {
  assert.equal(isProfessionalAccount(null), false);
  assert.equal(isProfessionalAccount({}), false);
  assert.equal(isProfessionalAccount({ account_type: 'personal' }), false);
  assert.equal(isProfessionalAccount({ account_type: 'professional' }), true);
  assert.equal(isProfessionalAccount({ role: 'admin' }), true);
});

test('Personal sees only Post; Professional sees all five', () => {
  assert.deepEqual(visibleCreateTypes(false).map(t => t.key), ['post']);
  assert.equal(visibleCreateTypes(true).length, 5);
});

test('resolve: quick/deep map to video tab + content_type', () => {
  assert.deepEqual(
    (({ tab, contentType, action }) => ({ tab, contentType, action }))(resolveCreateType('quick', true)),
    { tab: 'video', contentType: 'short', action: 'select' });
  assert.equal(resolveCreateType('deep', true).contentType, 'long');
  assert.equal(resolveCreateType('post', false).tab, 'social');
});

test('resolve: article opens Studio, material is coming-soon action', () => {
  assert.equal(resolveCreateType('article', true).action, 'open-studio');
  assert.equal(resolveCreateType('material', true).action, 'material-soon');
});

test('resolve: Personal cannot activate Professional types; unknown key null', () => {
  for (const k of ['quick', 'deep', 'material', 'article']) {
    assert.equal(resolveCreateType(k, false), null);
  }
  assert.equal(resolveCreateType('nope', true), null);
});

test('keyboard: arrows wrap, Home/End jump, other keys stay', () => {
  assert.equal(nextPillIndex(0, 'ArrowRight', 5), 1);
  assert.equal(nextPillIndex(4, 'ArrowRight', 5), 0);
  assert.equal(nextPillIndex(0, 'ArrowLeft', 5), 4);
  assert.equal(nextPillIndex(3, 'Home', 5), 0);
  assert.equal(nextPillIndex(1, 'End', 5), 4);
  assert.equal(nextPillIndex(2, 'Enter', 5), 2);
  assert.equal(nextPillIndex(2, 'ArrowRight', 0), 0);
});
