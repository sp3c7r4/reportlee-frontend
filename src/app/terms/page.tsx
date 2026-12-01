import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";
import {
  TERMS_INTRO,
  TERMS_SECTIONS,
  TERMS_UPDATED,
} from "@/components/legal/terms-content";

export const metadata: Metadata = {
  title: "Terms of Service | Reportlee",
  description: "The agreement for using Reportlee.",
};

export default function TermsPage() {
  return (
    <LegalDocument
      title="Terms of Service"
      updated={TERMS_UPDATED}
      intro={TERMS_INTRO}
      sections={TERMS_SECTIONS}
    />
  );
}
