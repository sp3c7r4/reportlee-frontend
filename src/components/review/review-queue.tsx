"use client";

import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DataPage } from "@/components/dashboard/page-wrappers";
import { useShell } from "@/components/dashboard/shell-context";
import { PanelEmpty } from "@/components/data/panel";
import { ReviewBadge, SubmissionBadge } from "@/components/data/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { RosterMember } from "@/data/members";
import type { ReportingPeriod } from "@/data/reports";
import { members } from "@/lib/members";
import { type ReviewReportDto, reportsApi } from "@/lib/reports";
import {
  canDecide,
  type Decision,
  decisionBlocked,
  missingFor,
  queueFor,
  type ReviewRow,
  type ReviewViewer,
} from "@/lib/review";
import { cn } from "@/lib/utils";

/* @info - A queue row is not an open: the clocks start when the Report page is
   opened, never here. This screen only decides. */

type Tab = "pending" | "approved" | "rejected" | "missing";

const TABS: Array<[Tab, string]> = [
  ["pending", "Pending"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
  ["missing", "Not submitted"],
];

const DECISION_LABEL: Record<Decision, string> = {
  approve: "Approve",
  reject: "Request changes",
  reopen: "Reopen",
};

export function ReviewQueue() {
  const { membership, workspace } = useShell();
  /* @info - Stable, so the two useMemos below do not rebuild on every render of the shell. */
  const viewer: ReviewViewer = useMemo(
    () => ({
      membershipId: membership.id,
      role: membership.role,
      space: membership.space,
    }),
    [membership.id, membership.role, membership.space],
  );

  const [reports, setReports] = useState<ReviewReportDto[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [period, setPeriod] = useState<ReportingPeriod | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>("pending");
  const [selected, setSelected] = useState<string[]>([]);
  const [deciding, setDeciding] = useState<{
    report: ReviewRow;
    decision: Decision;
  } | null>(null);
  const [bulk, setBulk] = useState<Decision | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /* @info - Three reads: the calendar, what this caller may review, and the names. One call
     failing empties only its own list, and the screen says which one broke. */
  useEffect(() => {
    let live = true;
    setLoaded(false);
    setFailed(null);
    void (async () => {
      const openPeriod = await reportsApi.currentPeriod(workspace.id);
      if (!live) return;
      if (!openPeriod.ok) {
        setFailed(openPeriod.message);
        setLoaded(true);
        return;
      }
      setPeriod(openPeriod.data);
      const [review, people] = await Promise.all([
        reportsApi.reviewList(workspace.id, { periodId: openPeriod.data.id }),
        members.listMembers(workspace.id),
      ]);
      if (!live) return;
      if (review.ok) setReports(review.data);
      else setFailed(review.message);
      if (people.ok) setRoster(people.data);
      setLoaded(true);
    })();
    return () => {
      live = false;
    };
  }, [workspace.id]);

  const queue = useMemo(
    () =>
      queueFor({
        reports,
        roster,
        viewer,
        periodId: period?.id ?? "",
      }),
    [reports, roster, viewer, period],
  );

  const missing = useMemo(
    () =>
      missingFor({
        reports,
        roster,
        viewer,
        periodId: period?.id ?? "",
      }),
    [reports, roster, viewer, period],
  );

  const visible = queue.filter((report) => report.reviewStatus === tab);
  const counts: Record<Tab, number> = {
    pending: queue.filter((report) => report.reviewStatus === "pending").length,
    approved: queue.filter((report) => report.reviewStatus === "approved")
      .length,
    rejected: queue.filter((report) => report.reviewStatus === "rejected")
      .length,
    missing: missing.length,
  };

  const nameOf = (membershipId: string) =>
    roster.find((member) => member.membershipId === membershipId)?.name ??
    "Former member";

  /* @info - The queue rows are the trimmed shape the rules need; the Space comes from the full row. */
  const meta = useMemo(
    () => new Map(reports.map((report) => [report.id, report])),
    [reports],
  );
  const toggle = (id: string, checked: boolean) =>
    setSelected((current) =>
      checked ? current.filter((x) => x !== id) : [...current, id],
    );

  const guard = (report: ReviewRow) =>
    canDecide({
      report,
      viewer,
      readOnly: workspace.readOnly,
      now: new Date().toISOString(),
    });

  /**
   * @info - A decision is the server's to record. The row changes only after the server answered
   * 200, and a refusal is shown in the server's own words.
   */
  const decide = async (
    report: ReviewRow,
    decision: Decision,
    reason: string,
  ): Promise<string | null> => {
    if (decision === "reopen") return "Reopening is not available yet.";
    const result = await reportsApi.review(report.id, {
      decision: decision === "approve" ? "approved" : "changes_requested",
      ...(reason.trim() ? { comment: reason.trim() } : {}),
    });
    if (!result.ok) return result.message;
    setReports((current) =>
      current.map((row) =>
        row.id === report.id
          ? { ...row, reviewStatus: result.data.reviewStatus }
          : row,
      ),
    );
    return null;
  };

  const bulkRows = queue.filter(
    (report) => selected.includes(report.id) && guard(report).allowed,
  );

  return (
    <DataPage>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-bold text-[26px] text-ink leading-[1.15] tracking-[-0.03em]">
            Review
          </h1>
          <p className="mt-1.5 text-[13px] text-ink/60">
            {period?.label ?? "No open period"}. Decide on reports for your
            scope, in {workspace.timeZone}.
          </p>
        </div>
      </header>

      {workspace.readOnly ? (
        <p className="mt-4 rounded-lg border border-hairline bg-surface-muted px-3 py-2 text-[12.5px] text-ink">
          This Workspace is read-only, so no decisions can be recorded.
        </p>
      ) : null}

      <div
        role="tablist"
        aria-label="Review queue"
        className="mt-5 flex gap-1 overflow-x-auto border-hairline border-b [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setSelected([]);
            }}
            className={cn(
              "-mb-px inline-flex min-h-11 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-[13px] sm:min-h-10",
              tab === key
                ? "border-ink font-medium text-ink"
                : "border-transparent text-ink/55 hover:text-ink",
            )}
          >
            {label}
            <span className="rounded-md bg-ink/[0.06] px-1.5 py-0.5 text-[11.5px] text-ink/65 tabular-nums">
              {counts[key]}
            </span>
          </button>
        ))}
      </div>

      {notice ? (
        <output className="mt-3 block rounded-lg border border-hairline bg-surface-muted px-3 py-2 text-[12.5px] text-ink">
          {notice}
        </output>
      ) : null}

      {bulkRows.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-ink/15 bg-surface-alt px-3 py-2">
          <p className="text-[12.5px] text-ink">
            {bulkRows.length} selected. Approving notifies each author once.
          </p>
          <Button
            onClick={() => setBulk("approve")}
            className="min-h-11 rounded-md bg-ink px-3 text-[12px] text-surface sm:min-h-8"
          >
            Approve selected
          </Button>
          <Button
            variant="ghost"
            onClick={() => setSelected([])}
            className="min-h-11 rounded-md px-3 text-[12px] text-ink/70 sm:min-h-8"
          >
            Clear
          </Button>
        </div>
      ) : null}

      {failed ? (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-hairline bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive"
        >
          {failed}
        </p>
      ) : null}

      {!loaded ? (
        <div
          aria-busy="true"
          className="mt-4 divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface-alt"
        >
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="h-[52px] animate-pulse bg-ink/[0.03]" />
          ))}
        </div>
      ) : null}

      {loaded && tab !== "missing" ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-hairline bg-surface-alt">
          {visible.length === 0 ? (
            <PanelEmpty
              title={tab === "pending" ? "The queue is clear" : "Nothing here"}
              body={
                tab === "pending"
                  ? "No report is waiting for a decision."
                  : "Reports appear here once they have this decision."
              }
            />
          ) : (
            <>
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-10 w-10 pl-4" />
                    <TableHead className="h-10 text-[12px] text-ink/55">
                      Author
                    </TableHead>
                    <TableHead className="h-10 text-[12px] text-ink/55">
                      Space
                    </TableHead>
                    <TableHead className="h-10 text-[12px] text-ink/55">
                      Submission
                    </TableHead>
                    <TableHead className="h-10 text-[12px] text-ink/55">
                      Review
                    </TableHead>
                    <TableHead className="h-10 pr-4 text-right text-[12px] text-ink/55">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((report) => {
                    const allowed = guard(report);
                    const checked = selected.includes(report.id);
                    return (
                      <TableRow
                        key={report.id}
                        data-state={checked ? "selected" : undefined}
                        className="h-[56px]"
                      >
                        <TableCell className="pl-4">
                          <input
                            type="checkbox"
                            aria-label={`Select ${nameOf(report.authorMembershipId)} report`}
                            checked={checked}
                            disabled={!allowed.allowed}
                            onChange={() => toggle(report.id, checked)}
                            className="size-4 accent-ink"
                          />
                        </TableCell>
                        <TableCell>
                          <Link
                            href={`/dashboard/reports/${report.id}`}
                            className="font-medium text-[13.5px] text-ink hover:underline"
                          >
                            {nameOf(report.authorMembershipId)}
                          </Link>
                          {allowed.allowed ? null : (
                            <p className="mt-0.5 text-[11.5px] text-ink/50">
                              {allowed.reason}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-[13px] text-ink/65">
                          {meta.get(report.id)?.space ?? "No Space"}
                        </TableCell>
                        <TableCell>
                          <SubmissionBadge status={report.submissionStatus} />
                        </TableCell>
                        <TableCell>
                          <ReviewBadge status={report.reviewStatus} />
                        </TableCell>
                        <TableCell className="pr-4">
                          <div className="flex items-center justify-end gap-1">
                            {report.reviewStatus === "pending" ? (
                              <>
                                <DecisionButton
                                  allowed={allowed}
                                  tone="success"
                                  onClick={() =>
                                    setDeciding({ report, decision: "approve" })
                                  }
                                >
                                  Approve
                                </DecisionButton>
                                <DecisionButton
                                  allowed={allowed}
                                  tone="danger"
                                  onClick={() =>
                                    setDeciding({ report, decision: "reject" })
                                  }
                                >
                                  Request changes
                                </DecisionButton>
                              </>
                            ) : (
                              <span className="text-[12px] text-ink/45">
                                Decided
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <ul className="m-0 list-none divide-y divide-hairline p-0 md:hidden">
                {visible.map((report) => {
                  const allowed = guard(report);
                  const checked = selected.includes(report.id);
                  return (
                    <li key={report.id} className="px-4 py-3.5">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${nameOf(report.authorMembershipId)} report`}
                          checked={checked}
                          disabled={!allowed.allowed}
                          onChange={() => toggle(report.id, checked)}
                          className="mt-1 size-5 accent-ink"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/dashboard/reports/${report.id}`}
                            className="font-medium text-[14px] text-ink hover:underline"
                          >
                            {nameOf(report.authorMembershipId)}
                          </Link>
                          <p className="mt-0.5 text-[12.5px] text-ink/55">
                            {meta.get(report.id)?.space ?? "No Space"}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <SubmissionBadge status={report.submissionStatus} />
                            <ReviewBadge status={report.reviewStatus} />
                          </div>
                          {allowed.allowed ? null : (
                            <p className="mt-2 text-[11.5px] text-ink/50">
                              {allowed.reason}
                            </p>
                          )}
                          {report.reviewStatus === "pending" ? (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              <DecisionButton
                                allowed={allowed}
                                tone="success"
                                onClick={() =>
                                  setDeciding({ report, decision: "approve" })
                                }
                              >
                                Approve
                              </DecisionButton>
                              <DecisionButton
                                allowed={allowed}
                                tone="danger"
                                onClick={() =>
                                  setDeciding({ report, decision: "reject" })
                                }
                              >
                                Request changes
                              </DecisionButton>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      ) : null}

      {loaded && tab === "missing" ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-hairline bg-surface-alt">
          {missing.length === 0 ? (
            <PanelEmpty
              title="Everyone has submitted"
              body="Everyone expected to report this period has sent a report."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-10 pl-4 text-[12px] text-ink/55">
                    Person
                  </TableHead>
                  <TableHead className="hidden h-10 text-[12px] text-ink/55 sm:table-cell">
                    Space
                  </TableHead>
                  <TableHead className="h-10 pr-4 text-right text-[12px] text-ink/55">
                    State
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {missing.map((row) => (
                  <TableRow key={row.membershipId} className="h-[52px]">
                    <TableCell className="pl-4 font-medium text-[13.5px] text-ink">
                      {row.name}
                    </TableCell>
                    <TableCell className="hidden text-[13px] text-ink/65 sm:table-cell">
                      {row.space ?? "No Space"}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <SubmissionBadge status="missing" />
                      {row.hasDraft ? (
                        <span className="ml-2 text-[12px] text-ink/50">
                          Draft, not sent
                        </span>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      ) : null}

      <DecisionDialog
        target={deciding}
        onClose={() => setDeciding(null)}
        onConfirm={async (decision, reason) => {
          if (!deciding) return null;
          const refusal = await decide(deciding.report, decision, reason);
          if (refusal) return refusal;
          setNotice(
            decision === "approve"
              ? "Approved. The author has been told."
              : "Changes requested. The author has been told.",
          );
          setDeciding(null);
          setSelected([]);
          return null;
        }}
      />

      <Dialog
        open={bulk !== null}
        onOpenChange={(open) => !open && setBulk(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Approve {bulkRows.length} Reports</DialogTitle>
            <DialogDescription>
              Each author is notified once. Reports already decided are skipped,
              because a second decision is refused.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setBulk(null)}
              className="min-h-11 rounded-md px-3 text-[12.5px]"
            >
              Cancel
            </Button>
            <Button
              onClick={async () => {
                /* @info - One call per report, in order. A refusal for one does not stop the rest. */
                let approved = 0;
                const refused: string[] = [];
                for (const report of bulkRows) {
                  const refusal = await decide(report, "approve", "");
                  if (refusal) refused.push(refusal);
                  else approved += 1;
                }
                setNotice(
                  refused.length === 0
                    ? `Approved ${approved}. Each author has been told.`
                    : `Approved ${approved}. ${refused.length} could not be approved: ${refused[0]}`,
                );
                setBulk(null);
                setSelected([]);
              }}
              className="min-h-11 rounded-md bg-ink px-3 text-[12.5px] text-surface"
            >
              Approve {bulkRows.length}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DataPage>
  );
}

function DecisionButton({
  allowed,
  tone,
  onClick,
  children,
}: {
  allowed: { allowed: boolean; reason: string | null };
  tone: "success" | "danger" | "notice";
  onClick: () => void;
  children: React.ReactNode;
}) {
  const tones = {
    success: "bg-success/10 text-success hover:bg-success/15",
    danger: "bg-destructive/10 text-destructive hover:bg-destructive/15",
    notice: "bg-notice/10 text-notice hover:bg-notice/15",
  } as const;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!allowed.allowed}
      title={allowed.reason ?? undefined}
      className={cn(
        "min-h-11 whitespace-nowrap rounded-md px-2 text-[11.5px] font-medium disabled:opacity-40 sm:min-h-8",
        tones[tone],
      )}
    >
      {children}
    </button>
  );
}

function DecisionDialog({
  target,
  onClose,
  onConfirm,
}: {
  target: { report: ReviewRow; decision: Decision } | null;
  onClose: () => void;
  onConfirm: (decision: Decision, reason: string) => Promise<string | null>;
}) {
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void target;
    setReason("");
    setProblem(null);
  }, [target]);

  const decision = target?.decision ?? "approve";

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{DECISION_LABEL[decision]}</DialogTitle>
          <DialogDescription>
            {decision === "approve"
              ? "The author is notified. Approving needs no reason."
              : decision === "reject"
                ? "The author is told what to change and can edit their Report."
                : "The Report returns to pending and the author can edit it again."}
          </DialogDescription>
        </DialogHeader>

        {decision !== "approve" ? (
          <label
            className="block text-[12px] text-ink/60"
            htmlFor="decision-reason"
          >
            Reason
            <textarea
              id="decision-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-md border border-transparent bg-surface-muted px-3 py-2 text-[13px] text-ink outline-none focus-visible:border-ink/30"
            />
          </label>
        ) : null}

        {problem ? (
          <p role="alert" className="text-[12.5px] text-destructive">
            {problem}
          </p>
        ) : null}

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={onClose}
            className="min-h-11 rounded-md px-3 text-[12.5px]"
          >
            Cancel
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              const blocked = decisionBlocked(decision, reason);
              if (blocked) {
                setProblem(blocked);
                return;
              }
              setBusy(true);
              const refusal = await onConfirm(decision, reason);
              setBusy(false);
              if (refusal) setProblem(refusal);
            }}
            className="min-h-11 gap-1.5 rounded-md bg-ink px-3 text-[12.5px] text-surface"
          >
            <HugeiconsIcon
              icon={
                decision === "approve"
                  ? CheckmarkCircle02Icon
                  : decision === "reject"
                    ? Cancel01Icon
                    : RefreshIcon
              }
              className="size-3.5"
            />
            {DECISION_LABEL[decision]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
