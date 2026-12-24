'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../src/context/AuthContext';
import { PrivateRoute, AppLayout } from '../../src/components/layout/RouteWrappers';
import LottieProfileLoader from '../../src/components/ui/LottieProfileLoader';

// Canonical profile route is /u/<username> (public, SEO metadata there).
// /profile is kept only as the signed-in user's shortcut to their own
// canonical profile; /profile/edit remains the edit screen.
function SelfProfileRedirect() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user?.username) {
      router.replace(`/u/${user.username}`);
    }
  }, [loading, user?.username, router]);

  return (
    <div style={{
      minHeight: '80vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg)',
    }}>
      <LottieProfileLoader />
    </div>
  );
}

export default function Page() {
  return (
    <PrivateRoute>
      <AppLayout>
        <SelfProfileRedirect />
      </AppLayout>
    </PrivateRoute>
  );
}
