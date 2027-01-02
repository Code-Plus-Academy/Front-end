import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(r)=>readFileSync(new URL(r,import.meta.url),'utf8');
// Orange is Studio-only; FocusGram/Network brand is purple/blue (#6D28D9, #7A00FF->#2563EB).
test('network/search/pencil icons brand purple, no Studio orange',()=>{
 const nav=read('../src/components/layout/Navbar.jsx'), side=read('../src/components/layout/SidebarRail.jsx');
 assert.match(nav,/data-network-header-brand/);
 assert.match(nav,/isSearchPage \? '#6D28D9'/);
 assert.match(nav,/<Search size=\{22\} strokeWidth=\{2\.2\}[^>]*color: '#6D28D9'/);
 assert.match(nav,/<PenSquare size=\{24\} strokeWidth=\{2\} \/>/);
 assert.doesNotMatch(nav,/#C2410C|#EA580C|#F97316|249,115,22/);
 assert.match(side,/data-nav-id=\{item\.id\}/);
 assert.match(side,/\[data-nav-id="network"\] yt-icon \{ background: rgba\(109,40,217,0\.12\); color: #6D28D9; \}/);
 assert.doesNotMatch(side,/#C2410C|#EA580C|#F97316|249,115,22/);
});
