import { BuildersPage } from '@/src/components/static/StaticGroupA';

// Metadata preserved verbatim from the branch page.jsx.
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
  return <BuildersPage />;
}
