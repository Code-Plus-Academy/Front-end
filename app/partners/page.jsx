import React from 'react';
import { Partners } from '../../src/views/Static';
import { AppLayout } from '../../src/components/layout/RouteWrappers';

export const metadata = {
  title: 'Collaborate | FocusGram',
  description: 'Interested in collaborating with FocusGram on student learning? Tell us about your idea.',
  alternates: {
    canonical: '/partners',
  },
  openGraph: {
    title: 'Collaborate | FocusGram',
    description: 'Interested in collaborating with FocusGram on student learning? Tell us about your idea.',
    url: '/partners',
  }
};

export default function Page() {
  return (
    <AppLayout>
      <Partners />
    </AppLayout>
  );
}
