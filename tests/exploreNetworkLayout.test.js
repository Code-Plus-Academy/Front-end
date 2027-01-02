import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { columnsFor, contentWidthFor } from '../src/utils/responsiveGrid.js';
const read=(r)=>readFileSync(new URL(r,import.meta.url),'utf8');
test('columns from content width, card width sane',()=>{
 for(const vw of [1280,1366,1440,1920]){const cw=contentWidthFor(vw),c=columnsFor(cw,'wide'),w=(cw-(c-1)*16)/c;assert.ok(w>=240&&w<=360,`${vw} card ${w}`);}
});
test('network chat keeps header + collapsed rail + other user list',()=>{
 const social=read('../src/views/Social.jsx'),wrap=read('../src/components/layout/RouteWrappers.jsx'),side=read('../src/components/layout/SidebarRail.jsx');
 assert.match(social,/setChromeMode\(chatOpen \? 'chat' : 'full'\)/);
 assert.doesNotMatch(social,/setChromeVisible\(false\)/);
 assert.doesNotMatch(social,/display: chatOpen \? 'none' : 'flex'/); assert.match(social,/aria-label="Chat list"/);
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
 assert.match(nav,/network-complete-rounded\.svg/);
 assert.match(social,/overflowY: isChatActive \? 'hidden' : 'auto'/); assert.match(social,/background: isChipActive \? '#6D28D9'/); assert.doesNotMatch(social,/#C2410C|#EA580C/); assert.match(css,/\.material-symbols-rounded\{display:inline-block;width:1em/);
 assert.match(dock,/startsWith\('\/explore'\)/); assert.doesNotMatch(side,/Manage profile/);
 assert.doesNotMatch(side,/hub-sidebar-footer \{ display: none/);
});

test('live audit: clap crisp, solid header, mobile nav, honest badge, name, skeleton',()=>{
 const clap=read('../src/components/icons/ClapIcon.jsx'),nav=read('../src/components/layout/Navbar.jsx'),css=read('../src/index.css'),social=read('../src/views/Social.jsx'),ctx=read('../src/context/NotificationContext.jsx'),side=read('../src/components/layout/SidebarRail.jsx'),wrap=read('../src/components/layout/RouteWrappers.jsx');
 assert.match(clap,/viewBox="500 260 3050 3380"/); assert.doesNotMatch(clap,/4400\.0 5400\.0/);
 assert.doesNotMatch(nav,/glass-nav-explore \{ background: color-mix/);
 assert.match(css,/\.hide-desktop, \.mobile-bottom-nav \{ display: none !important; \}/);
 assert.match(ctx,/reconcileUnreadMessages/); assert.match(social,/reconcileUnreadMessages\(\[\.\.\.convs, \.\.\.reqsList\]/);
 assert.match(side,/WebkitLineClamp: 2/); assert.match(wrap,/aria-label="Loading"/);
});

test('pr169 live fails: filled clap, full-height solid header, inbox badge, boot skeleton',()=>{
 const clap=read('../src/components/icons/ClapIcon.jsx'),nav=read('../src/components/layout/Navbar.jsx'),ctx=read('../src/context/NotificationContext.jsx'),layout=read('../app/layout.jsx');
 assert.match(clap,/strokeWidth="70"/); assert.doesNotMatch(clap,/strokeWidth=\{filled/); assert.match(clap,/fill=\{filled \?/);
 assert.doesNotMatch(nav,/gradient-border/); assert.match(nav,/height: var\(--fg-header-h, 94px\) !important/); assert.match(nav,/backgroundColor: 'var\(--surface\)'/);
 assert.doesNotMatch(ctx,/setUnreadMessages\(Number\(counts\.unread_messages/); assert.match(ctx,/getGraphQLDirectInbox\(\)/); assert.match(ctx,/getGraphQLDirectRequests\(\)/);
 assert.match(layout,/fg-boot/); assert.doesNotMatch(layout,/Suspense fallback=\{null\}/);
});

test('network sidebar auto-collapses on chat open, expand retained',()=>{
 const social=read('../src/views/Social.jsx'),side=read('../src/components/layout/SidebarRail.jsx'),wrap=read('../src/components/layout/RouteWrappers.jsx');
 assert.match(social,/onChatActiveChange\?\.\(chatOpen\)/);
 assert.match(social,/const chatActive = isChatActive \|\| embeddedChatOpen/);
 assert.match(social,/onChatActiveChange=\{setEmbeddedChatOpen\}/);
 assert.match(wrap,/forceCollapsed=\{chatMode\}/);
 assert.match(side,/forceOverride/); assert.match(side,/hoverExpanded = collapsed && hovering/);
});

test('header solid full width: surface fallback + tokens import order',()=>{
 const nav=read('../src/components/layout/Navbar.jsx'),css=read('../src/index.css');
 assert.match(nav,/backgroundColor: 'var\(--surface, #ffffff\)'/);
 assert.match(nav,/html\[data-theme="dark"\] \.glass-nav-explore/);
 assert.ok(css.indexOf("@import './styles/tokens.css'") < css.indexOf('.material-symbols-rounded{'));
});

test('pr172 regressions: sidebar below solid header, card title typography',()=>{
 const side=read('../src/components/layout/SidebarRail.jsx'),card=read('../src/components/videos/VideoCard.jsx');
 assert.match(side,/top: 'calc\(var\(--fg-header-h, 94px\) \+ 12px\)'/);
 assert.doesNotMatch(side,/top: 72,/);
 assert.match(card,/fontFamily: "'Manrope', 'Inter', system-ui, sans-serif", letterSpacing: '0\.005em', wordSpacing: '0\.08em'/);
 assert.match(card,/text-base font-semibold text-slate-900/);
});

test('material/article cards: honest cover, Material label, ratios, actions, nav padding',()=>{
 const explore=read('../src/views/Explore.jsx');
 assert.match(explore,/GENERIC_COVER_RE/); assert.match(explore,/honestCover\(note\.thumbnail_url/);
 assert.doesNotMatch(explore,/badgeLabel = .*'NOTES'/); assert.match(explore,/'Material'/);
 assert.match(explore,/aspectRatio: '16 \/ 9'/); assert.match(explore,/width: 160, height: 90/);
 assert.match(explore,/aria-label="Save article"/); assert.match(explore,/aria-label="Share material"/);
 assert.match(explore,/scrollPaddingInline: 16/);
 assert.match(explore,/calc\(112px \+ env\(safe-area-inset-bottom\)\)/);
 assert.doesNotMatch(explore,/Notes & Study Material/);
});

test('explore sticky tab strip solid above card badges, below header/sidebar',()=>{
 const explore=read('../src/views/Explore.jsx');
 assert.match(explore,/zIndex: 60,/);
 assert.doesNotMatch(explore,/top: 'var\(--fg-header-h, 94px\)',\s+zIndex: 10,/);
 assert.match(explore,/top: 'calc\(var\(--fg-header-h, 94px\) - 1px\)'/);
 assert.match(explore,/isolation: 'isolate',\s+opacity: 1,\s+background: t\.bg,\s+backgroundColor: t\.bg,\s+backdropFilter: 'none'/);
 assert.match(explore,/overflow: 'clip',/);
});

test('material/article improve: varied cover, honest filter, meta, icons, skeleton, sidebar sync',()=>{
 const explore=read('../src/views/Explore.jsx'),side=read('../src/components/layout/SidebarRail.jsx');
 assert.match(explore,/coverGradient\(note\.id/); assert.match(explore,/coverGradient\(article\.id/);
 assert.doesNotMatch(explore,/OfficialTypeIcon type="material" size=\{44\} \/><span[^>]*>\{note\.title\}/);
 assert.match(explore,/subjectOf\(note\) \|\| fileMeta\(note\)\[0\]/); assert.match(explore,/function fileMeta/);
 assert.match(explore,/plural\(note\.download_count, 'download', 'downloads'\)/);
 assert.match(explore,/JUNK_TITLE_RE/); assert.match(explore,/honestItems\(notesTab\)/); assert.match(explore,/honestItems\(articles\)/);
 assert.doesNotMatch(explore,/ClapIcon size=\{45\}/); assert.match(explore,/Bookmark size=\{20\} strokeWidth=\{2\}/);
 assert.match(explore,/aria-label="Loading material"/); assert.match(explore,/aria-label="Loading articles"/);
 assert.match(explore,/tags\.slice\(0, 1\)/); assert.match(explore,/readMins\(article\)/);
 assert.match(explore,/withExploreTab\(location\.pathname, location\.search, chip\)/);
 assert.match(side,/isExploreMaterialLocation\(location\.pathname, location\.search\)/);
});

test('pr177 remaining: excerpt/tags mapping, time spacing, dark clap, material skeleton, junk filter all surfaces',()=>{
 const explore=read('../src/views/Explore.jsx'),adapter=read('../src/api/searchV2Adapter.js');
 assert.match(explore,/function articleExcerpt/); assert.match(explore,/article\.snippet/); assert.match(explore,/metadata\.excerpt/);
 assert.match(explore,/function articleTags/); assert.match(explore,/article\.keywords/); assert.match(explore,/const desc  = articleExcerpt\(article\)/);
 assert.match(adapter,/excerpt: item\.excerpt \|\| item\.description \|\| item\.snippet/);
 assert.match(adapter,/tags: meta\.tags \|\| meta\.topics \|\| meta\.keywords/);
 assert.match(explore,/months === 1 \? 'month' : 'months'/); assert.doesNotMatch(explore,/mo ago/);
 assert.match(explore,/ClapIcon size=\{26\} width=\{24\} height=\{26\}/); assert.match(explore,/#334155/);
 assert.match(explore,/useState\(true\);\s+const \[notesLoaded/); assert.match(explore,/notesLoading \|\| !notesLoaded/);
 assert.match(explore,/untitled\(\[\\s_-\]\+\(article/); assert.match(explore,/beta\[\\s_-\]\*/);
 assert.match(explore,/honestItems\(articlesList\)/); assert.match(explore,/honestItems\(searchSectionItems\)/);
 assert.match(explore,/articles=\{honestItems\(articles\)\}/);
});

test('pr178 followup: excerpt enrichment, malformed tags, fixed rows, material skeleton, dark clap',()=>{
 const explore=read('../src/views/Explore.jsx'),adapter=read('../src/api/searchV2Adapter.js'),clap=read('../src/components/icons/ClapIcon.jsx');
 assert.match(explore,/rawArticles\.some\(a => !articleExcerpt\(a\)\)/);
 assert.match(explore,/api\.get\(`\/articles\/by\/\$\{username\}`\)/);
 assert.match(explore,/function normalizeTagList/); assert.match(adapter,/export function normalizeTagList/);
 assert.match(adapter,/export function articleExcerptOf/); assert.match(explore,/blockExcerpt/);
 assert.match(explore,/height: 24, minHeight: 24/); assert.match(explore,/minHeight: '3em'/);
 assert.match(explore,/function MaterialCardSkeleton/); assert.match(explore,/<MaterialCardSkeleton key=\{i\}/);
 assert.match(clap,/strokeWidth="70"/); assert.match(clap,/opacity: 1/);
});

test('polish: broken cover fallback, readtime dedupe, tag +n, generic excerpt',()=>{
 const explore=read('../src/views/Explore.jsx');
 assert.match(explore,/coverBroken/); assert.match(explore,/onError=\{\(\) => setCoverBroken\(true\)\}/);
 assert.match(explore,/e\.currentTarget\.style\.display = 'none'/);
 assert.equal((explore.match(/min read/g)||[]).length,2);
 assert.match(explore,/\+\{tags\.length - 1\}/); assert.match(explore,/GENERIC_EXCERPT_RE/); assert.match(explore,/isGenericExcerpt\(clean, article\.title\)/);
});

test('final polish: deep bites bookmark unify, one full tag +n, metadata no truncation',()=>{
 const explore=read('../src/views/Explore.jsx'),card=read('../src/components/videos/VideoCard.jsx');
 assert.match(card,/Bookmark size=\{20\} strokeWidth=\{2\}/); assert.doesNotMatch(card,/SaveIcon/);
 assert.match(explore,/tags\.slice\(0, 1\)/); assert.match(explore,/calc\(100% - 54px\)/); assert.doesNotMatch(explore,/maxWidth: '42%'/);
 assert.doesNotMatch(explore,/\{\[article\.creator_username \? `@\$\{article\.creator_username\}` : '', article\.view_count/);
 assert.match(explore,/fileMeta\(note\)\[0\] \|\| ''/);
});

test('network header uses network svg wordmark, no FocusGram logo',()=>{
 const nav=read('../src/components/layout/Navbar.jsx');
 assert.match(nav,/isNetworkPage \? \(\s+<span data-network-header-brand/);
 assert.match(nav,/aria-label=\{isNetworkPage \? 'Network'/);
 assert.match(nav,/<circle cx="5" cy="6"/);
 assert.ok(nav.indexOf('data-network-header-brand') < nav.indexOf('<FocusGramBrand size={34}'));
});

test('network brand bigger, tighter chat spacing, FocusGram brand colours (orange is Studio)',()=>{
 const nav=read('../src/components/layout/Navbar.jsx'),social=read('../src/views/Social.jsx'),input=read('../src/components/direct/MessageInput.jsx');
 assert.match(nav,/network-complete-rounded\.svg" alt="Network" style=\{\{ height: 40/);
 assert.match(nav,/fg-header-logo-network \{ transform: none/);
 assert.match(social,/margin: '4px 10px 0'/); assert.match(social,/padding: '8px 12px 16px 12px'/);
 assert.match(social,/linear-gradient\(135deg, #7A00FF 0%, #2563EB 100%\)/);
 assert.doesNotMatch(social,/#C2410C|#EA580C|#F97316/);
 assert.match(input,/linear-gradient\(135deg, #7A00FF 0%, #2563EB 100%\)/);
 assert.doesNotMatch(input,/orange|#C2410C/);
 assert.doesNotMatch(nav,/#C2410C|249,115,22/);
 // gap regression: chat overlay absolute top-0 inside .network-mobile, not fixed+header-h (double offset)
 assert.match(social,/mobile-chat-overlay"\n        style=\{\{[\s\S]*?position: 'absolute',\n          top: 0,/);
 assert.doesNotMatch(social,/mobile-chat-overlay"\n        style=\{\{\n          position: 'fixed',\n          top: 'var\(--fg-header-h/);
});

test('network header search replaces universal search, no duplicate below',()=>{
 const nav=read('../src/components/layout/Navbar.jsx'),social=read('../src/views/Social.jsx');
 assert.match(nav,/to=\{isNetworkPage \? '\/network\/search\?=' : '\/search\?focus=1'\}/);
 assert.match(nav,/data-network-chat-search/);
 assert.match(nav,/aria-label=\{isNetworkPage \? 'Search friends' : 'Open search'\}/);
 assert.doesNotMatch(social,/aria-label="Search friends" title="Search friends"/);
 assert.match(social,/aria-label="New message"/);
});
