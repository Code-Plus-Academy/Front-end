const fs=require('fs'),assert=require('assert');
const social=fs.readFileSync('src/views/Social.jsx','utf8');
const input=fs.readFileSync('src/components/direct/MessageInput.jsx','utf8');
assert.match(social,/createPortal\(/);
assert.match(social,/data-chat-overlay="fixed-portal"/);
assert.match(social,/position: 'fixed',\s*\n\s*top: 'var\(--fg-header-h, 56px\)'/);
assert.match(input,/baseline = diff/);
assert.match(input,/diff - baseline/);
console.log('networkBottomGap ok');
