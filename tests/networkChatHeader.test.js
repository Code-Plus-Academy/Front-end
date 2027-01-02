import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(r)=>readFileSync(new URL(r,import.meta.url),'utf8');
test('chat header: offline dot not green, no blank header gap',()=>{
 const s=read('../src/views/Social.jsx');
 assert.match(s,/background: \(other\.is_active \?\? other\.isActive\) \? '#22c55e' : '#94a3b8'/);
 assert.doesNotMatch(s,/var\(--fg-header-h, 94px\)/);
 assert.doesNotMatch(s,/var\(--fg-header-h, 58px\)/);
 assert.match(s,/margin: '6px 12px 2px'/);
});
test('network list bottom-nav padding single clearance',()=>{
 const s=read('../src/views/Social.jsx');
 assert.match(s,/8px 16px calc\(112px \+ env\(safe-area-inset-bottom\)\)/);
 assert.doesNotMatch(s,/paddingBottom: isChatActive \? 0 : 80/);
});
