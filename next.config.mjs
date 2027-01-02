import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
    ],
  },
  webpack: (config) => {
    config.resolve.alias['react-router-dom'] = path.resolve(__dirname, './src/utils/routerShim.js');
    return config;
  },
  turbopack: {
    resolveAlias: {
      'react-router-dom': './src/utils/routerShim.js',
    },
  },
  allowedDevOrigins: [
    'localhost:3000',
    '127.0.0.1:3000',
    '10.189.190.45:3000',
    '*.codeplusacademy.in',
  ],
  async headers() {
    const noIndex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    // LIVE-01: main web shipped no HSTS/frame/referrer/permissions headers.
    // Enforced CSP is frame-ancestors only: layout loads inline GTM +
    // Consiva SDK + Google/Fontshare fonts, so a full enforced CSP would
    // break the app today. The broad policy runs report-only until
    // violations are reviewed. SAMEORIGIN/'self' (not DENY/'none')
    // because the Material PDF viewer frames a same-origin embed.
    // camera/microphone stay (self) for story/chat capture; no
    // geolocation/payment/usb use exists in the codebase.
    const securityHeaders = [
      { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
      {
        key: 'Content-Security-Policy-Report-Only',
        value: "default-src 'self'; base-uri 'self'; object-src 'self' https: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src 'self' https: wss:; media-src 'self' blob: https:; worker-src 'self' blob:; frame-src 'self' https:; form-action 'self' https:; frame-ancestors 'self'",
      },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), browsing-topics=()' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
    ];
    return [
      { source: '/:path*', headers: securityHeaders },
      // Hidden from Google (founder: download/beta + private app screens).
      // Header works even for client-rendered pages without metadata.
      ...['/download', '/beta/:path*', '/login', '/register', '/feed', '/network',
          '/settings/:path*', '/notifications', '/direct/:path*', '/creator/:path*',
          '/admin/:path*', '/saved', '/search'].map((source) => ({ source, headers: noIndex })),
      {
        source: '/_next/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,OPTIONS' },
        ],
      },
      {
        // Prevent CDN/browser from serving stale HTML pointing to old static chunks across deployments
        source: '/((?!_next/static|_next/image|favicon.ico).*)',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'Expires', value: '0' },
        ],
      },
    ];
  },
  async rewrites() {
    let apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.codeplusacademy.in/api';
    apiBase = apiBase.replace(/\/$/, '');
    
    let origin = 'https://api.codeplusacademy.in';
    try {
      if (apiBase.startsWith('http')) {
        const url = new URL(apiBase);
        origin = url.origin;
      }
    } catch (e) {
      console.error('Failed to parse NEXT_PUBLIC_API_BASE_URL:', e);
    }

    return [
      {
        source: '/feed/post=:slug',
        destination: '/feed?post=:slug',
      },
      {
        source: '/explore/post=:slug',
        destination: '/explore?post=:slug',
      },
      {
        source: '/shorts/post=:slug',
        destination: '/shorts?post=:slug',
      },
      {
        source: '/videos/post=:slug',
        destination: '/videos?post=:slug',
      },
      {
        source: '/api/:path*',
        destination: `${origin}/api/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      {
        // One canonical host: non-www duplicates split indexing (493 duplicate-canonical pages).
        source: '/:path*',
        has: [{ type: 'host', value: 'codeplusacademy.in' }],
        destination: 'https://www.codeplusacademy.in/:path*',
        permanent: true,
      },
      { source: '/beta', destination: '/download', permanent: false },
      { source: '/beta/:path*', destination: '/download', permanent: false },
      {
        // Historical Mobile builds emitted /post/:id. The canonical public
        // route is /posts/:id; keep old messages shareable with a permanent
        // redirect while all new shares emit the plural path.
        source: '/post/:id',
        destination: '/posts/:id',
        permanent: true,
      },
      {
        // Typo routes kept only as permanent redirects for old links.
        // app/articel/by/page.jsx and app/attendace/page.jsx are dead
        // code behind these redirects and can be deleted in a follow-up.
        source: '/articel/:path*',
        destination: '/articles/:path*',
        permanent: true,
      },
      {
        source: '/attendace',
        destination: '/attendance',
        permanent: true,
      },
      {
        source: '/creator',
        destination: '/creator/dashboard',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
