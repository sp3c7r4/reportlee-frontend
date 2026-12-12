"use client";

import { useEffect, useMemo, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import type { RosterMember } from "@/data/members";
import type { Report, ReportingPeriod } from "@/data/reports";
import { members } from "@/lib/members";
import {
  type FigureRow,
  rowsFromReports,
  rowsFromReview,
} from "@/lib/overview";
import { type ReviewReportDto, reportsApi } from "@/lib/reports";

/** The most reports one page of figures is built from; said out loud when it is reached. */
export const WINDOW = 100;

/**
 * What the Dashboard and Analytics screens count: the open period, the person's own reports, and for
 * reviewers the review list and roster the server scopes by role. Nothing is estimated here or after it.
 */
export function useReportFigures() {
  const { membership, workspace } = useShell();
  const role = membership.role;
  const [period, setPeriod] = useState<ReportingPeriod | null>(null);
  const [own, setOwn] = useState<Report[] | null>(null);
  const [review, setReview] = useState<ReviewReportDto[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    void tick;
    setMessage(null);
    setOwn(null);
    void (async () => {
      const open = await reportsApi.currentPeriod(workspace.id);
      if (!live) return;
      if (!open.ok) {
        setMessage(open.message);
        return;
      }
      const reviewer = role !== "staff";
      const [mine, queue, people] = await Promise.all([
        reportsApi.myReports(workspace.id, { limit: WINDOW }),
        reviewer
          ? reportsApi.reviewList(workspace.id, { limit: WINDOW })
          : Promise.resolve(null),
        reviewer ? members.listMembers(workspace.id) : Promise.resolve(null),
      ]);
      if (!live) return;
      if (!mine.ok && !(queue?.ok ?? false)) {
        setMessage(mine.ok ? "Reports could not be loaded." : mine.message);
        return;
      }
      setPeriod(open.data);
      if (people?.ok) setRoster(people.data);
      if (queue?.ok) setReview(queue.data);
      /* @info - Last, because a screen draws only once the reports are here. */
      setOwn(mine.ok ? mine.data : []);
    })();
    return () => {
      live = false;
    };
  }, [role, tick, workspace.id]);

  const rows: FigureRow[] | null = useMemo(
    () =>
      own === null
        ? null
        : role === "staff"
          ? rowsFromReports(own, membership.space)
          : rowsFromReview(review),
    [own, review, role, membership.space],
  );

  return {
    period,
    rows,
    roster,
    message,
    retry: () => setTick((n) => n + 1),
  };
}
