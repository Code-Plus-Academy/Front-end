import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { columnsFor, contentWidthFor } from '../src/utils/responsiveGrid.js';
const read=(r)=>readFileSync(new URL(r,import.meta.url),'utf8');
test('columns from content width, card width sane',()=>{
 for(const vw of [1280,1366,1440,1920]){const cw=contentWidthFor(vw),c=columnsFor(cw,'wide'),w=(cw-(c-1)*16)/c;assert.ok(w>=240&&w<=360,`${vw} card ${w}`);}
});
test('network chat keeps header + collapsed rail, hides chats pane',()=>{
 const social=read('../src/views/Social.jsx'),wrap=read('../src/components/layout/RouteWrappers.jsx'),side=read('../src/components/layout/SidebarRail.jsx');
 assert.match(social,/setChromeMode\(chatOpen \? 'chat' : 'full'\)/);
 assert.doesNotMatch(social,/setChromeVisible\(false\)/);
 assert.match(social,/display: chatOpen \? 'none' : 'flex'/);
 assert.match(wrap,/forceCollapsed=\{chatMode\}/);
 assert.match(side,/label: 'Network'/);
});
test('wallpaper cover + sticker cap',()=>{
 assert.match(read('../src/components/direct/WallpaperPickerModal.jsx'),/backgroundSize: wp\.fit === 'tile'/);
 assert.match(read('../src/components/direct/media/StickerMessageCard.jsx'),/min\(160px, 42vw\)/);
});
test('explore pills are sole header, no duplicate section label',()=>{
 const explore=read('../src/views/Explore.jsx'),row=read('../src/components/videos/VideoShortsRow.jsx');
 assert.doesNotMatch(explore,/<SectionLabel>(Deep Bites|Quick Bites|Material|Articles)<\/SectionLabel>/);
 assert.match(explore,/role="tabpanel" aria-label=\{CHIP_LABEL\[activeChip\] \|\| activeChip\}/);
 assert.match(row,/\{variant === 'all' && <SectionHeader[^>]*label="Quick Bites"/);
});

test('pr167 followup: solid sticky, honest duration, network height/header',()=>{
 const explore=read('../src/views/Explore.jsx'),card=read('../src/components/videos/VideoCard.jsx'),social=read('../src/views/Social.jsx'),nav=read('../src/components/layout/Navbar.jsx'),side=read('../src/components/layout/SidebarRail.jsx'),css=read('../src/index.css'),dock=read('../src/components/direct/FloatingMessageDock.jsx');
 assert.match(explore,/background: t\.bg,/); assert.doesNotMatch(explore,/rgba\(248,250,252,0\.88\)/);
 assert.match(card,/0\+:0\{2\}/); assert.match(card,/Play video/);
 assert.match(social,/calc\(100dvh - var\(--fg-header-h/); assert.doesNotMatch(social,/^\s+Network\n\s+<\/h1>/m);
 assert.doesNotMatch(nav,/network-complete-rounded/); assert.match(css,/\.material-symbols-rounded\{display:inline-block;width:1em/);
 assert.match(dock,/startsWith\('\/explore'\)/); assert.match(side,/Manage profile/);
 assert.doesNotMatch(side,/hub-sidebar-footer \{ display: none/);
});
