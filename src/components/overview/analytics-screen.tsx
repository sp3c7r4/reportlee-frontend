"use client";

import { useShell } from "@/components/dashboard/shell-context";
import { cn } from "@/lib/utils";
import {
  outcomesByPeriod,
  outcomesBySpace,
  submissionsByPeriod,
} from "@/lib/overview";
import { OutcomesChart, SubmissionsChart } from "./charts";
import { FiguresSkeleton } from "./figures-skeleton";
import { useReportFigures, WINDOW } from "./use-figures";

const SCOPE = {
  admin: "Every Space in the Workspace, period by period.",
  head: "Your Space, period by period.",
  staff: "Your own reports, period by period.",
} as const;

/** Analytics for every role, scoped by the server: the Workspace, a Space, or one person. */
export function AnalyticsScreen() {
  const { membership } = useShell();
  const { period, rows, message, retry } = useReportFigures();

  if (period === null || rows === null) {
    return <FiguresSkeleton message={message} onRetry={retry} />;
  }

  const role = membership.role;
  return (
    <div className="flex min-h-[calc(100dvh-4.25rem)] flex-col pt-3 pr-3 pb-3 pl-1.5">
      <section
        aria-label="Analytics"
        className="flex flex-1 flex-col rounded-3xl bg-white p-8 text-ink dark:bg-[#212226]"
      >
        <h1 className="font-bold text-[28px] leading-[1.1] tracking-[-0.02em]">
          Analytics
        </h1>
        <p className="mt-2 text-[14px] text-ink/60">
          {SCOPE[role]}
          {rows.length >= WINDOW
            ? ` Charts use the latest ${WINDOW} reports.`
            : ""}
        </p>
        <div className="mt-6 grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
          <Card>
            <SubmissionsChart bare data={submissionsByPeriod(rows)} />
          </Card>
          <Card>
            <OutcomesChart
              bare
              data={outcomesByPeriod(rows)}
              title="Outcomes by period"
            />
          </Card>
          {role === "admin" ? (
            <Card className="lg:col-span-2">
              <OutcomesChart
                bare
                data={outcomesBySpace(
                  rows.filter((row) => row.periodId === period.id),
                )}
                title={`Outcomes by Space, ${period.label}`}
              />
            </Card>
          ) : null}
        </div>
      </section>
    </div>
  );
}

/* @info - The same fill the Dashboard's cards use, so the two pages read as one family. */
function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[340px] min-w-0 flex-col overflow-hidden rounded-2xl [&>*]:min-h-0 [&>*]:flex-1 bg-[#f6f7f9] dark:bg-[#2a2b30]",
        className,
      )}
    >
      {children}
    </div>
  );
}
