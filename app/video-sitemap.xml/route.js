import { buildVideoSitemapIndex, getApiBaseUrl, getSiteBaseUrl } from '../../src/lib/videoSeo';

export const revalidate = 900;

export async function GET() {
  const response = await fetch(getApiBaseUrl() + '/videos/sitemap?page=0', { next: { revalidate: 900 } });
  if (!response.ok) {
    return new Response('Video sitemap index temporarily unavailable', {
      status: 502, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const data = await response.json();
  const xml = buildVideoSitemapIndex(getSiteBaseUrl(), data.total_pages);
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=900, stale-while-revalidate=3600' },
  });
}
