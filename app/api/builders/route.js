// Same-origin proxy for the public builders list.
// Original page calls GET https://api.codeplusacademy.in/api/stats/builders
// directly, which works on codeplusacademy.in but is CORS-blocked on preview
// hosts (Vercel), leaving only the 1-entry builders.json fallback visible.
// Fetching server-side here returns the same accurate live data everywhere.
export const revalidate = 300;

const BUILDERS_API = 'https://api.codeplusacademy.in/api/stats/builders';

export async function GET() {
  try {
    const res = await fetch(BUILDERS_API, {
      headers: { Accept: 'application/json', 'X-Client': 'focusgram-web' },
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`builders api ${res.status}`);
    const data = await res.json();
    const builders = Array.isArray(data?.builders) ? data.builders : [];
    return Response.json({ builders }, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  } catch {
    return Response.json({ builders: [] }, { status: 502 });
  }
}
