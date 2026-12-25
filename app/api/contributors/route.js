// Same-origin proxy for the public contributors leaderboard.
// The actual endpoint is GET https://api.codeplusacademy.in/api/stats/contributors
// (backend/routes/stats.js). Direct browser calls work on codeplusacademy.in
// but are CORS-blocked on preview hosts, so Contributors looked empty there.
export const revalidate = 300;

const CONTRIBUTORS_API = 'https://api.codeplusacademy.in/api/stats/contributors';

export async function GET() {
  try {
    const res = await fetch(CONTRIBUTORS_API, {
      headers: { Accept: 'application/json', 'X-Client': 'focusgram-web' },
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`contributors api ${res.status}`);
    const data = await res.json();
    const contributors = Array.isArray(data?.contributors) ? data.contributors : [];
    return Response.json({
      contributors,
      total_active_contributors: Number(data?.total_active_contributors) || contributors.length,
      scoring_rules: data?.scoring_rules && typeof data.scoring_rules === 'object' ? data.scoring_rules : {},
    }, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  } catch {
    return Response.json({ contributors: [], total_active_contributors: 0, scoring_rules: {} }, { status: 502 });
  }
}
