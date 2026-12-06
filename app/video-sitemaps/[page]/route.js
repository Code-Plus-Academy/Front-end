import { buildVideoSitemap, getApiBaseUrl, getSiteBaseUrl } from '../../../src/lib/videoSeo';

export const revalidate = 900;

export async function GET(_request, context) {
  const params = await context.params;
  const page = Number(params?.page);
  if (!Number.isSafeInteger(page) || page < 1) return new Response('Not found', { status: 404 });
  const response = await fetch(getApiBaseUrl() + '/videos/sitemap?page=' + page, { next: { revalidate: 900 } });
  if (response.status === 404) return new Response('Not found', { status: 404 });
  if (!response.ok) {
    return new Response('Video sitemap temporarily unavailable', {
      status: 502, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const data = await response.json();
  const xml = buildVideoSitemap(getSiteBaseUrl(), data.videos);
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=900, stale-while-revalidate=3600' },
  });
}
