import React from "react";
import { GrievanceOfficer } from "../../../src/views/Static";
import { DocPage } from "../../../src/components/help/HelpLegal";

export const metadata = {
  title: "Grievance Officer & Timelines | FocusGram",
  description: "Grievance Officer contact details and legal timelines under IT Rules 2021 & DPDP Act 2023 for FocusGram.",
  alternates: {
    canonical: "/legal/grievance-officer",
  },
  openGraph: {
    title: "Grievance Officer | FocusGram",
    description: "Grievance Officer contact details and legal timelines under IT Rules 2021 & DPDP Act 2023 for FocusGram.",
    url: "/legal/grievance-officer",
  }
};

export default function Page() {
  return (
    <DocPage eyebrow="Legal & Privacy" title="Grievance Officer" summary="Grievance contact, copyright reporting and legal timelines — in full below." updated="July 15, 2026" active="/legal/grievance-officer"><GrievanceOfficer /></DocPage>
  );
}
