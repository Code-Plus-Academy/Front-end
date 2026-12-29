import React from 'react';
import { NotFoundPageB } from '../src/components/static/StaticGroupB';

// Original app/not-found.jsx was a client component with no metadata export
// (AppLayout + Lottie404Player + "Page Not Found" + Go Back Home). The
// Lottie player and copy are preserved inside NotFoundPageB; AppLayout is
// replaced by the Polygon header/footer shell matching HelpLegal/landing.
export const metadata = {
  title: 'Page Not Found | FocusGram',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundPageB />;
}
