import { ContributorsPage } from '@/src/components/static/StaticGroupA';

// Metadata preserved verbatim from the branch page.jsx.
export const metadata = {
  title: 'Contributors | FocusGram',
  description: 'Recognizing the students and campus leads across the community.',
  alternates: {
    canonical: '/contributors',
  },
  openGraph: {
    title: 'Contributors | FocusGram',
    description: 'Recognizing the students and campus leads across the community.',
    url: '/contributors',
  }
};

export default function Page() {
  return <ContributorsPage />;
}
