import {readFileSync} from 'node:fs';import assert from 'node:assert';
const nav=readFileSync(new URL('../src/components/layout/MobileBottomNav.jsx',import.meta.url),'utf8');
const social=readFileSync(new URL('../src/views/Social.jsx',import.meta.url),'utf8');
assert.match(nav,/createPortal/);assert.match(nav,/document\.body/);assert.match(nav,/data-network-floating-nav/);
assert.match(social,/calc\(148px \+ env\(safe-area-inset-bottom\)\)/);
console.log('ok');
assert.match(nav,/data-nav-shrunk/);assert.match(nav,/capture: true/);assert.match(nav,/scale\(0\.92\)/);
