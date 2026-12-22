import type { Metadata } from "next";
import { DeliveriesScreen } from "@/components/stock/deliveries-screen";

export const metadata: Metadata = {
  title: "Deliveries | Reportlee",
  description: "Materials, deliveries and orders for your Workspace.",
};

export default function DeliveriesPage() {
  return <DeliveriesScreen />;
}
