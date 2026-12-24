import React from 'react';
import { AboutUs } from '../../src/views/Static';
import { AppLayout } from '../../src/components/layout/RouteWrappers';

export const metadata = {
  title: 'About Us | FocusGram',
  description: 'FocusGram is a focused social platform for students and youth — feed, Quick Bites, Deep Bites, notes, articles and a study community.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About Us | FocusGram',
    description: 'FocusGram is a focused social platform for students and youth — feed, Quick Bites, Deep Bites, notes, articles and a study community.',
    url: '/about',
  }
};

export default function Page() {
  return (
    <AppLayout>
      <AboutUs />
    </AppLayout>
  );
}
