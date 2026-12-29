import React from 'react';
import { Terms } from '../../src/views/Static';
import { DocPage } from '../../src/components/help/HelpLegal';

export const metadata = {
  title: 'Terms and Conditions | FocusGram',
  description: 'Read the terms and conditions for using FocusGram.',
  alternates: {
    canonical: '/terms',
  },
  openGraph: {
    title: 'Terms and Conditions | FocusGram',
    description: 'Read the terms and conditions for using FocusGram.',
    url: '/terms',
  }
};

export default function Page() {
  return (
    <DocPage eyebrow="Legal & Privacy" title="Terms of Use" summary="Your content stays yours; these terms explain using FocusGram, eligibility, conduct and liability in full below." updated="July 15, 2026" active="/terms"><Terms /></DocPage>
  );
}
