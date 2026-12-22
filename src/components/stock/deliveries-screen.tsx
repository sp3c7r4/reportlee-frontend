"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DataPage } from "@/components/dashboard/page-wrappers";
import { useShell } from "@/components/dashboard/shell-context";
import { Button } from "@/components/ui/button";
import { putWithProgress } from "@/lib/attachment-upload";
import {
  type Delivery,
  deliveryStatusLabel,
  type Line,
  type Material,
  type Supplier,
  showQty,
  stockApi,
} from "@/lib/stock";
import { LinesEditor, linesProblem } from "./lines-editor";
import { CARD, Empty, FIELD, Problem, useSpaceChoice } from "./shared";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX = 10 * 1024 * 1024;

function NewDelivery({ onSaved }: { onSaved: () => void }) {
  const { workspace } = useShell();
  const { picker, spaceId } = useSpaceChoice();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([
    { materialId: "", quantity: "" },
  ]);
  const [keys, setKeys] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void stockApi
      .materials(workspace.id)
      .then((r) => r.ok && setMaterials(r.data));
    void stockApi
      .suppliers(workspace.id)
      .then((r) => r.ok && setSuppliers(r.data));
  }, [workspace.id]);

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type))
      return setProblem("Use a JPEG, PNG or WebP photo.");
    if (file.size > PHOTO_MAX)
      return setProblem("The photo must be 10 MB or smaller.");
    if (keys.length >= 5) return setProblem("Use 5 photos or fewer.");
    setBusy(true);
    setProblem(null);
    const signed = await stockApi.deliveryPresign(workspace.id, file);
    if (!signed.ok) {
      setBusy(false);
      return setProblem(signed.message);
    }
    const put = await putWithProgress(
      signed.data.uploadUrl,
      file,
      () => undefined,
    );
    setBusy(false);
    if (!put.ok) return setProblem(put.message);
    setKeys((k) => [...k, signed.data.key]);
  };

  const save = async () => {
    if (!supplierId) return setProblem("Choose a supplier.");
    const bad = linesProblem(lines);
    if (bad) return setProblem(bad);
    setBusy(true);
    setProblem(null);
    const r = await stockApi.addDelivery(workspace.id, {
      spaceId,
      supplierId,
      lines: lines.map((l) => ({ ...l, quantity: l.quantity.trim() })),
      photoKeys: keys,
      ...(ref && { ref }),
      ...(note && { note }),
    });
    setBusy(false);
    if (!r.ok)
      return setProblem(Object.values(r.fieldErrors ?? {})[0] ?? r.message);
    onSaved();
  };

  return (
    <div className={`${CARD} flex flex-col gap-4`}>
      <h2 className="text-lg font-light">New delivery note</h2>
      {picker}
      <Problem message={problem} />
      <div className="flex flex-wrap gap-3">
        <div>
          <label htmlFor="d-supplier" className="text-sm">
            Supplier
          </label>
          <select
            id="d-supplier"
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
        <div>
          <label htmlFor="d-ref" className="text-sm">
            Reference on the paper
          </label>
          <input
            id="d-ref"
            className={FIELD}
            value={ref}
            onChange={(e) => setRef(e.target.value)}
          />
        </div>
      </div>
      <LinesEditor materials={materials} lines={lines} onChange={setLines} />
      <div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-label="Add a photo of the delivery note"
          onChange={(e) => {
            void addPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          Add a photo
        </Button>
        <span className="ml-3 text-sm text-muted-foreground">
          {keys.length} of 5 photos
        </span>
      </div>
      <div>
        <label htmlFor="d-note" className="text-sm">
          Note
        </label>
        <input
          id="d-note"
          className={FIELD}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <div>
        <Button type="button" disabled={busy} onClick={() => void save()}>
          Save delivery note
        </Button>
      </div>
    </div>
  );
}

function Row({ d, onChanged }: { d: Delivery; onChanged: () => void }) {
  const { workspace } = useShell();
  const [reason, setReason] = useState("");
  const [disputing, setDisputing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => ReturnType<typeof stockApi.receive>) => {
    setBusy(true);
    setProblem(null);
    const r = await fn();
    setBusy(false);
    if (!r.ok) return setProblem(r.fieldErrors?.reason ?? r.message);
    setDisputing(false);
    onChanged();
  };

  return (
    <div className={CARD}>
      <p className="text-lg font-light">
        {d.supplierName}
        {d.ref ? `, ${d.ref}` : ""}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {d.spaceName}, {deliveryStatusLabel(d.status)}
        {d.orderNumber !== null &&
          `, for order PO-${String(d.orderNumber).padStart(4, "0")}`}
        {d.photoCount > 0 &&
          `, ${d.photoCount} photo${d.photoCount === 1 ? "" : "s"}`}
      </p>
      <ul className="mt-2 text-sm">
        {d.lines.map((l) => (
          <li key={`${l.materialId}-${l.quantity}`}>
            {showQty(l.quantity)} {l.unit} {l.name}
          </li>
        ))}
      </ul>
      {d.disputeReason && (
        <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
          Disputed: {d.disputeReason}
        </p>
      )}
      <Problem message={problem} />
      {d.status === "draft" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            disabled={busy}
            onClick={() => void run(() => stockApi.receive(workspace.id, d.id))}
          >
            Mark as received
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setDisputing(!disputing)}
          >
            Dispute
          </Button>
        </div>
      )}
      {disputing && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor={`dr-${d.id}`} className="text-sm">
              What is wrong
            </label>
            <input
              id={`dr-${d.id}`}
              className={FIELD}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <Button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(() => stockApi.dispute(workspace.id, d.id, reason))
            }
          >
            Save dispute
          </Button>
        </div>
      )}
      <p className="mt-3 text-sm">
        <a
          className="underline"
          href={`/print/deliveries/${d.id}?ws=${workspace.id}`}
          target="_blank"
          rel="noreferrer"
        >
          Print or save as PDF
        </a>
      </p>
    </div>
  );
}

export function DeliveriesScreen() {
  const { workspace } = useShell();
  const [items, setItems] = useState<Delivery[] | null>(null);
  const [more, setMore] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(
    async (cursor?: string) => {
      const r = await stockApi.deliveries(workspace.id, cursor);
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
        <h1 className="text-2xl font-light">Deliveries</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Record what a supplier brought. Stock changes only when a note is
          marked as received.
        </p>
        <div className="mt-4">
          <Button type="button" onClick={() => setAdding(!adding)}>
            {adding ? "Close the form" : "New delivery note"}
          </Button>
        </div>
      </div>
      {adding && (
        <NewDelivery
          onSaved={() => {
            setAdding(false);
            void load();
          }}
        />
      )}
      <Problem message={problem} />
      {items === null && !problem && <output>Loading deliveries</output>}
      {items?.length === 0 && (
        <div className={CARD}>
          <Empty text="No delivery notes yet." />
        </div>
      )}
      {items?.map((d) => (
        <Row key={d.id} d={d} onChanged={() => void load()} />
      ))}
      {more && (
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void load(more)}
          >
            Show older delivery notes
          </Button>
        </div>
      )}
    </DataPage>
  );
}
