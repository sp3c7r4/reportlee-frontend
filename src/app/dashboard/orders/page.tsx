import type { Metadata } from "next";
import { OrdersScreen } from "@/components/stock/orders-screen";

export const metadata: Metadata = {
  title: "Orders | Reportlee",
  description: "Materials, deliveries and orders for your Workspace.",
};

export default function OrdersPage() {
  return <OrdersScreen />;
}
