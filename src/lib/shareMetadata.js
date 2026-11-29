const IMAGE_EXTENSION = /\.(?:avif|gif|jpe?g|png|webp)(?:$|[?#])/i;

export function toAbsoluteHttpUrl(value, baseUrl) {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const url = new URL(value.trim(), baseUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function isImageMedia(media) {
  if (!media || typeof media !== 'object') return false;
  if (String(media.media_type || '').toLowerCase() === 'image') return true;
  return IMAGE_EXTENSION.test(String(media.media_url || ''));
}

/**
 * Pick a real, publicly retrievable raster image for social previews.
 * Video files are deliberately excluded: social crawlers need a poster image.
 */
export function selectPostShareImage(post, baseUrl) {
  if (!post || typeof post !== 'object') return null;

  const candidates = [
    post.thumbnail_url,
    ...(Array.isArray(post.media)
      ? [...post.media]
          .sort((a, b) => (Number(a?.sort_order) || 0) - (Number(b?.sort_order) || 0))
          .filter(isImageMedia)
          .map((item) => item.media_url)
      : []),
    ...(Array.isArray(post.files)
      ? post.files
          .filter((file) => String(file?.file_type || '').toLowerCase().startsWith('image/'))
          .map((file) => file.storage_url)
      : []),
  ];

  for (const candidate of candidates) {
    const url = toAbsoluteHttpUrl(candidate, baseUrl);
    if (url) return url;
  }

  return null;
}

export function buildPostShareMetadata(post, { id, baseUrl }) {
  const canonicalUrl = new URL(`/posts/${encodeURIComponent(String(id))}`, baseUrl).toString();
  const title = typeof post?.title === 'string' && post.title.trim()
    ? post.title.trim()
    : 'FocusGram post';
  const description = typeof post?.description === 'string' && post.description.trim()
    ? post.description.trim().replace(/\s+/g, ' ').slice(0, 300)
    : `Read ${title} on FocusGram.`;
  const imageUrl = selectPostShareImage(post, baseUrl);
  const images = imageUrl
    ? [{
        url: imageUrl,
        ...(Number(post?.thumbnail_width) > 0 ? { width: Number(post.thumbnail_width) } : {}),
        ...(Number(post?.thumbnail_height) > 0 ? { height: Number(post.thumbnail_height) } : {}),
        alt: title,
      }]
    : [];

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'article',
      siteName: 'FocusGram',
      title,
      description,
      url: canonicalUrl,
      images,
    },
    twitter: {
      card: imageUrl ? 'summary_large_image' : 'summary',
      title,
      description,
      images: imageUrl ? [imageUrl] : [],
    },
  };
}

export function buildUnavailablePostMetadata({ id, baseUrl }) {
  const canonicalUrl = new URL(`/posts/${encodeURIComponent(String(id))}`, baseUrl).toString();
  return {
    title: 'Post unavailable | FocusGram',
    description: 'This FocusGram post is unavailable or cannot be shared publicly.',
    alternates: { canonical: canonicalUrl },
    robots: { index: false, follow: false },
    // Explicitly replace inherited site-wide OG/Twitter objects so a failed
    // post lookup never advertises the generic homepage image as this post.
    openGraph: {
      type: 'website',
      siteName: 'FocusGram',
      title: 'Post unavailable | FocusGram',
      description: 'This FocusGram post is unavailable or cannot be shared publicly.',
      url: canonicalUrl,
      images: [],
    },
    twitter: {
      card: 'summary',
      title: 'Post unavailable | FocusGram',
      description: 'This FocusGram post is unavailable or cannot be shared publicly.',
      images: [],
    },
  };
}
