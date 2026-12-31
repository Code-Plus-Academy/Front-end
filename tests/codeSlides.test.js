import test from 'node:test';
import assert from 'node:assert';
import { parseCodeBlocks, buildPostSlides, tokenizeCodeLine, isCodeSlide } from '../src/lib/codeSlides.js';

test('parses fence with language and strips caption', () => {
  const { blocks, textWithoutCode } = parseCodeBlocks('hi\n```python\nprint("x")\n```\nbye');
  assert.equal(blocks.length, 1); assert.equal(blocks[0].language, 'python');
  assert.equal(textWithoutCode, 'hi\n\nbye');
});
test('multiple snippets + mixed ordering media first', () => {
  const post = { description: '```js\nconst a=1\n```\n```go\nfunc main(){}\n```' };
  const slides = buildPostSlides(post, [{ storage_url: 'a.jpg' }, { storage_url: 'v.mp4', media_type: 'video' }]);
  assert.deepEqual(slides.map(s => s.kind), ['image', 'video', 'code', 'code']);
});
test('legacy post without code unchanged; field payload wins', () => {
  assert.equal(buildPostSlides({ description: 'hello' }, [{ storage_url: 'a.jpg' }]).length, 1);
  const s = buildPostSlides({ code_snippet: 'x=1', code_language: 'python', code_title: 't.py', description: '```js\ny\n```' }, []);
  assert.equal(s[0].language, 'python'); assert.equal(s[0].title, 't.py');
});
test('empty/whitespace code rejected, unknown lang null', () => {
  assert.equal(parseCodeBlocks('```\n  \n```').blocks.length, 0);
  assert.equal(parseCodeBlocks('```\nhello world\n```').blocks[0].language, null);
  assert.equal(isCodeSlide({ kind: 'code', code: '  ' }), false);
});
test('tokenizer keeps HTML as text tokens', () => {
  const toks = tokenizeCodeLine('<script>alert("x")</script>');
  assert.equal(toks.map(t => t.text).join(''), '<script>alert("x")</script>');
});
