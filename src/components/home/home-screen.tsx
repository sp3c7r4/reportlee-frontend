"use client";

import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Comment01Icon,
  FileEditIcon,
  SentIcon,
  Task01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import type { RosterMember } from "@/data/members";
import type { ReportingPeriod } from "@/data/reports";
import { SAMPLE_TASKS, type Task } from "@/data/tasks";
import { type HomeReport, type HomeViewer, homeFor } from "@/lib/home";
import { members } from "@/lib/members";
import {
  draftKey,
  type ReviewReportDto,
  readDraft,
  reportsApi,
} from "@/lib/reports";
import { cn } from "@/lib/utils";

/**
 * Home answers one question: what needs you now, in this Workspace, this week. The
 * order is decided in `homeFor`, so a card cannot outrank the thing only you can do.
 */

const KIND_ICON = {
  submit: SentIcon,
  draft: FileEditIcon,
  review: Clock01Icon,
  missing: Comment01Icon,
  tasks: Task01Icon,
} as const;

export function HomeScreen() {
  const { membership, workspace, user } = useShell();
  const viewer: HomeViewer = useMemo(
    () => ({
      membershipId: membership.id,
      role: membership.role,
      space: membership.space,
    }),
    [membership.id, membership.role, membership.space],
  );

  const [reports, setReports] = useState<HomeReport[] | null>(null);
  const [period, setPeriod] = useState<ReportingPeriod | null>(null);
  const [tasks, setTasks] = useState<Task[]>(SAMPLE_TASKS);
  const [hasDraft, setHasDraft] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [roster, setRoster] = useState<RosterMember[]>([]);

  /**
   * Three calls, because a Staff member is in nobody's review list and a reviewer needs other
   * people's rows: the calendar, what the caller may review, and the caller's own reports. The
   * own rows win on a shared id so their decision history reaches the decisions card.
   */
  useEffect(() => {
    let live = true;
    void (async () => {
      const openPeriod = await reportsApi.currentPeriod(workspace.id);
      if (!live) return;
      if (!openPeriod.ok) {
        setMessage(openPeriod.message);
        setReports([]);
        return;
      }
      setPeriod(openPeriod.data);
      const people = await members.listMembers(workspace.id);
      if (!live) return;
      if (people.ok) setRoster(people.data);

      const [review, own] = await Promise.all([
        reportsApi.reviewList(workspace.id, { periodId: openPeriod.data.id }),
        reportsApi.myReports(workspace.id, {
          periodId: openPeriod.data.id,
        }),
      ]);
      if (!live) return;
      if (!review.ok && !own.ok) {
        setMessage(review.message);
        setReports([]);
        return;
      }

      const mine = own.ok ? own.data : [];
      const others: ReviewReportDto[] = review.ok ? review.data : [];
      const seen = new Set(mine.map((report) => report.id));
      setHasDraft(
        readDraft(
          window.localStorage,
          draftKey(membership.id, openPeriod.data.id),
        ) !== null,
      );
      /* @info - Last, because the screen draws only once the reports are here (see `home`). */
      setReports([...mine, ...others.filter((row) => !seen.has(row.id))]);
    })();
    return () => {
      live = false;
    };
  }, [membership.id, workspace.id]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("reportlee.tasks");
      setTasks(raw ? (JSON.parse(raw) as Task[]) : SAMPLE_TASKS);
    } catch {
      setTasks(SAMPLE_TASKS);
    }
  }, []);

  /** One clock per render, so the late case cannot drift between two cards. */
  const now = useMemo(() => new Date().toISOString(), []);

  const home = useMemo(
    () =>
      /* @info - Not before the reports arrive: computed from nothing, the summary tells every
         person to submit and lists everyone as not submitted, for as long as the calls take. */
      period === null || reports === null
        ? null
        : homeFor({
            viewer,
            reports: reports ?? [],
            roster,
            tasks,
            period,
            now,
            hasDraft,
            readOnly: workspace.readOnly,
          }),
    [viewer, reports, roster, tasks, period, now, hasDraft, workspace.readOnly],
  );

  const firstName = user.name.split(" ")[0];

  if (home === null) {
    return (
      <div className="w-full px-4 py-6 sm:px-6">
        <div
          aria-busy="true"
          className="h-6 w-56 animate-pulse rounded bg-ink/10"
        />
        <div className="mt-4 h-24 w-full max-w-[640px] animate-pulse rounded-md bg-ink/5" />
        {message ? (
          <p role="alert" className="mt-3 text-[12.5px] text-destructive">
            {message}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-bold text-[24px] text-ink tracking-[-0.03em]">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1 text-[13px] text-ink/60">
            {home.period.label} · due{" "}
            {formatDeadline(home.period.dueAt, workspace.timeZone)}
            {home.period.isOpen ? "" : " · closed"}
          </p>
        </div>
        <p className="text-[12px] text-ink/50">{workspace.name}</p>
      </header>

      {workspace.readOnly ? (
        <p className="mt-3 rounded-md border border-hairline bg-surface-muted px-3 py-2 text-[12.5px] text-ink">
          This Workspace is read-only. You can read everything and change
          nothing.
        </p>
      ) : null}

      {home.attention.length === 0 ? (
        <div className="mt-4 rounded-lg border border-hairline border-dashed px-4 py-8 text-center">
          <p className="flex items-center justify-center gap-2 text-[13.5px] text-ink">
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              className="size-4 text-success"
            />
            Nothing needs you right now.
          </p>
          <p className="mt-1 text-[12.5px] text-ink/55">
            {home.period.label} is in progress. New Reports appear here.
          </p>
        </div>
      ) : (
        <ul className="mt-4 grid list-none gap-2 p-0 sm:grid-cols-2">
          {home.attention.map((item, index) => (
            <li key={item.kind}>
              <Link
                href={item.href}
                className={cn(
                  "group flex min-h-[92px] w-full flex-col justify-between gap-3 rounded-lg border border-hairline p-3.5 transition-colors hover:bg-surface-muted",
                  index === 0 && "sm:col-span-2",
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-md",
                      item.kind === "review" || item.kind === "missing"
                        ? "bg-warning/12 text-warning"
                        : item.kind === "tasks"
                          ? "bg-info/12 text-info"
                          : "bg-ink/[0.06] text-ink/70",
                    )}
                  >
                    <HugeiconsIcon
                      icon={KIND_ICON[item.kind]}
                      className="size-4"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-[13.5px] text-ink">
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] text-ink/55">
                      {item.detail}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  {item.count !== null ? (
                    <span className="rounded-md bg-surface-muted px-1.5 py-0.5 font-medium text-[11.5px] text-ink/70 tabular-nums">
                      {item.count}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="inline-flex items-center gap-1 text-[12px] text-ink/60 group-hover:text-ink">
                    Open
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      className="size-3.5"
                    />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {home.decisions.length > 0 ? (
        <section className="mt-6">
          <h2 className="font-medium text-[14px] text-ink">Recent decisions</h2>
          <ul className="mt-2 flex list-none flex-col gap-1.5 p-0">
            {home.decisions.map((row) => (
              <li key={row.id}>
                <Link
                  href={row.href}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-hairline px-3 py-2 text-[13px] text-ink hover:bg-surface-muted"
                >
                  <span className="min-w-0 truncate">
                    {row.label}
                    <span className="ml-2 text-[11.5px] text-ink/50">
                      {row.detail}
                    </span>
                  </span>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    className="size-3.5 shrink-0 text-ink/40"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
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
