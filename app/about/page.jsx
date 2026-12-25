import { AboutRedesignPage } from '@/src/components/static/AboutPage';

// About redesigned in the Polygon About environment, softened for
// FocusGram. Metadata preserved from the previous page.jsx.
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
  return <AboutRedesignPage />;
}
