import React, { Suspense } from 'react';
import SearchPage from '../../src/views/SearchPage';
import { AppLayout } from '../../src/components/layout/RouteWrappers';

export const metadata = {
  title: 'Search',
  description: 'Search people, posts, notes, articles, Deep Bites and Quick Bites on FocusGram.',
  alternates: {
    canonical: '/search',
  },
  openGraph: {
    title: 'Search | FocusGram',
    description: 'Search people, posts, notes, articles, Deep Bites and Quick Bites on FocusGram.',
    url: '/search',
  },
};

export default function Page() {
  return (
    <AppLayout>
      <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--bg)' }} />}>
        <SearchPage />
      </Suspense>
    </AppLayout>
  );
}
