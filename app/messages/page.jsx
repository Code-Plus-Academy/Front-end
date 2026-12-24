import { redirect } from 'next/navigation';

// Legacy chat URL (the old Vite router mapped /messages -> chat). The
// live Next stack has no /messages route, so old links and the DM
// thread back button used to 404. Canonical chat inbox is /direct.
export default function Page() {
  redirect('/direct');
}
