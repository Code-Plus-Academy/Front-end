import Script from 'next/script';
import '../src/index.css';
import Providers from './providers';
import RouterBridge from '../src/components/layout/RouterBridge';
import { Suspense } from 'react';
import AnalyticsProvider from '../src/components/providers/AnalyticsProvider';
import FloatingMessageDock from '../src/components/direct/FloatingMessageDock';
import DateOfBirthPrompt from '../src/components/account/DateOfBirthPrompt';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.codeplusacademy.in';

// Without this, mobile browsers/WebViews default to a ~980px desktop-style
// layout viewport instead of the real device width — this is what was
// causing content to render narrower than the screen with blank space
// bleeding off the right edge on phones.
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover', // also fixes safe-area-inset-* used by MobileBottomNav
};

export const metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'FocusGram — Not Just Social. Social with Focus.',
    template: '%s | FocusGram',
  },
  description:
    'FocusGram is a focused social platform for students and youth: feed, Quick Bites, Deep Bites, notes, articles and a study community.',
  // No site-wide canonical: each indexable page declares its own self-referencing
  // canonical. A layout canonical of '/' made every page without one a duplicate of home.
  other: {
    monetag: 'b653bdd0fcb9a0d8a3f3587e1a49fce2',
  },
  openGraph: {
    type: 'website',
    title: 'FocusGram — Not Just Social. Social with Focus.',
    description:
      'FocusGram is a focused social platform for students and youth: feed, Quick Bites, Deep Bites, notes, articles and a study community.',
    images: ['/og-image.jpg'],
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FocusGram — Not Just Social. Social with Focus.',
    description:
      'FocusGram is a focused social platform for students and youth: feed, Quick Bites, Deep Bites, notes, articles and a study community.',
    images: ['/og-image.jpg'],
  },
};

// ---------------------------------------------------------------------------
// Site-level Organization JSON-LD
// ---------------------------------------------------------------------------
// Placed once in the root layout so it appears in every page's raw HTML.
// This tells Google the domain's brand name, logo, and social links —
// which is what powers the platform icon + name shown next to the domain
// in Google search results (similar to how YouTube / Instagram appear).
// Update the sameAs URLs if official social handles change.
// ---------------------------------------------------------------------------
const orgJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${baseUrl}/#organization`,
      name: 'FocusGram',
      alternateName: 'FocusGram',
      url: baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/focusgram-logo-with-name.webp`,
        width: 1254,
        height: 1254,
      },
      sameAs: [
        'https://www.instagram.com/_focusgram',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}/#website`,
      url: baseUrl,
      name: 'FocusGram',
      publisher: {
        '@id': `${baseUrl}/#organization`,
      },
      inLanguage: 'en-IN',
    },
  ],
};

// XSS-safe serialiser — prevents script-injection via < in any org field.
const orgJsonLdString = JSON.stringify(orgJsonLd).replace(/</g, '\\u003c');

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* GTM, GA4 and Consiva are NOT loaded here. They are injected by
            ConsentProvider (src/components/providers/ConsentGate.jsx) only
            after explicit consent and adult-age confirmation (audit R6).
            Previously they loaded in <head> for every visitor, before the
            Consent Mode default below had even run. */}
        <link rel="icon" type="image/svg+xml" href="/favicon-dark.svg" media="(prefers-color-scheme: dark)" />
        <link rel="icon" type="image/svg+xml" href="/favicon-light.svg" media="(prefers-color-scheme: light)" />
        <link rel="icon" type="image/png" href="/favicon-light.png" media="(prefers-color-scheme: light)" />
        <link rel="icon" type="image/png" href="/favicon-dark.png" media="(prefers-color-scheme: dark)" />
        <link rel="apple-touch-icon" sizes="180x180" href="/favicon-dark.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="preconnect" href="https://api.codeplusacademy.in" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700&family=Geist:wght@100..900&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://api.fontshare.com/v2/css?f[]=clash-display@200,300,400,500,600,700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
        <meta name="monetag" content="b653bdd0fcb9a0d8a3f3587e1a49fce2" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: orgJsonLdString }}
        />
      </head>
      <body suppressHydrationWarning>
        {/* No GTM <noscript> iframe: it would load GTM with no consent or
            age check possible. */}
        {/* Google Consent Mode v2 default: everything denied.
            ConsentProvider pushes a consent 'update' only after the visitor
            grants consent AND the account is confirmed adult. The stored
            choice is deliberately not read here: stored consent from a
            minor or signed-out visitor must never grant anything. */}
        <Script
          id="cpa-consent-mode-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){window.dataLayer.push(arguments);}
              gtag('consent', 'default', {
                'ad_storage': 'denied',
                'analytics_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'personalization_storage': 'denied',
                'wait_for_update': 500
              });
            `,
          }}
        />
        {/* CPA Theme Initializer */}
        <Script
          id="cpa-theme-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('cpa_theme');
                  var theme = 'light';
                  if (stored === 'light') {
                    theme = 'light';
                  } else if (stored === 'dark') {
                    theme = 'dark';
                  } else if (stored === 'system') {
                    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }
                  if (theme === 'light') {
                    document.body.classList.add('light-mode');
                    document.body.classList.remove('dark-mode');
                    document.documentElement.setAttribute('data-theme', 'light');
                  } else {
                    document.body.classList.remove('light-mode');
                    document.body.classList.add('dark-mode');
                    document.documentElement.setAttribute('data-theme', 'dark');
                  }
                } catch (error) {}
              })();
            `,
          }}
        />
        {/* Early Chunk Error Auto-Recovery Listener */}
        <Script
          id="cpa-chunk-recovery"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function hardReload() {
                  var reloadedAt = sessionStorage.getItem('cpa_head_reloaded_at');
                  var now = Date.now();
                  if (!reloadedAt || now - parseInt(reloadedAt, 10) > 10000) {
                    sessionStorage.setItem('cpa_head_reloaded_at', String(now));
                    var u = new URL(window.location.href);
                    u.searchParams.set('_v', String(now));
                    window.location.href = u.toString();
                  }
                }

                window.addEventListener('error', function(e) {
                  var target = e.target;
                  if (target && (target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
                    var src = target.src || target.href || '';
                    if (src.indexOf('/_next/static/') !== -1) {
                      hardReload();
                    }
                  }
                }, true);

                window.addEventListener('unhandledrejection', function(e) {
                  var reason = e.reason;
                  var msg = (reason && (reason.message || reason.name || String(reason))) || '';
                  if (msg.indexOf('ChunkLoadError') !== -1 || msg.indexOf('Loading chunk') !== -1 || msg.indexOf('MIME type') !== -1 || msg.indexOf('text/plain') !== -1) {
                    hardReload();
                  }
                });
              })();
            `,
          }}
        />
        <Script
          id="cpa-three"
          src="/three.r134.min.js"
          strategy="afterInteractive"
        />
        <Script
          id="cpa-vanta"
          src="/vanta.globe.min.js"
          strategy="afterInteractive"
        />
        <RouterBridge>
          <Providers>
            <AnalyticsProvider>
              <DateOfBirthPrompt />
              <FloatingMessageDock />
              <Suspense fallback={null}>
                {children}
              </Suspense>
            </AnalyticsProvider>
          </Providers>
        </RouterBridge>
      </body>
    </html>
  );
}
