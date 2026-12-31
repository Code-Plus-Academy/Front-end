import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  exploreTabFromSearch,
  exploreTabPath,
  MATERIAL_EXPLORE_PATH,
  isExploreMaterialLocation,
  withExploreTab,
} from '../src/lib/exploreTab.js';

test('material and notes aliases open the Notes chip', () => {
  assert.equal(exploreTabFromSearch('?tab=material'), 'Notes');
  assert.equal(exploreTabFromSearch('tab=notes'), 'Notes');
  assert.equal(exploreTabFromSearch('?tab=Material'), 'Notes');
});

test('other tabs parse, unknown/missing returns null', () => {
  assert.equal(exploreTabFromSearch('?tab=deep-bites'), 'Deep Bites');
  assert.equal(exploreTabFromSearch('?tab=quick'), 'Quick Bites');
  assert.equal(exploreTabFromSearch('?tab=articles'), 'Articles');
  assert.equal(exploreTabFromSearch('?tab=bogus'), null);
  assert.equal(exploreTabFromSearch(''), null);
  assert.equal(exploreTabFromSearch(null), null);
});

test('paths round-trip', () => {
  assert.equal(MATERIAL_EXPLORE_PATH, '/explore?tab=material');
  assert.equal(exploreTabPath('Deep Bites'), '/explore?tab=deep-bites');
  assert.equal(exploreTabFromSearch(exploreTabPath('Notes').split('?')[1]), 'Notes');
});

test('material location detection for sidebar active state', () => {
  assert.equal(isExploreMaterialLocation('/explore', '?tab=material'), true);
  assert.equal(isExploreMaterialLocation('/explore', '?tab=articles'), false);
  assert.equal(isExploreMaterialLocation('/notes', ''), false);
});

test('withExploreTab preserves other params', () => {
  assert.equal(withExploreTab('/explore', '?q=api', 'Notes'), '/explore?q=api&tab=material');
  assert.equal(withExploreTab('/explore', '?q=api&tab=material', 'Articles'), '/explore?q=api&tab=articles');
});
