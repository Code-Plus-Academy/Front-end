export default function robots() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.codeplusacademy.in';
  const isBeta = process.env.NEXT_PUBLIC_APP_URL?.includes('beta.') || process.env.VERCEL_ENV === 'preview';

  if (isBeta) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    };
  }

  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/notes', '/notes/*', '/download', '/api/app/download'],
      disallow: [
        '/private/', 
        '/api/', 
        '/admin/',
        '/dashboard/',
        '/notes/upload',
        '/notes/upload/',
        '/notes/colleges/add',
        '/notes/colleges/add/',
        '/notes/resource/*/edit',
        '/notes/*/edit',
        '/notes/**/edit',
        '/api/download/',
        '/api/download/*',
      ],
    },
    sitemap: [`${baseUrl}/sitemap.xml`, `${baseUrl}/video-sitemap.xml`],
  };
}
