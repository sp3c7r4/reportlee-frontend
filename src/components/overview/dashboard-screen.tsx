"use client";

import { AdminOverview } from "@/components/dashboard/overview/admin-overview";
import { useShell } from "@/components/dashboard/shell-context";
import { adminOverviewFrom } from "@/lib/admin-overview";
import { FiguresSkeleton } from "./figures-skeleton";
import { useReportFigures } from "./use-figures";

/**
 * The Dashboard, for every role: the same floating panel, counted from what the server returned for
 * this viewer. Admins see the Workspace, a Head sees their Space, Staff see their own reports.
 * Export and New task are not passed: the app has neither flow yet, so those buttons stay hidden.
 */
export function DashboardScreen() {
  const { membership, user, workspace } = useShell();
  const { period, rows, roster, message, retry } = useReportFigures();

  if (period === null || rows === null) {
    return <FiguresSkeleton message={message} onRetry={retry} />;
  }

  const role = membership.role;
  const people = roster.filter(
    (p) => p.active && (role === "admin" || p.space === membership.space),
  );
  /* @info - Staff are refused the roster, so they have no member count; the card hides rather than guess. */
  const activeMembers = role === "staff" ? null : people.length;
  const expected =
    role === "staff" ? 1 : people.filter((p) => p.role !== "admin").length;

  return (
    <div className="flex min-h-[calc(100dvh-4.25rem)] flex-col pt-3 pr-3 pb-3 pl-1.5">
      <AdminOverview
        className="flex-1"
        data={adminOverviewFrom({
          firstName: user.name.split(" ")[0] ?? user.name,
          period,
          timeZone: workspace.timeZone,
          rows,
          expected,
          activeMembers,
          now: new Date().toISOString(),
        })}
      />
    </div>
  );
}
