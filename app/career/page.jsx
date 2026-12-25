import { CareerPage } from '@/src/components/static/StaticGroupA';

// Existing app/career/page.jsx was a client page with no metadata export;
// metadata below is new. Positions/applications/saved logic lives in CareerPage.
export const metadata = {
  title: 'Career | FocusGram',
  description: 'Open roles and internships at FocusGram, when available. Hiring is at a very basic stage today.',
  alternates: {
    canonical: '/career',
  },
  openGraph: {
    title: 'Career | FocusGram',
    description: 'Open roles and internships at FocusGram, when available. Hiring is at a very basic stage today.',
    url: '/career',
  }
};

export default function Page() {
  return <CareerPage />;
}
