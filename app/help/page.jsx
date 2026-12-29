import { HelpCentre } from '@/src/components/help/HelpLegal';

export const metadata = {
  title: 'Help Centre | FocusGram',
  description: 'Search FocusGram help by topic — getting started, notes, Quick and Deep Bites, Creator Studio, privacy and safety.',
  alternates: { canonical: '/help' },
};

export default function HelpPage() {
  return <HelpCentre />;
}
