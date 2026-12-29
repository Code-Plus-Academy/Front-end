import React from "react";
import { CookiePolicy } from "../../src/views/Static";
import { DocPage } from "../../src/components/help/HelpLegal";

export const metadata = {
  title: "Cookie Policy | FocusGram",
  description: "Learn about how FocusGram uses cookies and how you can manage them.",
  alternates: {
    canonical: "/cookie-policy",
  },
  openGraph: {
    title: "Cookie Policy | FocusGram",
    description: "Learn about how FocusGram uses cookies and how you can manage them.",
    url: "/cookie-policy",
  }
};

export default function Page() {
  return (
    <DocPage eyebrow="Legal & Privacy" title="Cookie Policy" summary="Cookies we use, what each category does, and how you control non-essential ones — in full below." updated="December 22, 2026" active="/cookie-policy" numbered><CookiePolicy /></DocPage>
  );
}
