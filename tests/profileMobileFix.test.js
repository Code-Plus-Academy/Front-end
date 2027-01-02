import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(r)=>readFileSync(new URL(r,import.meta.url),'utf8');
test('profile: bottom clearance, sticky tabs below header, highlights aligned',()=>{
 const p=read('../src/components/profile/MobileProfile.jsx'), h=read('../src/components/profile/ProfileSnippets.jsx'), nav=read('../src/components/layout/MobileBottomNav.jsx'), css=read('../src/index.css');
 assert.match(p,/paddingBottom: "calc\(136px \+ env\(safe-area-inset-bottom\)\)"/);
 assert.match(p,/top: "calc\(var\(--fg-header-h, 52px\) \+ 8px\)"/);
 assert.match(p,/role="tablist"/); assert.match(p,/aria-selected=\{isActive\}/);
 assert.match(h,/padding: '6px 16px 10px'/);
 assert.equal((h.match(/className="hover:scale-105/g)||[]).length,0);
 assert.match(nav,/zIndex: 110/);
 assert.match(css,/consiva.*shield/); assert.match(css,/bottom: calc\(104px/);
});
