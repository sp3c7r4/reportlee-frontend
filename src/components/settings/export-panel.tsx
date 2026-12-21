"use client";

import { Download01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { entitlement } from "@/lib/entitlements";
import {
  defaultRange,
  type ExportFormat,
  type ExportKind,
  type ExportState,
  exportsApi,
  isActive,
  POLL_MS,
  rangeProblem,
} from "@/lib/exports";

const LABEL: Record<ExportKind, string> = {
  reports: "Export reports",
  audit: "Audit file",
  attendance: "Attendance file",
};

const field =
  "mt-1 w-full rounded-md border border-transparent bg-surface-muted px-3 py-2 text-[13px] text-ink outline-none focus-visible:border-ink/30";

/** @info - Admin only on the server too. The audit file shows its plan reason instead of hiding. */
export function ExportPanel() {
  const { workspace } = useShell();
  const [kind, setKind] = useState<ExportKind | null>(null);
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [range, setRange] = useState(() =>
    defaultRange(new Date().toISOString()),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState<ExportState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!current || !isActive(current.status)) return;
    timer.current = setTimeout(async () => {
      const next = await exportsApi.status(workspace.id, current.id);
      if (next.ok) setCurrent(next.data);
      else setError(next.message);
    }, POLL_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [current, workspace.id]);

  const start = async () => {
    if (!kind) return;
    const problem = rangeProblem(range.from, range.to);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const result = await exportsApi.request(workspace.id, {
      kind,
      format,
      ...range,
    });
    setBusy(false);
    if (result.ok) {
      setCurrent(result.data);
      setKind(null);
    } else setError(result.message);
  };

  const download = async () => {
    if (!current) return;
    const link = await exportsApi.download(workspace.id, current.id);
    if (link.ok) window.location.assign(link.data.url);
    else setError(link.message);
  };

  return (
    <div className="max-w-[720px]">
      <div className="flex flex-wrap gap-2">
        {(["reports", "audit", "attendance"] as const).map((item) => {
          const gate = entitlement(
            workspace.plan,
            item === "audit" ? "auditExport" : "reportsExport",
          );
          return (
            <button
              key={item}
              type="button"
              disabled={!gate.allowed}
              title={gate.allowed ? undefined : gate.reason}
              onClick={() => {
                setError(null);
                setKind(item);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#f6f7f9] px-3.5 text-[13px] text-ink/70 hover:bg-[#eef0f3] disabled:opacity-50 dark:bg-[#2a2b30]"
            >
              <HugeiconsIcon icon={Download01Icon} className="size-3.5" />
              {LABEL[item]}
              {gate.allowed ? "" : ` · ${gate.reason}`}
            </button>
          );
        })}
      </div>

      {current ? (
        <output className="mt-4 block text-[13px] text-ink/70">
          {isActive(current.status)
            ? `Building your ${current.kind === "audit" ? "audit file" : current.kind === "attendance" ? "attendance file" : "export"}. This can take a minute.`
            : current.status === "failed"
              ? (current.message ?? "The export could not be built.")
              : `Ready: ${current.rows ?? 0} rows. `}
          {current.status === "ready" ? (
            <button
              type="button"
              onClick={() => void download()}
              className="underline"
            >
              Download
            </button>
          ) : null}
        </output>
      ) : null}
      {error && !kind ? (
        <p className="mt-3 text-[13px] text-danger" role="alert">
          {error}
        </p>
      ) : null}

      <Dialog open={kind !== null} onOpenChange={(o) => !o && setKind(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{kind ? LABEL[kind] : ""}</DialogTitle>
            <DialogDescription>
              Choose a format and a date range. The file stays available for 7
              days.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <label
              className="block text-[12px] text-ink/60"
              htmlFor="ex-format"
            >
              Format
              <select
                id="ex-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as ExportFormat)}
                className={field}
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label
                className="block text-[12px] text-ink/60"
                htmlFor="ex-from"
              >
                From
                <input
                  id="ex-from"
                  type="date"
                  value={range.from}
                  onChange={(e) => setRange({ ...range, from: e.target.value })}
                  className={field}
                />
              </label>
              <label className="block text-[12px] text-ink/60" htmlFor="ex-to">
                To
                <input
                  id="ex-to"
                  type="date"
                  value={range.to}
                  onChange={(e) => setRange({ ...range, to: e.target.value })}
                  className={field}
                />
              </label>
            </div>
            {error ? (
              <p className="text-[12px] text-danger" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              onClick={() => void start()}
              disabled={busy}
              className="min-h-11 rounded-md bg-ink px-3 text-[12.5px] text-surface"
            >
              {busy ? "Requesting" : "Start export"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
