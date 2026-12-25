import { AboutPage } from '@/src/components/static/StaticGroupA';

// Metadata preserved verbatim from the branch page.jsx.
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
  return <AboutPage />;
}
