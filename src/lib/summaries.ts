import { api } from "./api.ts";
import type { Role } from "./me.ts";

/**
 * Period and month summaries: `/workspaces/:wsId/summaries`. Counts, missing names and blockers are
 * rows the server counted; the text is optional prose. Heads and Admins read, Staff do not.
 */

export type SummaryCounts = {
  expected: number;
  submitted: number;
  late: number;
  missing: number;
};
export type Blocker = { reportId: string; authorName: string; text: string };
export type SummaryStatus = "pending" | "ready" | "failed";

export type SummaryCard = {
  id: string;
  kind: "period" | "month";
  spaceId: string | null;
  spaceName: string | null;
  periodLabel: string;
  status: SummaryStatus;
  counts: SummaryCounts;
  text: string | null;
  aiUsed: boolean;
  generatedAt: string | null;
  blockerCount: number;
};
export type Summary = Omit<SummaryCard, "blockerCount"> & {
  missingNames: string[];
  blockers: Blocker[];
};

export const canSeeSummaries = (role: Role): boolean =>
  role === "head" || role === "admin";

/** "Whole Workspace" for the row with no Space, the Space name otherwise. */
export const scopeLabel = (s: { spaceName: string | null }): string =>
  s.spaceName ?? "Whole Workspace";

export const statusLabel = (s: SummaryStatus): string =>
  s === "pending"
    ? "Being written"
    : s === "failed"
      ? "Summary text unavailable"
      : "Ready";

/** "6 of 8 submitted, 1 late, 2 missing". Never divides, so an empty period reads cleanly. */
export function countsLine(c: SummaryCounts): string {
  const parts = [`${c.submitted} of ${c.expected} submitted`];
  if (c.late > 0) parts.push(`${c.late} late`);
  if (c.missing > 0) parts.push(`${c.missing} missing`);
  return parts.join(", ");
}

export const summariesApi = {
  list: (workspaceId: string, kind: "period" | "month", cursor?: string) =>
    api.get<{ items: SummaryCard[]; nextCursor: string | null }>(
      `/workspaces/${workspaceId}/summaries?kind=${kind}${cursor ? `&cursor=${cursor}` : ""}`,
    ),
  get: (workspaceId: string, id: string) =>
    api.get<Summary>(`/workspaces/${workspaceId}/summaries/${id}`),
  regenerate: (workspaceId: string, id: string) =>
    api.post<{ id: string; status: "pending" }>(
      `/workspaces/${workspaceId}/summaries/${id}/regenerate`,
      {},
    ),
};
