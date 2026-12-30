import '@/src/components/focusgram_download_page.css';
import FocusGramDownloadPage from '@/src/components/focusgram_download_page';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.codeplusacademy.in';
const canonicalUrl = new URL('/download', baseUrl).toString();

const pageTitle = 'Download FocusGram Android APK | Official Verified Releases';
const pageDescription =
  'Download the official FocusGram Android APK from Code Plus Academy. View verified stable releases, checksums, changelogs and version history.';

export const metadata = {
  title: {
    absolute: pageTitle,
  },
  description: pageDescription,
  applicationName: 'FocusGram',
  authors: [{ name: 'FocusGram' }],
  creator: 'FocusGram',
  publisher: 'FocusGram',
  category: 'Technology',
  alternates: {
    canonical: canonicalUrl,
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'FocusGram',
    title: pageTitle,
    description: pageDescription,
    url: canonicalUrl,
    images: [
      {
        url: '/focusgram-logo-with-name.webp',
        alt: 'FocusGram',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description: pageDescription,
    images: ['/focusgram-logo-with-name.webp'],
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: pageTitle,
      description: pageDescription,
      inLanguage: 'en-IN',
      isPartOf: {
        '@id': `${baseUrl}/#website`,
      },
      about: {
        '@type': 'Thing',
        name: 'FocusGram Android app',
        description:
          'The official FocusGram Android app, distributed through verified and versioned APK releases with published checksums and changelogs.',
      },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: new URL('/focusgram-logo-with-name.webp', baseUrl).toString(),
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: baseUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'FocusGram for Android',
          item: canonicalUrl,
        },
      ],
    },
  ],
};

export default function DownloadPage() {
  const safeStructuredData = JSON.stringify(structuredData).replace(/</g, '\\u003c');

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeStructuredData }}
      />
      <FocusGramDownloadPage />
    </>
  );
}
