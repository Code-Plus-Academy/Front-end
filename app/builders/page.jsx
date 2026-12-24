import React from 'react';
import { Builders } from '../../src/views/Static';
import { AppLayout } from '../../src/components/layout/RouteWrappers';

export const metadata = {
  title: 'Meet the Builders & Team — FocusGram',
  description: 'Meet the people building FocusGram.',
  alternates: {
    canonical: '/builders',
  },
  openGraph: {
    title: 'Meet the Builders & Team — FocusGram',
    description: 'Meet the people building FocusGram.',
    url: '/builders',
  }
};

export default function Page() {
  return (
    <AppLayout>
      <Builders />
    </AppLayout>
  );
}
