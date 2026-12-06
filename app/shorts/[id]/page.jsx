import React, { Suspense } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import ShortsPage from '../../../src/views/ShortsPage';
import {
  buildVideoJsonLd,
  cleanVideoText,
  getPublicVideoForSeo,
  getSiteBaseUrl,
  getVideoCanonicalUrl,
  safeJsonLd,
  toAbsoluteHttpUrl,
} from '../../../src/lib/videoSeo';

const baseUrl = getSiteBaseUrl();

export async function generateMetadata({ params }) {
  const { id } = await params;
  const video = await getPublicVideoForSeo(id);
  if (!video) {
    return { title: 'Quick Bite unavailable', description: 'This Quick Bite is unavailable on FocusGram.', robots: { index: false, follow: false } };
  }
  const canonicalUrl = getVideoCanonicalUrl(video, baseUrl);
  const isShort = video.content_type === 'short' || video.is_short === true;
  const title = cleanVideoText(video.title, 180) || 'Quick Bite';
  const description = cleanVideoText(video.description || title, 155) || title;
  const thumbnail = toAbsoluteHttpUrl(video.thumbnail_url, baseUrl);
  return {
    title: isShort ? title + ' — Quick Bites' : title,
    description,
    alternates: { canonical: canonicalUrl },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large' } },
    openGraph: { type: 'video.other', title, description, url: canonicalUrl, ...(thumbnail ? { images: [{ url: thumbnail, alt: title }] } : {}) },
    twitter: { card: thumbnail ? 'summary_large_image' : 'summary', title, description, ...(thumbnail ? { images: [thumbnail] } : {}) },
  };
}

export default async function Page({ params }) {
  const { id } = await params;
  const video = await getPublicVideoForSeo(id);
  if (!video) notFound();
  const canonicalUrl = getVideoCanonicalUrl(video, baseUrl);
  if (canonicalUrl !== baseUrl + '/shorts/' + encodeURIComponent(String(id))) {
    permanentRedirect(canonicalUrl);
  }
  const isShort = video.content_type === 'short' || video.is_short === true;
  if (!isShort) permanentRedirect(canonicalUrl);
  const jsonLd = buildVideoJsonLd(video, { baseUrl, canonicalUrl });
  return (
    <>
      {jsonLd && <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />}
      <Suspense fallback={<div style={{ minHeight: '100vh', background: '#000' }} />}>
        <ShortsPage initialShort={video} />
      </Suspense>
    </>
  );
}
