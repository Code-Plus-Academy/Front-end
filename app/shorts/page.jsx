import React, { Suspense } from 'react';
import ShortsPage from '../../src/views/ShortsPage';

export const metadata = {
  title: 'Quick Bites',
  description: 'Watch Quick Bites — short developer tutorials, tips, and insights on FocusGram.',
  alternates: {
    canonical: 'https://www.codeplusacademy.in/shorts',
  },
  openGraph: {
    title: 'Quick Bites | FocusGram',
    description: 'Watch Quick Bites — short developer tutorials, tips, and insights on FocusGram.',
    url: 'https://www.codeplusacademy.in/shorts',
    type: 'website',
  },
};

export default function Page() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#000' }} />}>
      <ShortsPage />
    </Suspense>
  );
}
