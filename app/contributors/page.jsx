import { ContributorsPage } from '@/src/components/static/StaticGroupA';

// Metadata preserved verbatim from the branch page.jsx.
export const metadata = {
  title: 'Contributors | FocusGram',
  description: 'Recognizing the people and community leads across FocusGram.',
  alternates: {
    canonical: '/contributors',
  },
  openGraph: {
    title: 'Contributors | FocusGram',
    description: 'Recognizing the people and community leads across FocusGram.',
    url: '/contributors',
  }
};

export default function Page() {
  return <ContributorsPage />;
}
