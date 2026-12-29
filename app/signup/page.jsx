'use client';

import React from 'react';
import Register from '../../src/views/auth/Register';
import { RegisterRoute } from '../../src/components/layout/RouteWrappers';
import AuthShell from '@/src/components/static/AuthShell';

export default function Page() {
  return (
    <RegisterRoute>
      <AuthShell>
        <Register />
      </AuthShell>
    </RegisterRoute>
  );
}
