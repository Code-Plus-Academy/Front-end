import React from 'react';
import { Privacy } from '../../src/views/Static';
import { AppLayout } from '../../src/components/layout/RouteWrappers';

export const metadata = {
  title: 'Privacy Notice — Codeplusacademy.in | FocusGram',
  description: 'Privacy Notice for Codeplusacademy.in and FocusGram under India’s Digital Personal Data Protection (DPDP) Act, 2023 and DPDP Rules, 2025.',
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: 'Privacy Notice — Codeplusacademy.in | FocusGram',
    description: 'Privacy Notice for Codeplusacademy.in and FocusGram under India’s Digital Personal Data Protection (DPDP) Act, 2023 and DPDP Rules, 2025.',
    url: '/privacy',
  }
};

export default function Page() {
  return (
    <AppLayout>
      <Privacy />
    </AppLayout>
  );
}
