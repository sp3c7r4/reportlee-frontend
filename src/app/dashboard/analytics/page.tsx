import type { Metadata } from "next";
import { AnalyticsScreen } from "@/components/overview/analytics-screen";

export const metadata: Metadata = {
  title: "Analytics | Reportlee",
  description: "How reporting is going over time, for your role.",
};

export default function AnalyticsPage() {
  return <AnalyticsScreen />;
}
