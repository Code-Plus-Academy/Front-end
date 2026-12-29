import { LegalHub } from '@/src/components/help/HelpLegal';

export const metadata = {
  title: 'Legal & Privacy | FocusGram',
  description: 'FocusGram legal hub — Terms of Use, Privacy Policy, Cookie Policy, Copyright Policy and Grievance Officer in one place.',
  alternates: { canonical: '/legal' },
};

export default function LegalPage() {
  return <LegalHub />;
}
