import React from "react";
import { GrievanceOfficer } from "../../src/views/Static";
import { DocPage } from "../../src/components/help/HelpLegal";

export const metadata = {
  title: "Copyright & Notice-and-Takedown Policy | FocusGram",
  description: "Understand the Copyright Policy and Notice-and-Takedown timelines under the IT Rules 2021 on FocusGram.",
  alternates: {
    canonical: "/copyright-policy",
  },
  openGraph: {
    title: "Copyright & Notice-and-Takedown Policy | FocusGram",
    description: "Understand the Copyright Policy and Notice-and-Takedown timelines under the IT Rules 2021 on FocusGram.",
    url: "/copyright-policy",
  }
};

export default function Page() {
  return (
    <DocPage eyebrow="Legal & Privacy" title="Copyright Policy" summary="How to report infringing content, our response timelines, and how to appeal — in full below." updated="July 15, 2026" active="/copyright-policy"><GrievanceOfficer /></DocPage>
  );
}
