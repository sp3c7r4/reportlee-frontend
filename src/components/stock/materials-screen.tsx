"use client";

import { useCallback, useEffect, useState } from "react";
import { DataPage } from "@/components/dashboard/page-wrappers";
import { useShell } from "@/components/dashboard/shell-context";
import { Button } from "@/components/ui/button";
import {
  canManage,
  type Material,
  quantityProblem,
  type StockRow,
  type Supplier,
  showQty,
  stockApi,
} from "@/lib/stock";
import { CARD, Empty, FIELD, Problem, useSpaceChoice } from "./shared";

type Tab = "stock" | "materials" | "suppliers";
type Act = { row: StockRow; mode: "use" | "adjust" } | null;

function StockTab() {
  const { workspace, membership } = useShell();
  const { picker, spaceId } = useSpaceChoice();
  const manage = canManage(membership.role);
  const [rows, setRows] = useState<StockRow[] | null>(null);
  const [act, setAct] = useState<Act>(null);
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    /* @info - An Admin with no Spaces still sees the Workspace-wide stock, which is empty. */
    const r = await stockApi.stock(workspace.id, spaceId);
    if (r.ok) setRows(r.data);
    else setProblem(r.message);
  }, [workspace.id, spaceId]);
  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    if (!act) return;
    const bad = quantityProblem(qty, act.mode === "adjust");
    if (bad) return setProblem(bad);
    setProblem(null);
    const body = {
      spaceId,
      materialId: act.row.materialId,
      quantity: qty.trim(),
    };
    const r =
      act.mode === "use"
        ? await stockApi.use(workspace.id, body)
        : await stockApi.adjust(workspace.id, { ...body, reason });
    if (!r.ok) return setProblem(r.fieldErrors?.reason ?? r.message);
    setNotice(
      r.data.negative
        ? "Saved. Stock is now below zero, so check the count."
        : "Saved.",
    );
    setAct(null);
    setQty("");
    setReason("");
    await load();
  };

  return (
    <div className="flex flex-col gap-4">
      {picker}
      <Problem message={problem} />
      {notice && <output className="text-sm">{notice}</output>}
      {rows === null && !problem && <output>Loading stock</output>}
      {rows?.length === 0 && (
        <Empty text="No materials yet. A Head or Admin adds them on the Materials tab." />
      )}
      {rows && rows.length > 0 && (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-2 font-normal">Material</th>
              <th className="py-2 font-normal">On hand</th>
              <th className="py-2 font-normal">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.materialId}
                className="border-t border-black/10 dark:border-white/10"
              >
                <td className="py-2">{r.name}</td>
                <td className="py-2">
                  {showQty(r.onHand)} {r.unit}
                  {r.negative && (
                    <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">
                      Below zero
                    </span>
                  )}
                </td>
                <td className="flex gap-2 py-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setAct({ row: r, mode: "use" });
                      setProblem(null);
                    }}
                  >
                    Use
                  </Button>
                  {manage && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setAct({ row: r, mode: "adjust" });
                        setProblem(null);
                      }}
                    >
                      Adjust
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {act && (
        <div className="flex flex-col gap-3 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
          <p className="text-sm">
            {act.mode === "use" ? "Use" : "Adjust"} {act.row.name} (
            {act.row.unit})
          </p>
          <label htmlFor="stock-qty" className="text-sm">
            {act.mode === "use"
              ? "Quantity used"
              : "Change (use a minus to remove)"}
          </label>
          <input
            id="stock-qty"
            className={FIELD}
            inputMode="decimal"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
          {act.mode === "adjust" && (
            <>
              <label htmlFor="stock-reason" className="text-sm">
                Reason
              </label>
              <input
                id="stock-reason"
                className={FIELD}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </>
          )}
          <div className="flex gap-2">
            <Button type="button" onClick={() => void submit()}>
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAct(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function CatalogTab({ kind }: { kind: "materials" | "suppliers" }) {
  const { workspace, membership } = useShell();
  const manage = canManage(membership.role);
  const [items, setItems] = useState<(Material | Supplier)[] | null>(null);
  const [name, setName] = useState("");
  const [extra, setExtra] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r =
      kind === "materials"
        ? await stockApi.materials(workspace.id)
        : await stockApi.suppliers(workspace.id);
    if (r.ok) setItems(r.data);
    else setProblem(r.message);
  }, [kind, workspace.id]);
  useEffect(() => {
    void load();
  }, [load]);

  const add = async () => {
    setProblem(null);
    const r =
      kind === "materials"
        ? await stockApi.addMaterial(workspace.id, { name, unit: extra })
        : await stockApi.addSupplier(workspace.id, {
            name,
            ...(extra && { email: extra }),
          });
    if (!r.ok)
      return setProblem(
        r.fieldErrors?.name ??
          r.fieldErrors?.unit ??
          r.fieldErrors?.email ??
          r.message,
      );
    setName("");
    setExtra("");
    await load();
  };

  return (
    <div className="flex flex-col gap-4">
      <Problem message={problem} />
      {items === null && !problem && <output>Loading</output>}
      {items?.length === 0 && (
        <Empty
          text={
            kind === "materials" ? "No materials yet." : "No suppliers yet."
          }
        />
      )}
      <ul className="flex flex-col gap-1 text-sm">
        {items?.map((i) => (
          <li key={i.id}>
            {i.name}
            {"unit" in i
              ? `, ${i.unit}`
              : i.email
                ? `, ${i.email}`
                : ", no email saved"}
          </li>
        ))}
      </ul>
      {manage ? (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="cat-name" className="text-sm">
              Name
            </label>
            <input
              id="cat-name"
              className={FIELD}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="cat-extra" className="text-sm">
              {kind === "materials"
                ? "Unit (bag, tonne, m)"
                : "Email (optional)"}
            </label>
            <input
              id="cat-extra"
              className={FIELD}
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
            />
          </div>
          <Button type="button" onClick={() => void add()}>
            {kind === "materials" ? "Add material" : "Add supplier"}
          </Button>
        </div>
      ) : (
        <Empty text="A Head of Space or Workspace Admin adds to this list." />
      )}
    </div>
  );
}

export function MaterialsScreen() {
  const [tab, setTab] = useState<Tab>("stock");
  return (
    <DataPage className="flex flex-col gap-6">
      <div className={CARD}>
        <h1 className="text-2xl font-light">Materials</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Stock on hand in each Space, built from what was received, used and
          counted.
        </p>
        <div className="mt-4 flex gap-2">
          {(["stock", "materials", "suppliers"] as const).map((t) => (
            <Button
              key={t}
              type="button"
              variant={tab === t ? "default" : "outline"}
              onClick={() => setTab(t)}
            >
              {t === "stock"
                ? "Stock"
                : t === "materials"
                  ? "Materials"
                  : "Suppliers"}
            </Button>
          ))}
        </div>
      </div>
      <div className={CARD}>
        {tab === "stock" ? <StockTab /> : <CatalogTab kind={tab} />}
      </div>
    </DataPage>
  );
}
