import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(r)=>readFileSync(new URL(r,import.meta.url),'utf8');
test('top nav shows FocusGram name wordmark, not logo icon',()=>{
 const nav=read('../src/components/layout/Navbar.jsx');
 assert.match(nav,/data-focusgram-wordmark/);
 assert.match(nav,/<FocusGramBrand size=\{30\} wordmarkHeight=\{28\} showIcon=\{false\} showWordmark showSubtitle=\{false\} \/>/);
 assert.doesNotMatch(nav,/aria-hidden="true" style=\{\{ width: 4 \}\}/);
});
test('story row is borderless: no card, dashed ring or gradient ring',()=>{
 const story=read('../src/components/stories/StoryBar.jsx');
 assert.match(story,/data-story-row="borderless"/);
 assert.doesNotMatch(story,/2px dashed/);
 assert.doesNotMatch(story,/conic-gradient/);
 assert.doesNotMatch(story,/--shadow-card/);
 assert.match(story,/linear-gradient\(135deg,#7A00FF,#2563EB\)/);
 assert.doesNotMatch(story,/#F97316|249,115,22/);
});
