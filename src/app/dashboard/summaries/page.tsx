import type { Metadata } from "next";
import { SummariesScreen } from "@/components/summaries/summaries-screen";

export const metadata: Metadata = {
  title: "Summaries | Reportlee",
  description: "Who reported, who is missing and what is blocking people.",
};

export default function SummariesPage() {
  return <SummariesScreen />;
}
