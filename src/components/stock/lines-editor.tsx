"use client";

import { Button } from "@/components/ui/button";
import { type Line, type Material, quantityProblem } from "@/lib/stock";
import { FIELD } from "./shared";

/** Material and quantity rows. Quantity problems show under the row they belong to. */
export function LinesEditor({
  materials,
  lines,
  onChange,
}: {
  materials: Material[];
  lines: Line[];
  onChange: (next: Line[]) => void;
}) {
  const set = (i: number, patch: Partial<Line>) =>
    onChange(lines.map((l, n) => (n === i ? { ...l, ...patch } : l)));
  return (
    <div className="flex flex-col gap-3">
      {lines.map((l, i) => {
        const bad = l.quantity ? quantityProblem(l.quantity) : null;
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: rows have no id until saved
          <div key={i} className="flex flex-wrap items-start gap-2">
            <select
              aria-label={`Material for line ${i + 1}`}
              className={`${FIELD} w-auto min-w-40`}
              value={l.materialId}
              onChange={(e) => set(i, { materialId: e.target.value })}
            >
              <option value="">Choose a material</option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.unit})
                </option>
              ))}
            </select>
            <div>
              <input
                aria-label={`Quantity for line ${i + 1}`}
                className={`${FIELD} w-28`}
                inputMode="decimal"
                placeholder="Quantity"
                value={l.quantity}
                onChange={(e) => set(i, { quantity: e.target.value })}
              />
              {bad && <p className="mt-1 text-xs text-red-700">{bad}</p>}
            </div>
            {lines.length > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => onChange(lines.filter((_, n) => n !== i))}
              >
                Remove
              </Button>
            )}
          </div>
        );
      })}
      {lines.length < 50 && (
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              onChange([...lines, { materialId: "", quantity: "" }])
            }
          >
            Add a line
          </Button>
        </div>
      )}
    </div>
  );
}

/** The first problem with the rows, or null. Checked before any request. */
export function linesProblem(lines: Line[]): string | null {
  if (lines.some((l) => !l.materialId))
    return "Choose a material on every line.";
  for (const l of lines) {
    const bad = quantityProblem(l.quantity);
    if (bad) return bad;
  }
  return null;
}
