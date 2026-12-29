import { BuildersPage } from '@/src/components/static/StaticGroupA';

// Same Builders component as /builders, as on the branch.
export const metadata = {
  title: 'Meet the Team — FocusGram',
  description: 'Meet the software engineers, designers, founders, and core maintainers who built and scale FocusGram.',
  alternates: {
    canonical: '/team',
  },
  openGraph: {
    title: 'Meet the Team — FocusGram',
    description: 'Meet the software engineers, designers, founders, and core maintainers who built and scale FocusGram.',
    url: '/team',
  }
};

export default function Page() {
  return <BuildersPage />;
}
