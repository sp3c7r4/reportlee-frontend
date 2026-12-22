"use client";

import { useCallback, useEffect, useState } from "react";
import { DataPage } from "@/components/dashboard/page-wrappers";
import { useShell } from "@/components/dashboard/shell-context";
import { Button } from "@/components/ui/button";
import { members } from "@/lib/members";
import {
  type Line,
  type Material,
  needsReason,
  type Order,
  orderActionsFor,
  orderStatusLabel,
  type Supplier,
  showQty,
  stockApi,
} from "@/lib/stock";
import { LinesEditor, linesProblem } from "./lines-editor";
import { CARD, Empty, FIELD, Problem, useSpaceChoice } from "./shared";

function NewOrder({ onSaved }: { onSaved: () => void }) {
  const { workspace } = useShell();
  const { picker, spaceId } = useSpaceChoice();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([
    { materialId: "", quantity: "" },
  ]);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void stockApi
      .materials(workspace.id)
      .then((r) => r.ok && setMaterials(r.data));
    void stockApi
      .suppliers(workspace.id)
      .then((r) => r.ok && setSuppliers(r.data));
  }, [workspace.id]);

  const save = async () => {
    if (!supplierId) return setProblem("Choose a supplier.");
    const bad = linesProblem(lines);
    if (bad) return setProblem(bad);
    setBusy(true);
    setProblem(null);
    const r = await stockApi.addOrder(workspace.id, {
      spaceId,
      supplierId,
      lines: lines.map((l) => ({ ...l, quantity: l.quantity.trim() })),
      ...(note && { note }),
    });
    setBusy(false);
    if (!r.ok)
      return setProblem(Object.values(r.fieldErrors ?? {})[0] ?? r.message);
    onSaved();
  };

  return (
    <div className={`${CARD} flex flex-col gap-4`}>
      <h2 className="text-lg font-light">New order request</h2>
      <p className="text-sm text-muted-foreground">
        Materials and quantities only. Prices are not kept here.
      </p>
      {picker}
      <Problem message={problem} />
      <div>
        <label htmlFor="o-supplier" className="text-sm">
          Supplier
        </label>
        <select
          id="o-supplier"
          className={FIELD}
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
        >
          <option value="">Choose a supplier</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <LinesEditor materials={materials} lines={lines} onChange={setLines} />
      <div>
        <label htmlFor="o-note" className="text-sm">
          Note
        </label>
        <input
          id="o-note"
          className={FIELD}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <div>
        <Button type="button" disabled={busy} onClick={() => void save()}>
          Save as draft
        </Button>
      </div>
    </div>
  );
}

function OrderCard({ o, onChanged }: { o: Order; onChanged: () => void }) {
  const { workspace } = useShell();
  const [pending, setPending] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [people, setPeople] = useState<{ id: string; name: string }[]>([]);
  const [to, setTo] = useState("supplier");

  const act = async (key: string) => {
    if (needsReason(key) && pending !== key) return setPending(key);
    if (needsReason(key) && reason.trim().length < 2)
      return setProblem("Give a reason of 2 to 500 characters.");
    setBusy(true);
    setProblem(null);
    const r = await stockApi.act(
      workspace.id,
      o.id,
      key,
      needsReason(key) ? reason : undefined,
    );
    setBusy(false);
    if (!r.ok)
      return setProblem(
        r.fieldErrors?.supplierId ?? r.fieldErrors?.reason ?? r.message,
      );
    setPending(null);
    setReason("");
    if (key === "send" && r.data.emailQueued === false)
      window.alert(
        "The order is marked as sent, but the email to the supplier was not queued. Use Email to send it again.",
      );
    onChanged();
  };

  const openEmail = async () => {
    setEmailing(true);
    const r = await members.listMembers(workspace.id);
    if (r.ok)
      setPeople(r.data.map((m) => ({ id: m.membershipId, name: m.name })));
  };
  const sendEmail = async () => {
    setBusy(true);
    setProblem(null);
    const r = await stockApi.emailOrder(workspace.id, o.id, to);
    setBusy(false);
    if (!r.ok) return setProblem(r.fieldErrors?.to ?? r.message);
    setNotice("Queued. The email will go out shortly.");
    setEmailing(false);
  };

  return (
    <div className={CARD}>
      <p className="text-lg font-light">
        {o.number}, {o.supplierName}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {o.spaceName}, {orderStatusLabel(o.status)}, requested by{" "}
        {o.requestedBy}
        {o.approvedBy && `, approved by ${o.approvedBy}`}
      </p>
      <ul className="mt-2 text-sm">
        {o.lines.map((l) => (
          <li key={l.materialId}>
            {showQty(l.quantity)} {l.unit} {l.name}
            {o.status === "sent" && `, ${showQty(l.received)} received`}
          </li>
        ))}
      </ul>
      {o.reason && (
        <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
          Reason: {o.reason}
        </p>
      )}
      <Problem message={problem} />
      {notice && <output className="mt-2 block text-sm">{notice}</output>}
      <div className="mt-3 flex flex-wrap gap-2">
        {orderActionsFor(o).map((a) => (
          <Button
            key={a.key}
            type="button"
            variant={
              a.key === "cancel" || a.key === "return" ? "outline" : "default"
            }
            disabled={busy}
            onClick={() => void act(a.key)}
          >
            {a.label}
          </Button>
        ))}
        {o.actions.includes("email") && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => void openEmail()}
          >
            Email
          </Button>
        )}
      </div>
      {pending && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor={`or-${o.id}`} className="text-sm">
              Reason
            </label>
            <input
              id={`or-${o.id}`}
              className={FIELD}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <Button
            type="button"
            disabled={busy}
            onClick={() => void act(pending)}
          >
            Confirm
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setPending(null)}
          >
            Back
          </Button>
        </div>
      )}
      {emailing && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor={`oe-${o.id}`} className="text-sm">
              Send to
            </label>
            <select
              id={`oe-${o.id}`}
              className={FIELD}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            >
              <option value="supplier">The supplier</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="button"
            disabled={busy}
            onClick={() => void sendEmail()}
          >
            Send email
          </Button>
        </div>
      )}
      <p className="mt-3 text-sm">
        <a
          className="underline"
          href={`/print/orders/${o.id}?ws=${workspace.id}`}
          target="_blank"
          rel="noreferrer"
        >
          Print or save as PDF
        </a>
      </p>
    </div>
  );
}

export function OrdersScreen() {
  const { workspace } = useShell();
  const [items, setItems] = useState<Order[] | null>(null);
  const [more, setMore] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(
    async (cursor?: string) => {
      const r = await stockApi.orders(workspace.id, cursor);
      if (!r.ok) return setProblem(r.message);
      setItems((cur) =>
        cursor && cur ? [...cur, ...r.data.items] : r.data.items,
      );
      setMore(r.data.nextCursor);
    },
    [workspace.id],
  );
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <DataPage className="flex flex-col gap-6">
      <div className={CARD}>
        <h1 className="text-2xl font-light">Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ask for materials, get a Head or Admin to approve, then send it to the
          supplier.
        </p>
        <div className="mt-4">
          <Button type="button" onClick={() => setAdding(!adding)}>
            {adding ? "Close the form" : "New order request"}
          </Button>
        </div>
      </div>
      {adding && (
        <NewOrder
          onSaved={() => {
            setAdding(false);
            void load();
          }}
        />
      )}
      <Problem message={problem} />
      {items === null && !problem && <output>Loading orders</output>}
      {items?.length === 0 && (
        <div className={CARD}>
          <Empty text="No orders yet." />
        </div>
      )}
      {items?.map((o) => (
        <OrderCard key={o.id} o={o} onChanged={() => void load()} />
      ))}
      {more && (
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void load(more)}
          >
            Show older orders
          </Button>
        </div>
      )}
    </DataPage>
  );
}
