"use client";

import {
  Alert02Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Delete02Icon,
  File01Icon,
  FileEditIcon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TopBarAction, useShell } from "@/components/dashboard/shell-context";
import { PanelEmpty } from "@/components/data/panel";
import { ReviewBadge, SubmissionBadge } from "@/components/data/status-badge";
import { SpacePanel } from "@/components/people/space-screen";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  type Comment,
  periodLabel,
  type Report,
  SAMPLE_NOW,
} from "@/data/reports";
import { recordAudit } from "@/lib/audit";
import { commentsApi } from "@/lib/comments";
import { htmlToLines, photoNotes } from "@/lib/report-draft";
import {
  actorLabel,
  lastDecision,
  latestReason,
  lockAt,
  primaryAction,
  timeLeft,
  timelineFor,
  visibleReports,
} from "@/lib/report-view";
import {
  clearEditCopy,
  hideReport,
  putHandoff,
  reportsApi,
} from "@/lib/reports";
import { cn } from "@/lib/utils";
import { ReportDiscussion } from "./report-discussion";
import { ReportTimeline } from "./report-timeline";

/* @info - Reading a Report writes nothing, reviewers included: seen belongs to review.
   Edit and Delete here mirror the server's rules; they are not the rules. */

const MINUTE = 60 * 1000;

const FILTER_LABEL = {
  all: "All",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
} as const;

/**
 * @info - The report row carries a period id, not its label. The open period's label is used when
 * the ids match, and the id itself otherwise: a past period's name needs `periodLabel` on the
 * report DTO, which is a backend addition and not this change.
 */
function labelOf(periodId: string, periodName: string | null): string {
  return periodName ?? periodLabel(periodId);
}

function formatWhen(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(iso));
}

export function ReportView({ reportId }: { reportId: string }) {
  const { membership, workspace } = useShell();
  const router = useRouter();

  const [report, setReport] = useState<Report | null>(null);
  const [state, setState] = useState<
    "loading" | "ready" | "missing" | "failed"
  >("loading");
  const [failure, setFailure] = useState<string | null>(null);
  const [periodName, setPeriodName] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  /* @info - The link is signed for five minutes, so it is fetched on click and never kept. */
  const download = async (key: string) => {
    const result = await reportsApi.attachmentUrl(reportId, key);
    if (result.ok) window.open(result.data.url, "_blank", "noopener");
    else setNotice(result.message);
  };
  const [names, setNames] = useState<Record<string, string>>({});

  /* @info - The thread is the server's. It is read after the Report, and a failure to read it
     leaves the Report on screen with an empty thread rather than hiding the Report. */
  useEffect(() => {
    let alive = true;
    void commentsApi.list(reportId).then((result) => {
      if (!alive || !result.ok) return;
      setComments(result.data.comments);
      setNames(result.data.names);
    });
    return () => {
      alive = false;
    };
  }, [reportId]);

  const postComment = useCallback(
    async (body: string): Promise<string | null> => {
      const result = await commentsApi.post(reportId, body);
      if (!result.ok) return result.message;
      setComments((current) => [...current, result.data.comment]);
      setNames((current) => ({
        ...current,
        [result.data.comment.authorMembershipId]: result.data.name,
      }));
      return null;
    },
    [reportId],
  );

  /**
   * One Report from the API. A 404 is "missing"; any other failure is "failed" with the call's
   * words, because a network blink must not tell someone their Report was deleted.
   */
  const load = useCallback(async () => {
    setState("loading");
    setFailure(null);
    const result = await reportsApi.one(reportId);
    if (result.ok) {
      setReport(result.data);
      setState("ready");
      return;
    }
    if (/not found|no report|belongs to/i.test(result.message)) {
      setState("missing");
      return;
    }
    setFailure(result.message);
    setState("failed");
  }, [reportId]);

  /* @info - The label lives on the period, which the report row does not carry yet. */
  useEffect(() => {
    void (async () => {
      const open = await reportsApi.currentPeriod(workspace.id);
      if (open.ok) setPeriodName(open.data.label);
    })();
  }, [workspace.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const viewer = useMemo(
    () => ({
      membershipId: membership.id,
      role: membership.role,
      space: membership.space,
    }),
    [membership.id, membership.role, membership.space],
  );

  const action = useMemo(
    () =>
      report
        ? primaryAction(report, viewer, SAMPLE_NOW, {
            workspaceReadOnly: workspace.readOnly,
          })
        : null,
    [report, viewer, workspace.readOnly],
  );

  const startEdit = useCallback(() => {
    if (!report) return;
    putHandoff(window.localStorage, membership.id, report.id);
    router.push("/dashboard/reports/new");
  }, [membership.id, report, router]);

  const remove = useCallback(() => {
    if (!report) return;
    recordAudit(window.localStorage, membership.id, {
      at: SAMPLE_NOW,
      actorMembershipId: membership.id,
      action: "report.deleted",
      target: report.id,
      summary: `Deleted ${labelOf(report.periodId, periodName)}`,
    });
    hideReport(window.localStorage, membership.id, report.id);
    clearEditCopy(window.localStorage, membership.id, report.id);
    router.push("/dashboard/reports");
  }, [membership.id, report, router, periodName]);

  if (state === "loading") {
    return (
      <Shell>
        <div className="h-6 w-48 animate-pulse rounded bg-surface-muted" />
        <div className="mt-4 h-40 animate-pulse rounded-2xl bg-surface-muted" />
      </Shell>
    );
  }

  if (state === "failed") {
    return (
      <Shell>
        <h1 className="font-bold text-[22px] text-ink tracking-[-0.02em]">
          This Report did not load
        </h1>
        <p
          role="alert"
          className="mt-2 max-w-[60ch] text-[14px] text-ink/60 leading-[1.6]"
        >
          {failure}
        </p>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => void load()} className="min-h-11 rounded-xl">
            Try again
          </Button>
          <Link
            href="/dashboard/reports"
            className="inline-flex min-h-11 items-center rounded-xl border border-hairline px-3 text-[13px] text-ink"
          >
            My reports
          </Link>
        </div>
      </Shell>
    );
  }

  if (state !== "ready" || !report) {
    return (
      <Shell>
        <h1 className="font-bold text-[22px] text-ink tracking-[-0.02em]">
          That Report could not be found
        </h1>
        <p className="mt-2 max-w-[60ch] text-[14px] text-ink/60 leading-[1.6]">
          It may have been deleted, or it belongs to somebody else.
        </p>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => void load()} className="min-h-11 rounded-xl">
            Try again
          </Button>
          <Link
            href="/dashboard/reports"
            className="inline-flex min-h-11 items-center rounded-xl border border-hairline px-3 text-[13px] text-ink"
          >
            My reports
          </Link>
        </div>
      </Shell>
    );
  }

  const isAuthor = report.authorMembershipId === membership.id;
  const canDelete =
    isAuthor &&
    report.firstSeenAt === null &&
    report.revisions.length === 0 &&
    !workspace.readOnly;
  const reason = latestReason(report);
  const decision = lastDecision(report);
  const lock = lockAt(report);
  const left = timeLeft(SAMPLE_NOW, lock);
  const events = timelineFor(report, viewer);

  return (
    <Shell>
      {action?.kind === "edit" || action?.kind === "resubmit" ? (
        <TopBarAction>
          <Button
            onClick={startEdit}
            className="hidden h-[34px] rounded-[10px] bg-[#111114] px-3.5 text-[13px] text-white hover:bg-black md:inline-flex dark:bg-white dark:text-[#111114] dark:hover:bg-[#f1f2f5]"
          >
            {action.label}
          </Button>
        </TopBarAction>
      ) : null}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
        <div className="min-w-0">
          <header>
            <p className="font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
              {isAuthor ? "Your report" : "Report"}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
                {labelOf(report.periodId, periodName)}
              </h1>
              <div className="flex flex-wrap gap-1.5">
                <SubmissionBadge status={report.submissionStatus} />
                <ReviewBadge status={report.reviewStatus} />
              </div>
            </div>
            <p className="mt-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
              Submitted {formatWhen(report.submittedAt, workspace.timeZone)} (
              {workspace.timeZone})
            </p>
          </header>

          {reason ? (
            <div
              className={cn(
                "mt-5 flex items-start gap-3 rounded-2xl p-4",
                decision?.kind === "reopened"
                  ? "bg-[#fdf1d8] dark:bg-[#3d3220]"
                  : "bg-[#fde8e8] dark:bg-[#3d2224]",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl text-white",
                  decision?.kind === "reopened"
                    ? "bg-[#e08a00]"
                    : "bg-[#d42a2f]",
                )}
              >
                <HugeiconsIcon
                  icon={
                    decision?.kind === "reopened" ? RefreshIcon : Cancel01Icon
                  }
                  strokeWidth={2.2}
                  className="size-5"
                />
              </span>
              <div className="min-w-0">
                <p className="text-[14px]">
                  {decision?.kind === "reopened"
                    ? "Reopened for changes"
                    : "Changes requested"}
                </p>
                <p className="mt-1 text-[14px] leading-[1.6] opacity-80">
                  {reason}
                </p>
                {decision ? (
                  <p className="mt-1.5 font-light text-[12.5px] opacity-70">
                    {formatWhen(decision.at, workspace.timeZone)} ·{" "}
                    {actorLabel(decision, membership.id)}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {action?.kind === "none" && action.reason ? (
            <p className="mt-3 text-[13px] opacity-70">{action.reason}</p>
          ) : null}

          {notice ? (
            <p className="mt-3 rounded-xl bg-[#f6f7f9] px-3 py-2 text-[12.5px] dark:bg-[#2a2b30]">
              {notice}
            </p>
          ) : null}

          <div className="mt-6 flex flex-col gap-4">
            {(
              [
                [
                  "Accomplishments",
                  report.accomplishments,
                  "bg-[#16a34a]",
                  CheckmarkCircle02Icon,
                ],
                ["Challenges", report.challenges, "bg-[#e08a00]", Alert02Icon],
                ["Next plans", report.plans, "bg-[#5558f0]", ArrowRight01Icon],
              ] as const
            ).map(([title, html, tone, icon]) => {
              const text = htmlToLines(html);
              return (
                <section
                  key={title}
                  className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]"
                >
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-xl text-white",
                        tone,
                      )}
                    >
                      <HugeiconsIcon icon={icon} className="size-5" />
                    </span>
                    <h2 className="text-[17px]">{title}</h2>
                  </div>
                  <p
                    className={cn(
                      "mt-3 whitespace-pre-line text-[15px] leading-[1.7] [overflow-wrap:anywhere]",
                      text ? "" : "font-light opacity-50",
                    )}
                  >
                    {text || "Not provided."}
                  </p>
                </section>
              );
            })}

            {report.tasks && report.tasks.length > 0 ? (
              <section className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]">
                <h2 className="text-[17px]">Tasks</h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {report.tasks.map((task) => (
                    <li
                      key={task.id}
                      className="rounded-xl bg-white px-4 py-3 text-[14px] dark:bg-[#212226]"
                    >
                      <span className="[overflow-wrap:anywhere]">
                        {task.title}
                      </span>
                      <span className="mt-0.5 block font-light text-[12.5px] opacity-60">
                        {task.status === "todo"
                          ? "To do"
                          : task.status === "doing"
                            ? "Doing"
                            : "Done"}
                        {" · Due "}
                        {task.dueAt}
                        {" · Assigned by "}
                        {task.assignedByName}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {report.kpis.length > 0 ? (
              <section className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]">
                <h2 className="text-[17px]">KPIs</h2>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {report.kpis.map((kpi) => (
                    <div
                      key={kpi.name}
                      className="rounded-xl bg-white px-4 py-3.5 dark:bg-[#212226]"
                    >
                      <dt className="font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
                        {kpi.name}
                      </dt>
                      <dd className="m-0 mt-1.5 text-[24px] leading-none tracking-[-0.02em] tabular-nums">
                        {kpi.value === null ? (
                          <span className="font-light text-[13px] opacity-50">
                            Not provided
                          </span>
                        ) : (
                          <>
                            {kpi.value}
                            <span className="ml-1 font-light text-[13px] opacity-60">
                              {kpi.unit}
                            </span>
                          </>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {report.attachments.length > 0 ? (
              <section className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]">
                <h2 className="text-[17px]">Attachments</h2>
                <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
                  {report.attachments.map((file) => (
                    <li
                      key={file.name}
                      className="flex items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 dark:bg-[#212226]"
                    >
                      <HugeiconsIcon
                        icon={File01Icon}
                        className="size-4 shrink-0 opacity-60"
                      />
                      <span className="min-w-0 truncate text-[14px]">
                        {file.kind === "video" ? "Video: " : ""}
                        {file.name}
                        {photoNotes(file.meta, workspace.timeZone).map((n) => (
                          <span
                            key={n}
                            className="block text-[12px] opacity-70"
                          >
                            {n}
                          </span>
                        ))}
                      </span>
                      {file.key ? (
                        <button
                          type="button"
                          onClick={() => void download(file.key as string)}
                          className="ml-auto shrink-0 text-[12px] underline"
                        >
                          Download
                        </button>
                      ) : (
                        <span className="ml-auto shrink-0 font-light text-[12px] opacity-60">
                          No file stored
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <ReportDiscussion
              report={{ ...report, comments }}
              viewer={{
                membershipId: membership.id,
                role: membership.role,
                space: membership.space,
              }}
              readOnly={workspace.readOnly}
              names={names}
              onPost={postComment}
            />
          </div>
        </div>

        <aside className="mt-6 flex flex-col gap-4 lg:sticky lg:top-4 lg:mt-7 lg:self-start">
          <section className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]">
            <h2 className="text-[17px]">Details</h2>
            <dl className="mt-3 flex flex-col gap-2 text-[14px]">
              {(
                [
                  [
                    "Submitted",
                    formatWhen(report.submittedAt, workspace.timeZone),
                  ],
                  [
                    "First seen",
                    report.firstSeenAt
                      ? formatWhen(report.firstSeenAt, workspace.timeZone)
                      : "Not seen yet",
                  ],
                  ...(lock
                    ? [
                        [
                          "Locks",
                          `${formatWhen(lock, workspace.timeZone)}${
                            isAuthor && left !== null && left > 0
                              ? ` (${Math.round(left / MINUTE)} min left)`
                              : ""
                          }`,
                        ],
                      ]
                    : []),
                  ["Revisions", String(report.revisions.length)],
                  ["Reviewed by", reviewerLine(membership.role, isAuthor)],
                ] as Array<[string, string]>
              ).map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl bg-white px-3.5 py-2.5 dark:bg-[#212226]"
                >
                  <dt className="font-light text-[#5b5d63] text-[12.5px] dark:text-[#a6a8ae]">
                    {label}
                  </dt>
                  <dd className="m-0 mt-0.5 tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]">
            <h2 className="text-[17px]">Timeline</h2>
            <div className="mt-4">
              <ReportTimeline
                entries={events}
                when={(iso) => formatWhen(iso, workspace.timeZone)}
              />
            </div>
          </section>

          {canDelete ? (
            <div className="flex flex-col gap-2">
              {confirmDelete ? (
                <div className="rounded-2xl bg-[#fde8e8] p-4 dark:bg-[#3d2224]">
                  <p className="text-[13.5px]">
                    Delete this Report? The period opens again and the text is
                    gone.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      onClick={remove}
                      variant="destructive"
                      className="min-h-11 gap-2 px-3.5"
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                      Delete
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-11 rounded-xl px-3"
                    >
                      Keep
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="destructive"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-11 justify-start gap-2 px-3.5 text-[13px]"
                >
                  <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                  Delete report
                </Button>
              )}
              <p className="font-light text-[12px] opacity-60">
                Deleting hides it on this device. The server owns the real
                delete.
              </p>
            </div>
          ) : null}
        </aside>
      </div>

      {/* The phone's copy of the action, at the end of the report. */}
      {action?.kind === "edit" || action?.kind === "resubmit" ? (
        <Button
          onClick={startEdit}
          className="mt-6 h-12 w-full rounded-2xl bg-ink text-[15px] text-surface md:hidden"
        >
          {action.label}
        </Button>
      ) : null}
    </Shell>
  );
}

/** @info - Who reviews this report, said from the viewer's seat: a Head is never told their own role is their reviewer. */
function reviewerLine(role: string, isAuthor: boolean): string {
  if (isAuthor)
    return role === "head" ? "Workspace Admins" : "Your Head of Space";
  if (role === "head") return "You";
  return role === "admin" ? "Workspace Admins" : "Head of Space";
}

export function ReportList() {
  const { membership, workspace } = useShell();
  const router = useRouter();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [draftPeriod, setDraftPeriod] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void retry;
    const run = async () => {
      setFailure(null);
      setReports(null);
      const [list, open] = await Promise.all([
        reportsApi.myReports(workspace.id),
        reportsApi.currentPeriod(workspace.id),
      ]);
      if (!alive) return;
      if (!list.ok) {
        setFailure(list.message);
        setReports([]);
        return;
      }
      setReports(
        list.data.filter((report) => report.submissionStatus !== "draft"),
      );
      if (open.ok) {
        setLabels({ [open.data.id]: open.data.label });
        const draft = await reportsApi.draft(open.data.id);
        if (alive)
          setDraftPeriod(draft.ok && draft.data ? open.data.label : null);
      }
    };
    void run();
    return () => {
      alive = false;
    };
  }, [workspace.id, retry]);

  const own = useMemo(
    () =>
      reports
        ? visibleReports(
            reports.filter(
              (report) => report.authorMembershipId === membership.id,
            ),
            workspace.plan,
            new Date().toISOString(),
          )
        : null,
    [membership.id, reports, workspace.plan],
  );

  const rows = useMemo(() => {
    if (!own) return null;
    const filtered =
      filter === "all" ? own : own.filter((r) => r.reviewStatus === filter);
    return [...filtered].sort(
      (a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt),
    );
  }, [filter, own]);

  const counts = useMemo(() => {
    const list = own ?? [];
    return {
      all: list.length,
      pending: list.filter((r) => r.reviewStatus === "pending").length,
      approved: list.filter((r) => r.reviewStatus === "approved").length,
      rejected: list.filter((r) => r.reviewStatus === "rejected").length,
    };
  }, [own]);

  const nameOf = (report: Report) =>
    report.periodLabel ?? labels[report.periodId] ?? "Earlier period";
  const open = (id: string) => router.push(`/dashboard/reports/${id}`);
  const canAuthor = membership.role !== "admin";

  return (
    <SpacePanel fit>
      <TopBarAction>
        <Link
          href="/dashboard/reports/new"
          className="hidden h-[34px] items-center rounded-[10px] bg-[#111114] px-3.5 text-[13px] text-white hover:bg-black md:inline-flex dark:bg-white dark:text-[#111114] dark:hover:bg-[#f1f2f5]"
        >
          Submit report
        </Link>
      </TopBarAction>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
            My reports
          </h1>
          <p className="mt-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
            Every report you have submitted. Times shown in {workspace.timeZone}
            .{workspace.plan === "starter" ? " Starter keeps 30 days." : ""}
          </p>
        </div>
        {canAuthor && !draftPeriod ? (
          <Link
            href="/dashboard/reports/new"
            className="inline-flex h-10 items-center rounded-xl bg-[#111114] px-4 text-[13.5px] text-white md:hidden dark:bg-white dark:text-[#111114]"
          >
            Submit report
          </Link>
        ) : null}
        {draftPeriod && canAuthor ? (
          <Link
            href="/dashboard/reports/new"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#f6f7f9] px-3.5 text-[13px] hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:hover:bg-[#303137]"
          >
            <HugeiconsIcon
              icon={FileEditIcon}
              strokeWidth={1.8}
              className="size-4 text-ink/60"
            />
            Continue draft
            <span className="text-ink/50">{draftPeriod}</span>
          </Link>
        ) : null}
      </header>

      <div className="min-h-0 flex-1 lg:overflow-y-auto">
        {membership.role === "admin" ? (
          <div className="mt-5 rounded-2xl bg-[#f6f7f9] p-[18px] dark:bg-[#2a2b30]">
            <p className="text-[13.5px] text-ink">Admins monitor Reports</p>
            <p className="mt-1 max-w-[56ch] text-[12.5px] text-ink/60 leading-[1.6]">
              Workspace Admins review Reports and do not submit them. Switch to
              a Staff or Head of Space Membership to see authored Reports here.
            </p>
          </div>
        ) : null}

        <dl className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(["all", "pending", "approved", "rejected"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={cn(
                "rounded-2xl px-[18px] py-4 text-left transition-colors",
                filter === key
                  ? "bg-[#111114] text-white dark:bg-white dark:text-[#111114]"
                  : "bg-[#f6f7f9] hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:hover:bg-[#303137]",
              )}
            >
              <dd className="text-[28px] leading-none tabular-nums">
                {counts[key]}
              </dd>
              <dt className="mt-2 font-light text-[13px] opacity-65">
                {key === "rejected" ? "Changes requested" : FILTER_LABEL[key]}
              </dt>
            </button>
          ))}
        </dl>

        <div className="mt-4 overflow-hidden rounded-2xl bg-[#f6f7f9] dark:bg-[#2a2b30]">
          {failure ? (
            <div role="alert" className="px-4 py-10 text-center">
              <p className="text-[13.5px] text-ink">{failure}</p>
              <button
                type="button"
                onClick={() => setRetry((n) => n + 1)}
                className="mt-2 min-h-11 text-[12.5px] text-ink/60 underline"
              >
                Try again
              </button>
            </div>
          ) : rows === null ? (
            <div aria-busy="true" className="divide-y divide-ink/[0.06]">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="h-[52px] animate-pulse bg-ink/[0.03]" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <PanelEmpty
              title={
                filter === "all"
                  ? "No reports yet"
                  : `Nothing is ${filter === "rejected" ? "marked changes requested" : filter} right now`
              }
              body={
                filter === "all"
                  ? canAuthor
                    ? "Submit your first report and it will appear here with its review status."
                    : undefined
                  : "Try another filter to see the rest."
              }
              action={
                filter === "all" ? (
                  canAuthor ? (
                    <Link
                      href="/dashboard/reports/new"
                      className="inline-flex h-10 items-center rounded-xl bg-[#111114] px-4 text-[13px] text-white dark:bg-white dark:text-[#111114]"
                    >
                      Submit report
                    </Link>
                  ) : undefined
                ) : (
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className="min-h-9 text-[12.5px] text-ink/70 underline"
                  >
                    Show all
                  </button>
                )
              }
            />
          ) : (
            <>
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-11 pl-[18px] font-normal text-[12.5px] text-ink/55">
                      Period
                    </TableHead>
                    <TableHead className="h-11 font-normal text-[12.5px] text-ink/55">
                      Submission
                    </TableHead>
                    <TableHead className="h-11 font-normal text-[12.5px] text-ink/55">
                      Review
                    </TableHead>
                    <TableHead className="h-11 font-normal text-[12.5px] text-ink/55">
                      Submitted
                    </TableHead>
                    <TableHead className="h-10 w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((report) => (
                    <TableRow
                      key={report.id}
                      onClick={() => open(report.id)}
                      className="h-[56px] cursor-pointer border-ink/[0.06] hover:bg-[#eef0f3] dark:hover:bg-[#303137]"
                    >
                      <TableCell className="pl-[18px]">
                        <Link
                          href={`/dashboard/reports/${report.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[14px] text-ink hover:underline"
                        >
                          {nameOf(report)}
                        </Link>
                        {report.revisions.length > 0 ? (
                          <span className="ml-2 inline-flex h-7 items-center rounded-lg bg-[#6b6f78] px-3 text-[13px] text-white leading-none dark:bg-[#4a4c53]">
                            Edited
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <SubmissionBadge status={report.submissionStatus} />
                      </TableCell>
                      <TableCell>
                        <ReviewBadge status={report.reviewStatus} />
                      </TableCell>
                      <TableCell className="text-[13px] text-ink/65 tabular-nums">
                        {formatWhen(report.submittedAt, workspace.timeZone)}
                      </TableCell>
                      <TableCell>
                        <HugeiconsIcon
                          icon={ArrowRight01Icon}
                          strokeWidth={1.8}
                          className="size-4 text-ink/30"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ul className="m-0 list-none divide-y divide-ink/[0.06] p-0 md:hidden">
                {rows.map((report) => (
                  <li key={report.id}>
                    <Link
                      href={`/dashboard/reports/${report.id}`}
                      className="block px-[18px] py-3.5 active:bg-[#eef0f3] dark:active:bg-[#303137]"
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span className="font-medium text-[14px] text-ink">
                          {nameOf(report)}
                        </span>
                        <ReviewBadge status={report.reviewStatus} />
                      </span>
                      <span className="mt-1.5 flex items-center justify-between gap-3 text-[12.5px] text-ink/55">
                        <SubmissionBadge status={report.submissionStatus} />
                        <span className="tabular-nums">
                          {formatWhen(report.submittedAt, workspace.timeZone)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </SpacePanel>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <SpacePanel>{children}</SpacePanel>;
}
