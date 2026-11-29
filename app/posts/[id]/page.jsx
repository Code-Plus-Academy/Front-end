import React, { Suspense, cache } from 'react';
import PostDetail from '../../../src/views/PostDetail';
import { AppLayout } from '../../../src/components/layout/RouteWrappers';
import {
  buildPostShareMetadata,
  buildUnavailablePostMetadata,
  selectPostShareImage,
} from '../../../src/lib/shareMetadata';

const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'https://api.codeplusacademy.in/api';
const apiUrl = configuredApiUrl.replace(/\/+$/, '').endsWith('/api')
  ? configuredApiUrl.replace(/\/+$/, '')
  : `${configuredApiUrl.replace(/\/+$/, '')}/api`;
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.codeplusacademy.in';

// React cache deduplicates the metadata and page data read during one render.
// Next fetch revalidation bounds stale post metadata without making the browser
// responsible for generating share tags.
const getPost = cache(async (id) => {
  const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(id);
  const endpoint = isUuid ? `/posts/${encodeURIComponent(id)}` : `/posts/slug/${encodeURIComponent(id)}`;

  try {
    const res = await fetch(`${apiUrl}${endpoint}`, { next: { revalidate: 60 } });
    if (!res.ok) {
      console.error(`[post-share-metadata] API returned ${res.status} for post ${id}`);
      return null;
    }

    const data = await res.json();
    // Private/follower-only API responses can return an auth gate instead of a
    // post. Never generate public social metadata for a gated response.
    return data?.post && typeof data.post === 'object' ? data.post : null;
  } catch (err) {
    console.error(
      `[post-share-metadata] Failed to fetch post ${id}:`,
      err instanceof Error ? err.message : String(err),
    );
    return null;
  }
});

export async function generateMetadata({ params }) {
  const { id } = await params;
  const post = await getPost(id);

  if (!post) {
    return buildUnavailablePostMetadata({ id, baseUrl });
  }

  return buildPostShareMetadata(post, { id: post.slug || post.id || id, baseUrl });
}

export default async function Page({ params }) {
  const { id } = await params;
  const post = await getPost(id);

  let jsonLd = null;
  if (post) {
    const shareImage = selectPostShareImage(post, baseUrl);
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': post.type === 'tutorial' || post.type === 'article' ? 'Article' : 'SocialMediaPosting',
      headline: post.title,
      description: post.description,
      ...(shareImage ? { image: shareImage } : {}),
      datePublished: post.created_at,
      dateModified: post.updated_at || post.created_at,
      author: {
        '@type': 'Person',
        name: post.creator_name || post.creator_username,
        url: `${baseUrl}/u/${post.creator_username}`,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Code Plus Academy',
        logo: {
          '@type': 'ImageObject',
          url: `${baseUrl}/logo.png`,
        },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${baseUrl}/posts/${post.slug || post.id || id}`,
      },
    };
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
      <AppLayout>
        <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--bg)' }} />}>
          <PostDetail />
        </Suspense>
      </AppLayout>
    </>
  );
}
