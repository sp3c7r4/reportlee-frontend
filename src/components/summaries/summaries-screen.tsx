"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DataPage } from "@/components/dashboard/page-wrappers";
import { useShell } from "@/components/dashboard/shell-context";
import { CARD, Empty, Problem } from "@/components/stock/shared";
import { Button } from "@/components/ui/button";
import {
  canSeeSummaries,
  countsLine,
  type Summary,
  type SummaryCard,
  scopeLabel,
  statusLabel,
  summariesApi,
} from "@/lib/summaries";

/* @info - Heads and Admins only. The server returns 403 to Staff, so a Staff member who opens
   the address sees a plain message, not a broken page. */

function Detail({ id, onChanged }: { id: string; onChanged: () => void }) {
  const { workspace, membership } = useShell();
  const [s, setS] = useState<Summary | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await summariesApi.get(workspace.id, id);
    if (r.ok) setS(r.data);
    else setProblem(r.message);
  }, [workspace.id, id]);
  useEffect(() => {
    void load();
  }, [load]);

  const retry = async () => {
    setBusy(true);
    setProblem(null);
    const r = await summariesApi.regenerate(workspace.id, id);
    if (!r.ok) setProblem(r.message);
    else {
      setTimeout(() => {
        void load();
        onChanged();
        setBusy(false);
      }, 4000);
      return;
    }
    setBusy(false);
  };

  if (!s)
    return problem ? <Problem message={problem} /> : <output>Loading</output>;
  return (
    <div className="mt-4 flex flex-col gap-4 border-t border-black/10 pt-4 dark:border-white/10">
      <Problem message={problem} />
      {s.status === "pending" && <output>Writing the summary</output>}
      {s.text ? (
        <>
          <p className="text-sm leading-relaxed">{s.text}</p>
          <p className="text-xs text-muted-foreground">
            Written by an AI assistant from the reports. Read it before you rely
            on it.
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {s.status === "failed"
            ? "Summary text unavailable. The counts and blockers below are still correct."
            : "No written summary for this period."}
        </p>
      )}
      <div>
        <h3 className="text-sm font-medium">Missing</h3>
        {s.missingNames.length === 0 ? (
          <Empty text="Nobody is missing." />
        ) : (
          <p className="text-sm">{s.missingNames.join(", ")}</p>
        )}
      </div>
      <div>
        <h3 className="text-sm font-medium">Blockers</h3>
        {s.blockers.length === 0 ? (
          <Empty text="No blockers reported." />
        ) : (
          <ul className="mt-1 flex flex-col gap-2 text-sm">
            {s.blockers.map((b) => (
              <li key={`${b.reportId}-${b.text.slice(0, 12)}`}>
                <Link
                  href={`/dashboard/reports/${b.reportId}`}
                  className="underline"
                >
                  {b.authorName}
                </Link>
                : {b.text}
              </li>
            ))}
          </ul>
        )}
      </div>
      {(membership.role === "admin" || membership.role === "head") && (
        <div>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => void retry()}
          >
            {s.status === "failed" ? "Retry" : "Write it again"}
          </Button>
        </div>
      )}
    </div>
  );
}

export function SummariesScreen() {
  const { workspace, membership } = useShell();
  const [kind, setKind] = useState<"period" | "month">("period");
  const [items, setItems] = useState<SummaryCard[] | null>(null);
  const [more, setMore] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(
    async (cursor?: string) => {
      setProblem(null);
      const r = await summariesApi.list(workspace.id, kind, cursor);
      if (!r.ok) return setProblem(r.message);
      setItems((cur) =>
        cursor && cur ? [...cur, ...r.data.items] : r.data.items,
      );
      setMore(r.data.nextCursor);
    },
    [workspace.id, kind],
  );
  useEffect(() => {
    if (canSeeSummaries(membership.role)) void load();
  }, [load, membership.role]);

  if (!canSeeSummaries(membership.role))
    return (
      <DataPage>
        <div className={CARD}>
          <h1 className="text-2xl font-light">Summaries</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Summaries are for Heads of Space and Workspace Admins.
          </p>
        </div>
      </DataPage>
    );

  return (
    <DataPage className="flex flex-col gap-6">
      <div className={CARD}>
        <h1 className="text-2xl font-light">Summaries</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Who reported, who is missing and what is blocking people, for each
          closed period.
        </p>
        <div className="mt-4 flex gap-2">
          {(["period", "month"] as const).map((k) => (
            <Button
              key={k}
              type="button"
              variant={kind === k ? "default" : "outline"}
              onClick={() => {
                setItems(null);
                setOpen(null);
                setKind(k);
              }}
            >
              {k === "period" ? "Periods" : "Months"}
            </Button>
          ))}
        </div>
      </div>
      <Problem message={problem} />
      {items === null && !problem && <output>Loading summaries</output>}
      {items?.length === 0 && (
        <div className={CARD}>
          <Empty text="No summaries yet. One appears an hour after a period is due." />
        </div>
      )}
      {items?.map((s) => (
        <div key={s.id} className={CARD}>
          <button
            type="button"
            className="w-full text-left"
            aria-expanded={open === s.id}
            onClick={() => setOpen(open === s.id ? null : s.id)}
          >
            <span className="block text-lg font-light">
              {s.periodLabel}, {scopeLabel(s)}
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {countsLine(s.counts)}
              {s.blockerCount > 0 &&
                `, ${s.blockerCount} blocker${s.blockerCount === 1 ? "" : "s"}`}
            </span>
            {s.status !== "ready" && (
              <span className="mt-1 block text-xs text-amber-700 dark:text-amber-300">
                {statusLabel(s.status)}
              </span>
            )}
          </button>
          {open === s.id && <Detail id={s.id} onChanged={() => void load()} />}
        </div>
      ))}
      {more && (
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void load(more)}
          >
            Show older summaries
          </Button>
        </div>
      )}
    </DataPage>
  );
}
