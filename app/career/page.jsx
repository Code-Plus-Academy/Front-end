import { CareerListPage } from '@/src/components/static/CareerPages';

// Career list redesigned in the Polygon Labs career-page environment,
// softened for FocusGram. Positions/applications/saved logic lives in
// CareerListPage; hiring is honestly basic-stage.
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
  return <CareerListPage />;
}
