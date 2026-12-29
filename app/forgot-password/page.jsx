'use client';

import React from 'react';
import RecoveryFlow from '../../src/views/auth/RecoveryFlow';
import { PublicOnlyRoute } from '../../src/components/layout/RouteWrappers';
import AuthShell from '@/src/components/static/AuthShell';

export default function Page() {
  return (
    <PublicOnlyRoute>
      <AuthShell>
        <RecoveryFlow />
      </AuthShell>
    </PublicOnlyRoute>
  );
}
