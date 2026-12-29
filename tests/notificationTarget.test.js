import test from 'node:test'; import assert from 'node:assert/strict';
import { notificationTarget } from '../src/utils/notificationTarget.js';
test('comment deep links exact comment reply',()=>{assert.equal(notificationTarget({type:'comment',reference_id:'post1',comment_id:'c1'}),'/posts/post1?comment=c1&reply=1')});
test('reply parent preserved',()=>{assert.equal(notificationTarget({type:'reply',content_type:'post',content_id:'p',comment_id:'c',parent_id:'root'}),'/posts/p?comment=c&parent=root&reply=1')});
test('unknown never blind post',()=>{assert.equal(notificationTarget({type:'system',reference_id:'x'}),null)});
test('follow profile',()=>{assert.equal(notificationTarget({type:'follow',from_username:'a b'}),'/u/a%20b')});
