export default function robots() {
  const baseUrl = 'https://www.codeplusacademy.in';
  const isBeta = process.env.NEXT_PUBLIC_APP_URL?.includes('beta.') || process.env.VERCEL_ENV === 'preview';

  if (isBeta) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }

  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/notes', '/notes/', '/explore', '/articles/', '/u/', '/videos/', '/shorts/', '/posts/'],
      disallow: [
        '/api/',
        '/admin/',
        '/dashboard/',
        '/private/',
        '/settings',
        '/settings/',
        '/notifications',
        '/direct',
        '/direct/',
        '/creator',
        '/creator/',
        '/saved',
        '/search',
        '/feed',
        '/network',
        '/beta',
        '/beta/',
        '/notes/upload',
        '/notes/colleges/add',
        '/notes/resource/*/edit',
        '/notes/*/edit',
        // /download and /login stay crawlable so Google can read their
        // noindex meta tag; disallowing them would keep the bare URL indexed.
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
