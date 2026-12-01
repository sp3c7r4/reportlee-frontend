import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service | Reportlee",
  description: "The terms for using Reportlee.",
};

export default function TermsPage() {
  return <LegalPage title="Terms of Service" />;
}
