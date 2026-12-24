import { redirect } from 'next/navigation';

// Legacy alias kept working; canonical chat inbox is /direct.
export default function Page() {
  redirect('/direct');
}
