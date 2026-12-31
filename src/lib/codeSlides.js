// Code snippet payload normalization + unified post slide ordering.
// Payload reality (audited 2027-01-01): creation embeds code as a markdown
// fence in post.description (NewPost.jsx); some readers also accept
// post.code_snippet / code_language / code_title (GraphQL adapter). There is
// no backend code_language column, so the fence is canonical today.

const GENERIC_LANGS = new Set(['', 'code', 'text', 'txt', 'plaintext', 'snippet', 'auto']);
export const MAX_CODE_CHARS = 20000;

export function parseCodeBlocks(text) {
  if (!text || typeof text !== 'string') return { blocks: [], textWithoutCode: text || '' };
  const blocks = [];
  const re = /```([a-zA-Z0-9_#-]*)[ \t]*\r?\n?([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const code = (m[2] || '').replace(/\n$/, '');
    if (!code.trim()) continue;
    const lang = (m[1] || '').trim().toLowerCase();
    blocks.push({
      kind: 'code',
      code: code.slice(0, MAX_CODE_CHARS),
      language: GENERIC_LANGS.has(lang) ? null : lang,
      title: null,
    });
  }
  const textWithoutCode = text.replace(/```[a-zA-Z0-9_#-]*[ \t]*\r?\n?[\s\S]*?```/g, '').trim();
  return { blocks, textWithoutCode };
}

export function codeSnippetsFromPost(post) {
  if (!post) return [];
  if (typeof post.code_snippet === 'string' && post.code_snippet.trim()) {
    return [{
      kind: 'code',
      code: post.code_snippet.slice(0, MAX_CODE_CHARS),
      language: post.code_language || null,
      title: post.code_title || null,
    }];
  }
  const raw = post.description || post.caption || post.content || '';
  return parseCodeBlocks(raw).blocks;
}

// Canonical order: media in creation order, then code slide(s).
// Legacy posts without code are unchanged.
export function buildPostSlides(post, mediaFiles = []) {
  const media = (Array.isArray(mediaFiles) ? mediaFiles : []).filter(Boolean).map((f) => {
    const src = f?.storage_url || f?.media_url || f?.url || (typeof f === 'string' ? f : '');
    const isVideo = f?.media_type === 'video' || f?.file_type?.startsWith?.('video/') ||
      /\.(mp4|mov|webm|mkv|m3u8)/i.test(src || '');
    return { ...f, kind: isVideo ? 'video' : 'image' };
  });
  return [...media, ...codeSnippetsFromPost(post)];
}

export function isCodeSlide(item) {
  return item?.kind === 'code' && typeof item.code === 'string' && item.code.trim().length > 0;
}

const KEYWORDS = new Set(('export class private public protected constructor new this function return const let var import from as default if else switch case break for while do try catch finally throw typeof async await yield def self elif print package func type struct interface fn mut impl trait pub match use crate select from where insert update delete join group order by table true false null True False None contract pragma solidity void int float char bool').split(' '));

// Safe tokenizer: returns text tokens only, never HTML. Render as React text.
export function tokenizeCodeLine(line) {
  const tokens = [];
  const re = /(\/\/.*$|#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_$][A-Za-z0-9_$]*)\b|(\s+|[^\s\w])/g;
  let m;
  while ((m = re.exec(line)) !== null) {
    if (m[1]) tokens.push({ text: m[1], type: 'comment' });
    else if (m[2]) tokens.push({ text: m[2], type: 'string' });
    else if (m[3]) tokens.push({ text: m[3], type: 'number' });
    else if (m[4]) tokens.push({ text: m[4], type: KEYWORDS.has(m[4]) ? 'keyword' : 'plain' });
    else tokens.push({ text: m[0], type: 'plain' });
  }
  return tokens;
}
