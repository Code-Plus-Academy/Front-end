import { AboutPage } from '@/src/components/static/StaticGroupA';

// Metadata preserved verbatim from the branch page.jsx.
export const metadata = {
  title: 'About Us | FocusGram',
  description: 'FocusGram is a focused social platform for everyone — feed, Quick Bites, Deep Bites, material, articles and your people.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About Us | FocusGram',
    description: 'FocusGram is a focused social platform for everyone — feed, Quick Bites, Deep Bites, material, articles and your people.',
    url: '/about',
  }
};

export default function Page() {
  return <AboutPage />;
}
