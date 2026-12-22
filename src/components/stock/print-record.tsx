"use client";

import { use, useEffect, useState } from "react";
import { type Delivery, type Order, showQty, stockApi } from "@/lib/stock";

/* @info - No shell and no navigation: this page exists to be printed or saved as PDF from the browser (D6).
   It reads the Workspace id from the address and asks the same guarded API as every other screen. */

export function PrintRecord({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = use(params);
  const [record, setRecord] = useState<Order | Delivery | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    const ws = new URLSearchParams(window.location.search).get("ws");
    if (!ws || (kind !== "orders" && kind !== "deliveries"))
      return setProblem("This page cannot be shown.");
    void (
      kind === "orders" ? stockApi.order(ws, id) : stockApi.delivery(ws, id)
    ).then((r) => (r.ok ? setRecord(r.data) : setProblem(r.message)));
  }, [kind, id]);

  if (problem)
    return (
      <p role="alert" className="p-8">
        {problem}
      </p>
    );
  if (!record) return <output className="block p-8">Loading</output>;
  const isOrder = "number" in record;
  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl bg-white p-8 text-sm text-black">
      <h1 className="text-2xl font-light">
        {isOrder
          ? `Purchase order ${record.number}`
          : `Delivery note ${record.ref ?? record.id}`}
      </h1>
      <p className="mt-1">Space: {record.spaceName}</p>
      <p>Supplier: {record.supplierName}</p>
      {isOrder && (
        <>
          <p>Requested by: {record.requestedBy}</p>
          <p>Approved by: {record.approvedBy ?? "Not yet approved"}</p>
        </>
      )}
      <p>Date: {new Date(record.createdAt).toLocaleDateString("en-GB")}</p>
      <table className="mt-6 w-full border-t border-black/20">
        <thead>
          <tr className="text-left">
            <th className="py-2 font-medium">Material</th>
            <th className="py-2 font-medium">Quantity</th>
          </tr>
        </thead>
        <tbody>
          {record.lines.map((l) => (
            <tr
              key={`${l.materialId}-${l.quantity}`}
              className="border-t border-black/10"
            >
              <td className="py-2">{l.name}</td>
              <td className="py-2">
                {showQty(l.quantity)} {l.unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        type="button"
        className="mt-8 rounded-full border px-4 py-2 print:hidden"
        onClick={() => window.print()}
      >
        Print or save as PDF
      </button>
    </main>
  );
}
