"use client";

import {
  ArrowRight01Icon,
  Clock01Icon,
  Comment01Icon,
  FileEditIcon,
  RefreshIcon,
  SentIcon,
  Task01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminOverview } from "@/components/dashboard/overview/admin-overview";
import { useShell } from "@/components/dashboard/shell-context";
import { Panel, PanelEmpty } from "@/components/data/panel";
import { ReviewBadge, StatusBadge } from "@/components/data/status-badge";
import type { RosterMember } from "@/data/members";
import type { Report, ReportingPeriod } from "@/data/reports";
import { SAMPLE_TASKS, type Task } from "@/data/tasks";
import { adminOverviewFrom } from "@/lib/admin-overview";
import { type HomeReport, type HomeViewer, homeFor } from "@/lib/home";
import { members } from "@/lib/members";
import {
  coverage,
  dueIn,
  type FigureViewer,
  type LedgerRow,
  ledger,
  outcomesByPeriod,
  rowsFromReports,
  rowsFromReview,
  submissionsByPeriod,
} from "@/lib/overview";
import { type ReviewReportDto, reportsApi } from "@/lib/reports";
import { SUBMISSION_STATUS } from "@/lib/status";
import { cn } from "@/lib/utils";
import { OutcomesChart, SubmissionsChart } from "./charts";

/**
 * The Overview is the one place that answers both "what needs me" and "how is reporting going".
 * What needs the viewer comes first and is decided in `homeFor`. The figures come second and are
 * counted from what the server returned for this viewer: a person's own reports, or the review
 * list the server scopes by role. Nothing on this screen is estimated.
 */

const KIND_ICON = {
  submit: SentIcon,
  draft: FileEditIcon,
  review: Clock01Icon,
  missing: Comment01Icon,
  tasks: Task01Icon,
  changes: RefreshIcon,
} as const;

/** The most reports one page of figures is built from; said out loud when it is reached. */
const WINDOW = 100;

export function OverviewScreen() {
  const { membership, workspace, user } = useShell();
  const role = membership.role;

  const viewer: HomeViewer = useMemo(
    () => ({ membershipId: membership.id, role, space: membership.space }),
    [membership.id, role, membership.space],
  );

  const [period, setPeriod] = useState<ReportingPeriod | null>(null);
  const [own, setOwn] = useState<Report[] | null>(null);
  const [review, setReview] = useState<ReviewReportDto[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [tasks, setTasks] = useState<Task[]>(SAMPLE_TASKS);
  const [hasDraft, setHasDraft] = useState(false);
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
      const [mine, queue, people, draft] = await Promise.all([
        reportsApi.myReports(workspace.id, { limit: WINDOW }),
        reviewer
          ? reportsApi.reviewList(workspace.id, { limit: WINDOW })
          : Promise.resolve(null),
        reviewer ? members.listMembers(workspace.id) : Promise.resolve(null),
        role === "admin"
          ? Promise.resolve(null)
          : reportsApi.draft(open.data.id),
      ]);
      if (!live) return;
      if (!mine.ok && !(queue?.ok ?? false)) {
        setMessage(mine.ok ? "Reports could not be loaded." : mine.message);
        return;
      }
      setPeriod(open.data);
      if (people?.ok) setRoster(people.data);
      if (queue?.ok) setReview(queue.data);
      setHasDraft(Boolean(draft?.ok && draft.data));
      /* @info - Last, because the screen draws only once the reports are here. */
      setOwn(mine.ok ? mine.data : []);
    })();
    return () => {
      live = false;
    };
  }, [role, tick, workspace.id]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("reportlee.tasks");
      setTasks(raw ? (JSON.parse(raw) as Task[]) : SAMPLE_TASKS);
    } catch {
      setTasks(SAMPLE_TASKS);
    }
  }, []);

  const now = useMemo(() => new Date().toISOString(), []);

  const model = useMemo(() => {
    if (period === null || own === null) return null;
    const seen = new Set(own.map((report) => report.id));
    const forHome: HomeReport[] = [
      ...own,
      ...review.filter((row) => !seen.has(row.id)),
    ];
    const home = homeFor({
      viewer,
      reports: forHome,
      roster,
      tasks,
      period,
      now,
      hasDraft,
      readOnly: workspace.readOnly,
    });
    const rows =
      role === "staff"
        ? rowsFromReports(own, membership.space)
        : rowsFromReview(review);
    const figureViewer: FigureViewer = {
      role,
      space: membership.space,
      membershipId: membership.id,
    };
    return {
      home,
      rows,
      led: ledger({
        rows,
        roster:
          role === "staff"
            ? [
                {
                  membershipId: membership.id,
                  name: user.name,
                  role: "staff",
                  space: membership.space,
                  active: true,
                },
              ]
            : roster,
        viewer: figureViewer,
        periodId: period.id,
      }),
      cov: coverage({
        rows,
        roster,
        viewer: figureViewer,
        periodId: period.id,
      }),
      series: submissionsByPeriod(rows),
      byPeriod: outcomesByPeriod(rows),
    };
  }, [
    period,
    own,
    review,
    roster,
    tasks,
    now,
    hasDraft,
    viewer,
    role,
    membership.id,
    membership.space,
    user.name,
    workspace.readOnly,
  ]);

  if (model === null) {
    return (
      <OverviewSkeleton
        message={message}
        onRetry={() => setTick((n) => n + 1)}
      />
    );
  }

  /* @info - Workspace Admins get the floating overview, built only from what this screen loaded.
   * Export and New task are not passed: the app has neither flow yet, so their buttons stay hidden. */
  if (role === "admin") {
    /* @info - The sidebar's 12px padding plus 6px here is the gap to the panel (half of the old 36px), and the
     * min height ends the panel level with the sidebar's bottom edge (header 3.5rem + 0.75rem above it). */
    return (
      <div className="flex min-h-[calc(100dvh-4.25rem)] flex-col pt-3 pr-3 pb-3 pl-1.5">
        <AdminOverview
          className="flex-1"
          data={adminOverviewFrom({
            firstName: user.name.split(" ")[0] ?? user.name,
            period: {
              id: period?.id ?? "",
              dueAt: model.home.period.dueAt,
            },
            timeZone: workspace.timeZone,
            rows: model.rows,
            expected: roster.filter((p) => p.active && p.role !== "admin")
              .length,
            activeMembers: roster.filter((p) => p.active).length,
            now,
          })}
        />
      </div>
    );
  }

  const { home, cov, series } = model;
  const truncated = model.rows.length >= WINDOW;
  const open = home.period.isOpen;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col px-4 py-5 sm:px-6 lg:h-[calc(100dvh-57px)] lg:overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h1 className="font-bold text-[24px] text-ink leading-[1.15] tracking-[-0.03em]">
            Overview
          </h1>
          <p className="mt-1 text-[13px] text-ink/60">
            <span className="font-medium text-ink/80">{home.period.label}</span>
            {" · "}due {formatDeadline(home.period.dueAt, workspace.timeZone)} (
            {workspace.timeZone})
            {truncated ? ` · charts use the latest ${WINDOW} reports` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {open ? (
            <span className="font-medium text-[13px] text-ink tabular-nums">
              {dueIn(home.period.dueAt, now)}
            </span>
          ) : null}
          <StatusBadge
            entry={
              open
                ? { label: "Open", tone: "success", icon: "clock" }
                : { label: "Closed", tone: "neutral", icon: "minus" }
            }
          />
        </div>
      </header>

      {workspace.readOnly ? (
        <p className="mt-3 rounded-lg border border-hairline bg-surface-muted px-3 py-2 text-[12.5px] text-ink">
          This Workspace is read-only. You can read everything and change
          nothing.
        </p>
      ) : null}

      <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-hairline bg-surface-alt">
        <Pulse role={role} cov={cov} />

        <div className="grid min-h-0 flex-1 divide-y divide-hairline border-hairline border-t lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          <Panel
            bare
            title="Needs attention"
            className="lg:col-span-4"
            bodyClassName="p-0 lg:overflow-y-auto"
          >
            {home.attention.length === 0 ? (
              <PanelEmpty
                title="Nothing needs you right now"
                body={`${home.period.label} is in progress. New reports appear here as they arrive.`}
              />
            ) : (
              <ul className="m-0 list-none divide-y divide-hairline p-0">
                {home.attention.map((item) => (
                  <li key={item.kind}>
                    <Link
                      href={item.href}
                      className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-muted"
                    >
                      <span
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-lg",
                          item.kind === "review" ||
                            item.kind === "missing" ||
                            item.kind === "changes"
                            ? "bg-warning/10 text-warning"
                            : "bg-ink/[0.06] text-ink/70",
                        )}
                      >
                        <HugeiconsIcon
                          icon={KIND_ICON[item.kind]}
                          strokeWidth={1.8}
                          className="size-4"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-[13.5px] text-ink">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-ink/55">
                          {item.detail}
                        </span>
                      </span>
                      {item.count !== null ? (
                        <span className="rounded-md bg-ink/[0.06] px-2 py-0.5 font-medium text-[12px] text-ink/70 tabular-nums">
                          {item.count}
                        </span>
                      ) : null}
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        strokeWidth={1.8}
                        className="size-4 shrink-0 text-ink/30 transition-transform group-hover:translate-x-0.5 group-hover:text-ink/60"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {home.decisions.length > 0 ? (
              <div className="border-hairline border-t">
                <p className="px-5 pt-3 pb-1 font-bold text-[12.5px] text-ink/55">
                  Recent decisions
                </p>
                <ul className="m-0 list-none divide-y divide-hairline p-0">
                  {home.decisions.map((row) => (
                    <li key={row.id}>
                      <Link
                        href={row.href}
                        className="group flex items-center justify-between gap-3 px-5 py-2.5 text-[13.5px] text-ink transition-colors hover:bg-surface-muted"
                      >
                        <span className="min-w-0 truncate">
                          {row.label}
                          <span className="ml-2 text-[12.5px] text-ink/50">
                            {row.detail}
                          </span>
                        </span>
                        <HugeiconsIcon
                          icon={ArrowRight01Icon}
                          strokeWidth={1.8}
                          className="size-4 shrink-0 text-ink/30 group-hover:text-ink/60"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Panel>

          <div className="flex min-h-0 flex-col divide-y divide-hairline lg:col-span-8">
            <Panel
              bare
              title={role === "staff" ? "Your report" : "Who has reported"}
              className="min-h-0 lg:flex-[5]"
              bodyClassName="p-0 lg:overflow-y-auto"
              actions={
                role === "staff" ? undefined : (
                  <Link
                    href="/dashboard/review"
                    className="inline-flex min-h-8 items-center gap-1 text-[12.5px] text-ink/65 hover:text-ink"
                  >
                    Open Review
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      strokeWidth={1.8}
                      className="size-3.5"
                    />
                  </Link>
                )
              }
            >
              <Ledger rows={model.led} />
            </Panel>
            <div className="grid min-h-0 divide-y divide-hairline lg:flex-[6] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              <SubmissionsChart bare data={series} />
              <OutcomesChart
                bare
                data={model.byPeriod}
                title="Outcomes by period"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The one line that answers "how is this period going": a sentence, a segmented bar, and the
 * counts it is made of. It replaces a tile of big numbers; the bar and the legend carry the
 * same facts in a third of the height.
 */
function Pulse({
  role,
  cov,
}: {
  role: "staff" | "head" | "admin";
  cov: ReturnType<typeof coverage>;
}) {
  const staff = role === "staff";
  const submitted = cov.onTime + cov.late;
  const pct = (n: number) =>
    cov.expected === 0 ? 0 : (n / cov.expected) * 100;
  const legend: [string, number, string][] = staff
    ? []
    : [
        ["On time", cov.onTime, "bg-success"],
        ["Late", cov.late, "bg-warning"],
        ["Missing", cov.missing, "bg-ink/20"],
        [
          "Awaiting review",
          cov.awaiting,
          "bg-transparent border border-ink/30",
        ],
        ["Decided", cov.decided, "bg-ink/70"],
      ];
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4">
      <p className="text-[15px] text-ink">
        {staff ? (
          submitted > 0 ? (
            "You have reported for this period"
          ) : (
            "You have not reported yet"
          )
        ) : (
          <>
            <span className="font-bold tabular-nums">{submitted}</span> of{" "}
            {cov.expected} {cov.expected === 1 ? "person has" : "people have"}{" "}
            reported
          </>
        )}
      </p>
      <div
        role="img"
        aria-label={`${cov.onTime} on time, ${cov.late} late, ${cov.missing} missing, of ${cov.expected} expected`}
        className="flex h-2 min-w-40 flex-1 overflow-hidden rounded-full bg-ink/[0.08]"
      >
        <span className="bg-success" style={{ width: `${pct(cov.onTime)}%` }} />
        <span className="bg-warning" style={{ width: `${pct(cov.late)}%` }} />
      </div>
      {legend.length > 0 ? (
        <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-[12.5px] text-ink/65">
          {legend.map(([label, value, dot]) => (
            <li key={label} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn("size-2 rounded-full", dot)}
              />
              {label}
              <span className="font-medium text-ink tabular-nums">{value}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

const STATE_ENTRY = {
  on_time: SUBMISSION_STATUS.submitted,
  late: SUBMISSION_STATUS.late,
  missing: SUBMISSION_STATUS.missing,
} as const;

function Ledger({ rows }: { rows: LedgerRow[] }) {
  if (rows.length === 0) {
    return (
      <PanelEmpty
        title="No one to track yet"
        body="People appear here once they join a Space."
      />
    );
  }
  return (
    <ul className="m-0 list-none divide-y divide-hairline p-0">
      {rows.map((row) => {
        const inner = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-[13.5px] text-ink">
                {row.name}
              </span>
              <span className="block truncate text-[12px] text-ink/50">
                {row.space ?? "No Space"}
              </span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
              <span className="sm:w-[104px]">
                <StatusBadge entry={STATE_ENTRY[row.state]} />
              </span>
              <span className="sm:w-[150px]">
                {row.review ? <ReviewBadge status={row.review} /> : null}
              </span>
            </span>
          </>
        );
        return (
          <li key={row.membershipId}>
            {row.reportId ? (
              <Link
                href={`/dashboard/reports/${row.reportId}`}
                className="flex items-center gap-3 px-5 py-2 transition-colors hover:bg-surface-muted"
              >
                {inner}
              </Link>
            ) : (
              <div className="flex items-center gap-3 px-5 py-2">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function OverviewSkeleton({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8">
      <div aria-busy="true">
        <div className="h-7 w-40 animate-pulse rounded bg-ink/10" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded bg-ink/[0.06]" />
      </div>
      {message ? (
        <p role="alert" className="mt-4 text-[13px] text-destructive">
          {message}{" "}
          <button type="button" onClick={onRetry} className="underline">
            Try again
          </button>
        </p>
      ) : null}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-xl bg-ink/[0.05] lg:col-span-7" />
        <div className="h-64 animate-pulse rounded-xl bg-ink/[0.05] lg:col-span-5" />
        <div className="h-80 animate-pulse rounded-xl bg-ink/[0.05] lg:col-span-7" />
        <div className="h-80 animate-pulse rounded-xl bg-ink/[0.05] lg:col-span-5" />
      </div>
    </div>
  );
}

function formatDeadline(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}
