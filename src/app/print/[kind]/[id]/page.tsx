import type { Metadata } from "next";
import { Suspense } from "react";
import { PrintRecord } from "@/components/stock/print-record";

export const metadata: Metadata = {
  title: "Print | Reportlee",
  robots: { index: false, follow: false },
};

export default function PrintPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <PrintRecord params={params} />
    </Suspense>
  );
}
