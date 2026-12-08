/**
 * The figures behind the Overview, with no React: plain functions over plain rows, so the
 * numbers on screen can be checked in a Node test.
 *
 * Everything here counts what the server already told us. It never estimates. A person's
 * rows come from their own reports; a reviewer's rows come from the review list the server
 * scopes by role, so a figure can only be built from reports the viewer may open.
 */

import type { ReviewReportDto } from "./reports.ts";

export type FigureRow = {
  id: string;
  periodId: string;
  periodLabel: string;
  authorMembershipId: string;
  space: string | null;
  submissionStatus: "draft" | "submitted" | "late";
  reviewStatus: "pending" | "approved" | "rejected";
  submittedAt: string | null;
};

export type FigureViewer = {
  role: "staff" | "head" | "admin";
  space: string | null;
  membershipId: string;
};

type RosterPerson = {
  name: string;
  membershipId: string;
  role: string;
  space: string | null;
  active: boolean;
};

export type PeriodPoint = {
  periodId: string;
  label: string;
  onTime: number;
  late: number;
};

export type Outcomes = { approved: number; pending: number; changes: number };

export type SpaceOutcomes = Outcomes & { space: string; total: number };

export type Coverage = {
  expected: number;
  onTime: number;
  late: number;
  missing: number;
  awaiting: number;
  decided: number;
};

const submitted = (rows: FigureRow[]) =>
  rows.filter((row) => row.submissionStatus !== "draft");

/** One point per period, oldest first, keeping the most recent `max` periods. */
export function submissionsByPeriod(rows: FigureRow[], max = 8): PeriodPoint[] {
  const periods = new Map<
    string,
    { label: string; first: number; onTime: number; late: number }
  >();
  for (const row of submitted(rows)) {
    const at = row.submittedAt ? Date.parse(row.submittedAt) : 0;
    const entry = periods.get(row.periodId) ?? {
      label: row.periodLabel,
      first: at,
      onTime: 0,
      late: 0,
    };
    entry.first = Math.min(entry.first, at);
    if (row.submissionStatus === "late") entry.late += 1;
    else entry.onTime += 1;
    periods.set(row.periodId, entry);
  }
  return [...periods.entries()]
    .sort((a, b) => a[1].first - b[1].first)
    .slice(-max)
    .map(([periodId, p]) => ({
      periodId,
      label: p.label,
      onTime: p.onTime,
      late: p.late,
    }));
}

export function outcomes(rows: FigureRow[]): Outcomes {
  const result: Outcomes = { approved: 0, pending: 0, changes: 0 };
  for (const row of submitted(rows)) {
    if (row.reviewStatus === "approved") result.approved += 1;
    else if (row.reviewStatus === "rejected") result.changes += 1;
    else result.pending += 1;
  }
  return result;
}

/** The busiest Spaces first; a report with no Space is shown as "No Space", never dropped. */
export function outcomesBySpace(rows: FigureRow[], max = 8): SpaceOutcomes[] {
  const spaces = new Map<string, FigureRow[]>();
  for (const row of submitted(rows)) {
    const name = row.space ?? "No Space";
    spaces.set(name, [...(spaces.get(name) ?? []), row]);
  }
  return [...spaces.entries()]
    .map(([space, list]) => {
      const o = outcomes(list);
      return { space, ...o, total: list.length };
    })
    .sort((a, b) => b.total - a.total || a.space.localeCompare(b.space))
    .slice(0, max);
}

/**
 * Outcomes per period, newest first. The field is called `space` so the same chart draws it:
 * for a Head or a person with one Space, the period is the useful grouping.
 */
export function outcomesByPeriod(rows: FigureRow[], max = 8): SpaceOutcomes[] {
  const periods = new Map<
    string,
    { label: string; first: number; rows: FigureRow[] }
  >();
  for (const row of submitted(rows)) {
    const at = row.submittedAt ? Date.parse(row.submittedAt) : 0;
    const entry = periods.get(row.periodId) ?? {
      label: row.periodLabel,
      first: at,
      rows: [],
    };
    entry.first = Math.min(entry.first, at);
    entry.rows.push(row);
    periods.set(row.periodId, entry);
  }
  return [...periods.values()]
    .sort((a, b) => b.first - a.first)
    .slice(0, max)
    .map((p) => ({
      space: p.label,
      ...outcomes(p.rows),
      total: p.rows.length,
    }));
}

/**
 * This period, for the viewer's scope. Expected people are the active non-Admins the viewer
 * is responsible for (a Head: their Space; an Admin: everyone; Staff: themselves). Missing
 * is expected people minus people who submitted, and never below zero.
 */
export function coverage(input: {
  rows: FigureRow[];
  roster: RosterPerson[];
  viewer: FigureViewer;
  periodId: string;
}): Coverage {
  const { viewer } = input;
  const inPeriod = submitted(input.rows).filter(
    (row) => row.periodId === input.periodId,
  );
  const expected =
    viewer.role === "staff"
      ? 1
      : input.roster.filter((person) => {
          if (person.role === "admin" || !person.active) return false;
          return viewer.role === "head" ? person.space === viewer.space : true;
        }).length;
  const people = new Set(inPeriod.map((row) => row.authorMembershipId));
  const o = outcomes(inPeriod);
  return {
    expected,
    onTime: inPeriod.filter((row) => row.submissionStatus === "submitted")
      .length,
    late: inPeriod.filter((row) => row.submissionStatus === "late").length,
    missing: Math.max(0, expected - people.size),
    awaiting: o.pending,
    decided: o.approved + o.changes,
  };
}

type OwnReport = {
  id: string;
  periodId: string;
  periodLabel?: string;
  authorMembershipId: string;
  submissionStatus: FigureRow["submissionStatus"] | "missing";
  reviewStatus: FigureRow["reviewStatus"];
  submittedAt: string;
};

/** A person's own reports. Their Space is the one on their Membership; a "missing" one is not a report. */
export function rowsFromReports(
  reports: OwnReport[],
  space: string | null,
): FigureRow[] {
  return reports.flatMap((report) =>
    report.submissionStatus === "missing"
      ? []
      : [
          {
            id: report.id,
            periodId: report.periodId,
            periodLabel: report.periodLabel ?? `Period ${report.periodId}`,
            authorMembershipId: report.authorMembershipId,
            space,
            submissionStatus: report.submissionStatus,
            reviewStatus: report.reviewStatus,
            submittedAt: report.submittedAt,
          },
        ],
  );
}

/** @info - A "missing" row is a person with nothing submitted: it is not a report, so it is left out. */
export function rowsFromReview(list: ReviewReportDto[]): FigureRow[] {
  return list.flatMap((row) =>
    row.submissionStatus === "missing"
      ? []
      : [
          {
            id: row.id,
            periodId: row.periodId,
            periodLabel: row.periodLabel,
            authorMembershipId: row.authorMembershipId,
            space: row.space,
            submissionStatus: row.submissionStatus,
            reviewStatus: row.reviewStatus,
            submittedAt: row.submittedAt,
          },
        ],
  );
}

/** Time to the deadline in the two largest units, or how long past it. */
export function dueIn(dueIso: string, nowIso: string): string {
  const ms = Date.parse(dueIso) - Date.parse(nowIso);
  const mins = Math.floor(Math.abs(ms) / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const span =
    d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${mins % 60}m` : `${mins}m`;
  return ms >= 0 ? `${span} left` : `${span} overdue`;
}

export type LedgerRow = {
  membershipId: string;
  name: string;
  space: string | null;
  state: "on_time" | "late" | "missing";
  review: FigureRow["reviewStatus"] | null;
  reportId: string | null;
};

/**
 * One row per person the viewer is responsible for, this period. People who still need chasing
 * come first (missing, then late, then waiting on review), decided ones last.
 */
export function ledger(input: {
  rows: FigureRow[];
  roster: RosterPerson[];
  viewer: FigureViewer;
  periodId: string;
}): LedgerRow[] {
  const { viewer } = input;
  const mine = submitted(input.rows).filter(
    (row) => row.periodId === input.periodId,
  );
  const people = input.roster.filter((person) => {
    if (viewer.role === "staff")
      return person.membershipId === viewer.membershipId;
    if (person.role === "admin" || !person.active) return false;
    return viewer.role === "head" ? person.space === viewer.space : true;
  });
  const rank = (r: LedgerRow) =>
    r.state === "missing"
      ? 0
      : r.state === "late"
        ? 1
        : r.review === "pending"
          ? 2
          : 3;
  return people
    .map((person): LedgerRow => {
      const report = mine.find(
        (row) => row.authorMembershipId === person.membershipId,
      );
      return {
        membershipId: person.membershipId,
        name: person.name,
        space: person.space,
        state: !report
          ? "missing"
          : report.submissionStatus === "late"
            ? "late"
            : "on_time",
        review: report ? report.reviewStatus : null,
        reportId: report ? report.id : null,
      };
    })
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}
