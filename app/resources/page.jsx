import { ResourcesPage } from '@/src/components/static/StaticGroupA';

// New index wrapper: branch had only app/resources/[slug]/page.jsx (untouched);
// /resources itself had no page. Links only existing routes.
export const metadata = {
  title: 'Resources | FocusGram',
  description: 'Notes, Quick Bites, Deep Bites and articles shared by students and creators on FocusGram.',
  alternates: {
    canonical: '/resources',
  },
  openGraph: {
    title: 'Resources | FocusGram',
    description: 'Notes, Quick Bites, Deep Bites and articles shared by students and creators on FocusGram.',
    url: '/resources',
  }
};

export default function Page() {
  return <ResourcesPage />;
}
