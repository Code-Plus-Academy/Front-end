'use client';

import React from 'react';
import { Support } from '../../src/views/Static';
import { DocPage } from '../../src/components/help/HelpLegal';

export default function Page() {
  return (
    <DocPage eyebrow="Support" title="Compliance & Support Desk" summary="File a report or ticket, track your cases, and manage content moderation issues. For quick answers, try the Help Centre first." active="/support"><Support /></DocPage>
  );
}
