import type { Metadata } from "next";
import { MaterialsScreen } from "@/components/stock/materials-screen";

export const metadata: Metadata = {
  title: "Materials | Reportlee",
  description: "Materials, deliveries and orders for your Workspace.",
};

export default function MaterialsPage() {
  return <MaterialsScreen />;
}
