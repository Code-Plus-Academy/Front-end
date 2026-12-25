import React from 'react';
import { FaqPageB } from '../../src/components/static/StaticGroupB';

export const metadata = {
  title: 'Frequently Asked Questions | FocusGram',
  description: 'Find answers to frequently asked questions about FocusGram.',
  alternates: {
    canonical: '/faq',
  },
  openGraph: {
    title: 'FAQ | FocusGram',
    description: 'Find answers to frequently asked questions about FocusGram.',
    url: '/faq',
  }
};

export default function Page() {
  return <FaqPageB />;
}
