import React from 'react';
import { Privacy } from '../../src/views/Static';
import { DocPage } from '../../src/components/help/HelpLegal';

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
    <DocPage eyebrow="Legal & Privacy" title="Privacy Policy" summary="What personal data we collect, why, how long we keep it, and the rights you can exercise — in full below." updated="December 22, 2026" active="/privacy"><Privacy /></DocPage>
  );
}
