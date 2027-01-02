import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(r)=>readFileSync(new URL(r,import.meta.url),'utf8');
test('network/search/pencil icons orange primary, not purple',()=>{
 const nav=read('../src/components/layout/Navbar.jsx'), side=read('../src/components/layout/SidebarRail.jsx');
 assert.match(nav,/data-network-header-brand style=\{\{[^}]*color: '#C2410C'/);
 assert.match(nav,/isSearchPage \? '#C2410C'/);
 assert.match(nav,/<Search size=\{22\} strokeWidth=\{2\.2\}[^>]*color: '#C2410C'/);
 assert.match(nav,/<PenSquare size=\{24\} strokeWidth=\{2\} \/>/);
 assert.doesNotMatch(nav,/<Search size=\{22\} style=\{\{ color: '#7C3AED' \}\} \/>/);
 assert.match(side,/data-nav-id=\{item\.id\}/);
 assert.match(side,/\[data-nav-id="network"\] yt-icon \{ background: rgba\(249,115,22,0\.14\); color: #C2410C; \}/);
});
