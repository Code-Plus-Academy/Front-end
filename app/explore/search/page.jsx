import { redirect } from 'next/navigation';

// Canonical search lives at /search. Keep old /explore/search links working
// by redirecting with the query string preserved.
export default async function ExploreSearchRedirectPage({ searchParams }) {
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
  redirect(suffix ? `/search?${suffix}` : '/search');
}
