import { redirect } from 'next/navigation';

// Typo route kept only as a redirect: canonical route is /articles/by.
// (next.config.mjs also permanently redirects /articel/:path* -> /articles/:path*.)
export default async function ArticelByRedirectPage({ searchParams }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
    if (Array.isArray(value)) {
      value.forEach((item) => query.append(key, item));
    } else if (value != null) {
      query.set(key, value);
    }
  }
  const suffix = query.toString();
  redirect(suffix ? `/articles/by?${suffix}` : '/articles/by');
}
