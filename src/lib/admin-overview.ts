/**
 * The Admin overview's numbers, built from rows the screen already loaded, with no React.
 * Nothing here is estimated: a figure the rows cannot give is null or zero, never a sample.
 */

import type { AdminOverviewData } from "../components/dashboard/overview/overview-data.ts";
import { type FigureRow, outcomes, submissionsByPeriod } from "./overview.ts";

const DAY = 86_400_000;

/** "Week of 7 December" -> "7 Dec", the short form the x axis has room for. */
function shortPeriod(label: string): string {
  const [day, month] = label.replace(/^Week of /, "").split(" ");
  return month ? `${day} ${month.slice(0, 3)}` : label;
}

export function adminOverviewFrom(input: {
  firstName: string;
  period: { id: string; dueAt: string };
  timeZone: string;
  rows: FigureRow[];
  /** People who owe a report this period (active, non-admin). */
  expected: number;
  /** Active people in the Workspace. */
  activeMembers: number | null;
  now: string;
}): AdminOverviewData {
  const sent = input.rows.filter((row) => row.submissionStatus !== "draft");
  const current = sent.filter((row) => row.periodId === input.period.id);
  const people = new Set(current.map((row) => row.authorMembershipId));
  const o = outcomes(current);

  const series = submissionsByPeriod(input.rows, 8);
  const onTime = series.reduce((n, p) => n + p.onTime, 0);
  const total = series.reduce((n, p) => n + p.onTime + p.late, 0);

  const dayKey = (ms: number) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: input.timeZone }).format(ms);
  const dayName = (ms: number) =>
    new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      timeZone: input.timeZone,
    }).format(ms);
  const now = Date.parse(input.now);
  const perDay = new Map<string, number>();
  for (const row of sent) {
    if (!row.submittedAt) continue;
    const key = dayKey(Date.parse(row.submittedAt));
    perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }
  const day = Array.from({ length: 8 }, (_, i) => {
    const ms = now - (7 - i) * DAY;
    const value = perDay.get(dayKey(ms)) ?? 0;
    return i === 7
      ? { label: "Today", value, open: true as const }
      : { label: dayName(ms), value };
  });

  return {
    firstName: input.firstName,
    closesAt: new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: input.timeZone,
    })
      .format(Date.parse(input.period.dueAt))
      .replace(",", ""),
    expected: input.expected,
    submitted: current.length,
    awaitingReview: o.pending,
    onTimeRate: total === 0 ? null : Math.round((onTime / total) * 100),
    activeMembers: input.activeMembers,
    bars: {
      week: series.map((p) => ({
        label: shortPeriod(p.label),
        value: p.onTime + p.late,
        ...(p.periodId === input.period.id ? { open: true as const } : {}),
      })),
      day,
    },
    status: [
      { key: "approved", label: "Approved", value: o.approved },
      { key: "review", label: "Awaiting review", value: o.pending },
      { key: "sentBack", label: "Sent back", value: o.changes },
      {
        key: "missing",
        label: "Not submitted",
        value: Math.max(0, input.expected - people.size),
      },
    ],
  };
}
