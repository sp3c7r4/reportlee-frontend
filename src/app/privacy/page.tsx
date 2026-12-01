import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | Reportlee",
  description: "How Reportlee handles your data.",
};

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" />;
}
