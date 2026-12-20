"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  auditLabel,
  auditTarget,
  operatorsApi,
  type PlatformAuditLine,
} from "@/lib/admin/operators";

export function AuditScreen() {
  const [lines, setLines] = useState<PlatformAuditLine[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (cursor?: string) => {
    setLoading(true);
    setFailure(null);
    const result = await operatorsApi.audit(cursor);
    setLoading(false);
    if (!result.ok) return setFailure(result.message);
    setLines((current) => [
      ...(cursor ? (current ?? []) : []),
      ...result.data.items,
    ]);
    setNext(result.data.nextCursor);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="flex flex-col gap-5">
      <header>
        <h1 className="text-[26px] tracking-[-0.02em]">Audit log</h1>
        <p className="text-[14px] text-ink/60">
          Every operator sign in and action, newest first. Lines cannot be
          edited or removed.
        </p>
      </header>
      {failure ? (
        <div role="alert" className="flex items-center gap-3 text-[14px]">
          {failure}
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : lines === null ? (
        <p className="text-[14px] text-ink/55">Loading the log</p>
      ) : lines.length === 0 ? (
        <p className="text-[14px] text-ink/55">
          Nothing has been recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13.5px]">
            <thead className="text-ink/55">
              <tr>
                <th className="py-2 pr-4 font-normal">When</th>
                <th className="py-2 pr-4 font-normal">Action</th>
                <th className="py-2 pr-4 font-normal">Who</th>
                <th className="py-2 pr-4 font-normal">Target</th>
                <th className="py-2 font-normal">Address</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => (
                <tr key={line.id} className="border-hairline border-t">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(line.createdAt).toLocaleString("en-GB")}
                  </td>
                  <td className="py-2 pr-4">{auditLabel(line.action)}</td>
                  <td className="py-2 pr-4">{line.actorName ?? "Unknown"}</td>
                  <td className="py-2 pr-4">{auditTarget(line.target)}</td>
                  <td className="py-2">{line.ip ?? "None"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {next ? (
        <div>
          <Button
            variant="outline"
            disabled={loading}
            onClick={() => void load(next)}
          >
            Older lines
          </Button>
        </div>
      ) : null}
    </section>
  );
}
