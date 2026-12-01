import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";
import {
  PRIVACY_INTRO,
  PRIVACY_SECTIONS,
  PRIVACY_UPDATED,
} from "@/components/legal/privacy-content";

export const metadata: Metadata = {
  title: "Privacy Policy | Reportlee",
  description:
    "What personal information Reportlee handles, why, who else sees it, and the choices you have.",
};

export default function PrivacyPage() {
  return (
    <LegalDocument
      title="Privacy Policy"
      updated={PRIVACY_UPDATED}
      intro={PRIVACY_INTRO}
      sections={PRIVACY_SECTIONS}
    />
  );
}
