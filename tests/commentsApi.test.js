import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Allow Node's native ESM loader to resolve Next/Webpack extensionless relative `.js` imports
const loaderSource = `
  import fs from 'node:fs';
  import { fileURLToPath } from 'node:url';
  export async function resolve(specifier, context, nextResolve) {
    try {
      return await nextResolve(specifier, context);
    } catch (err) {
      if (err.code === 'ERR_MODULE_NOT_FOUND' && (specifier.startsWith('./') || specifier.startsWith('../')) && !specifier.endsWith('.js')) {
        const candidateUrl = new URL(specifier + '.js', context.parentURL);
        if (fs.existsSync(fileURLToPath(candidateUrl))) {
          return nextResolve(specifier + '.js', context);
        }
      }
      throw err;
    }
  }
`;

register(`data:text/javascript,${encodeURIComponent(loaderSource)}`);

test('isCommentsV2Enabled defaults to true when NEXT_PUBLIC_COMMENTS_V2_ENABLED is unset', async () => {
  delete process.env.NEXT_PUBLIC_COMMENTS_V2_ENABLED;
  const mod = await import(`../src/api/comments.js?v2default=${Date.now()}`);
  assert.equal(mod.isCommentsV2Enabled(), true);
});

test('automatically upgrades to V2 endpoints and flips isCommentsV2Enabled on HTTP 426', async () => {
  const prevFlag = process.env.NEXT_PUBLIC_COMMENTS_V2_ENABLED;
  process.env.NEXT_PUBLIC_COMMENTS_V2_ENABLED = 'false';

  try {
    const apiMod = await import('../src/api/axios.js');
    const api = apiMod.default;
    const originalGet = api.get.bind(api);

    const mod = await import(`../src/api/comments.js?v2fallback=${Date.now()}`);
    assert.equal(mod.isCommentsV2Enabled(), false);

    const requestedUrls = [];
    api.get = async (url, config) => {
      requestedUrls.push(url);
      if (url.startsWith('/articles/')) {
        const err = new Error('Upgrade Required');
        err.response = { status: 426, data: { error: 'UPGRADE_REQUIRED' } };
        throw err;
      }
      if (url === '/comments/v2/targets/article/art-1/comments') {
        return {
          data: {
            comments: [{ id: '01J00000000000000000000001', text: 'Hello V2' }],
            nextCursor: null,
            hasMore: false,
            count: 1,
          },
        };
      }
      throw new Error(`Unexpected GET ${url} ${JSON.stringify(config)}`);
    };

    try {
      const page = await mod.listComments({ contentType: 'article', contentId: 'art-1' }, { limit: 10 });
      assert.equal(page.comments.length, 1);
      assert.equal(page.comments[0].text, 'Hello V2');
      assert.equal(mod.isCommentsV2Enabled(), true);
      assert.deepEqual(requestedUrls, [
        '/articles/art-1/comments',
        '/comments/v2/targets/article/art-1/comments',
      ]);
    } finally {
      api.get = originalGet;
    }
  } finally {
    if (prevFlag === undefined) {
      delete process.env.NEXT_PUBLIC_COMMENTS_V2_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_COMMENTS_V2_ENABLED = prevFlag;
    }
  }
});

test('toggleCommentLike posts to V2 like endpoint with optional parent_id', async () => {
  delete process.env.NEXT_PUBLIC_COMMENTS_V2_ENABLED;
  const apiMod = await import('../src/api/axios.js');
  const api = apiMod.default;
  const originalPost = api.post.bind(api);
  const calls = [];
  api.post = async (url, body) => {
    calls.push({ url, body });
    return { data: { liked: true, likes_count: 7 } };
  };
  try {
    const mod = await import(`../src/api/comments.js?v2like=${Date.now()}`);
    const res = await mod.toggleCommentLike(
      { contentType: 'short', contentId: 'short/9' },
      '01J00000000000000000000002',
      { parentId: '01J00000000000000000000001' },
    );
    assert.deepEqual(res, { liked: true, likes_count: 7 });
    assert.deepEqual(calls, [
      {
        url: '/comments/v2/targets/short/short%2F9/comments/01J00000000000000000000002/like',
        body: { parent_id: '01J00000000000000000000001' },
      },
    ]);
  } finally {
    api.post = originalPost;
  }
});
