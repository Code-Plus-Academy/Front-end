import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const social = readFileSync(new URL('../src/views/Social.jsx', import.meta.url), 'utf8');
const wrap = readFileSync(new URL('../src/components/layout/RouteWrappers.jsx', import.meta.url), 'utf8');
assert.match(social, /data-username-pill="floating"/);
assert.match(social, /setChatScreen\('contact'\)/);
assert.doesNotMatch(social, /<Link to=\{`\/u\/\$\{other\.username\}`\} style=\{\{ display: 'flex', alignItems: 'center', gap: 8/);
assert.match(social, /data-chat-menu="dropdown"/);
for (const label of ['Voice Call','Video Call','Contact Info','Saved Replies','Starred Messages','Media, Links & Docs','Chat Wallpaper','Notification Settings','Advanced Chat Privacy','Clear Chat'])
  assert.ok(social.includes(label), label);
for (const s of ['contact','wallpaper','privacy','media','starred','notifications','search','saved'])
  assert.ok(social.includes(`screen === '${s}'`), s);
assert.match(social, /Set for \{other/);
assert.match(social, /Set as Default for All Chats/);
assert.match(social, /cpa_chat_wallpaper_\$\{conversationId\}/);
assert.match(wrap, /height: '100dvh'/);
assert.doesNotMatch(wrap, /height: '100lvh'/);
console.log('networkContactInfo: ok');
