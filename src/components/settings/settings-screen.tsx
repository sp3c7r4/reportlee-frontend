"use client";

import {
  CheckmarkCircle02Icon,
  Download01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import { SpacePanel } from "@/components/people/space-screen";
import { Button } from "@/components/ui/button";
import { SAMPLE_NOW } from "@/data/reports";
import { ROLE_LABEL } from "@/data/viewer";
import { type AuditRow, auditApi, recordAudit } from "@/lib/audit";
import {
  activeBanner,
  aiSwitch,
  CADENCE_LABEL,
  type Cadence,
  type Schedule,
  scheduleProblem,
  scheduleSummary,
  settingsApi,
} from "@/lib/settings";
import { cn } from "@/lib/utils";

/** @info - A date in the Workspace's zone: "Mon 7 Dec 2026". */
function dateIn(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(new Date(iso));
}

type Tab = "general" | "schedule" | "ai" | "data";

/** Settings is an Admin surface. A Head reaching it is told why they cannot use it. */
export function SettingsScreen() {
  const { membership, workspace } = useShell();
  const isAdmin = membership.role === "admin";
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("general");

  const [schedule, setSchedule] = useState<Schedule>({
    cadence: "weekly",
    weekday: "Monday",
    time: "17:00",
    timeZone: workspace.timeZone,
    dayOfMonth: null,
    lastDay: false,
  });

  const [scheduleLoad, setScheduleLoad] = useState<
    | { kind: "loading" }
    | { kind: "ready" }
    | { kind: "failed"; message: string }
  >({ kind: "loading" });
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [appliesFrom, setAppliesFrom] = useState<string | null>(null);
  const [scheduleTick, setScheduleTick] = useState(0);

  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    void scheduleTick;
    setScheduleLoad({ kind: "loading" });
    void settingsApi.schedule(workspace.id).then((result) => {
      if (!alive) return;
      if (!result.ok) {
        setScheduleLoad({ kind: "failed", message: result.message });
        return;
      }
      const { pending } = result.data;
      /* @info - A saved change that has not started yet is what the form should show, or a reload would look like the save was lost. */
      const { cadence, weekday, time, timeZone, dayOfMonth, lastDay } =
        pending ?? result.data;
      setSchedule({ cadence, weekday, time, timeZone, dayOfMonth, lastDay });
      setAppliesFrom(pending?.effectiveFrom ?? null);
      setScheduleLoad({ kind: "ready" });
    });
    return () => {
      alive = false;
    };
  }, [isAdmin, scheduleTick, workspace.id]);

  const [aiEnabled, setAiEnabled] = useState(false);
  const [confirmAi, setConfirmAi] = useState(false);
  const ai = aiSwitch({ plan: workspace.plan, aiEnabled: true });

  const banner = useMemo(
    () =>
      activeBanner(
        {
          readOnly: workspace.readOnly,
          pastDue: false,
          grace: false,
          trialDays: workspace.plan === "starter" ? null : 12,
        },
        SAMPLE_NOW,
      ),
    [workspace.readOnly, workspace.plan],
  );

  const write = (
    action: Parameters<typeof recordAudit>[2]["action"],
    summary: string,
  ) => {
    recordAudit(window.localStorage, membership.id, {
      at: new Date().toISOString(),
      actorMembershipId: membership.id,
      action,
      target: workspace.name,
      summary,
    });
  };

  const GROUPS: Array<{
    label: string;
    items: Array<{ id: Tab; label: string; hint: string }>;
  }> = [
    {
      label: "Workspace",
      items: [
        { id: "general", label: "General", hint: "Name, plan and timezone" },
        {
          id: "schedule",
          label: "Reporting schedule",
          hint: "When periods open and close",
        },
        { id: "ai", label: "AI features", hint: "Assistant and drafting" },
      ],
    },
    {
      label: "Data",
      items: [
        {
          id: "data",
          label: "Data and audit",
          hint: "Exports and the record of changes",
        },
      ],
    },
  ];

  const TITLES: Record<Tab, string> = {
    general: "General",
    schedule: "Reporting schedule",
    ai: "AI features",
    data: "Data and audit",
  };

  const NOTES: Record<Tab, string> = {
    general: "The basics of this Workspace. These are read only here.",
    schedule:
      "A change takes effect from the next Reporting period, never mid-period.",
    ai: "Controls the Assistant and AI drafting together. It applies at once, with no Save step.",
    data: "Exports are not available yet. Assistant conversations will never be exported.",
  };

  const linkItem =
    "flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[14px] hover:bg-[#eef0f3] dark:hover:bg-[#303137]";

  if (!isAdmin) {
    return (
      <SpacePanel>
        <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
          Settings
        </h1>
        <p className="mt-2 max-w-[560px] font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
          Workspace settings belong to an Admin. Ask your Workspace Admin if
          something needs changing.
        </p>
        <Link
          href="/dashboard/settings/notifications"
          className="mt-6 inline-flex h-10 items-center rounded-xl bg-[#f6f7f9] px-3.5 text-[13.5px] hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:hover:bg-[#303137]"
        >
          Notification preferences
        </Link>
      </SpacePanel>
    );
  }

  return (
    <SpacePanel fit>
      <header>
        <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
          Settings
        </h1>
        <p className="mt-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
          {workspace.name} · {workspace.plan} plan · your role is{" "}
          {ROLE_LABEL[membership.role]}
        </p>
      </header>

      {banner ? (
        <div className="mt-5 rounded-2xl bg-[#fdf1d8] px-4 py-3 dark:bg-[#3d3220]">
          <p className="text-[14px]">{banner.title}</p>
          <p className="mt-0.5 font-light text-[13px] opacity-80">
            {banner.body}
          </p>
        </div>
      ) : null}

      {notice ? (
        <p className="mt-5 rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13px] dark:bg-[#2a2b30]">
          {notice}
        </p>
      ) : null}

      {/* @info - Stacked tabs on the left, the open one on the right. Only the right side scrolls, so the panel stays level with the sidebar. */}
      <div className="mt-6 flex min-h-0 flex-1 flex-col gap-4 lg:flex-row lg:gap-6">
        <nav
          aria-label="Settings sections"
          className="flex shrink-0 flex-row gap-1 overflow-x-auto rounded-2xl bg-[#f6f7f9] p-2 lg:w-[270px] lg:flex-col lg:gap-0 lg:overflow-y-auto dark:bg-[#2a2b30]"
        >
          {GROUPS.map((group) => (
            <div key={group.label} className="flex flex-row gap-1 lg:flex-col">
              <p className="hidden px-3.5 pt-3 pb-1 font-light text-[#6f7177] text-[12px] lg:block dark:text-[#8f9198]">
                {group.label}
              </p>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={tab === item.id}
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-left text-[14px] whitespace-nowrap",
                    tab === item.id
                      ? "bg-[#111114] text-white dark:bg-white dark:text-[#111114]"
                      : "hover:bg-[#eef0f3] dark:hover:bg-[#303137]",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
          <div className="flex flex-row gap-1 lg:flex-col">
            <p className="hidden px-3.5 pt-3 pb-1 font-light text-[#6f7177] text-[12px] lg:block dark:text-[#8f9198]">
              Account and records
            </p>
            <Link
              href="/dashboard/settings/notifications"
              className={cn(linkItem, "whitespace-nowrap")}
            >
              Notification preferences
              <span aria-hidden className="text-ink/40">
                &rsaquo;
              </span>
            </Link>
            <Link
              href="/dashboard/settings/audit"
              className={cn(linkItem, "whitespace-nowrap")}
            >
              Audit log
              <span aria-hidden className="text-ink/40">
                &rsaquo;
              </span>
            </Link>
          </div>
        </nav>

        <section
          aria-label={TITLES[tab]}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto rounded-2xl bg-[#f6f7f9] p-6 dark:bg-[#2a2b30]"
        >
          <h2 className="text-[20px] tracking-[-0.01em]">{TITLES[tab]}</h2>
          <p className="mt-1 mb-5 max-w-[640px] font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
            {NOTES[tab]}
          </p>

          {tab === "general" ? (
            <dl className="grid max-w-[640px] gap-3 sm:grid-cols-2">
              {[
                ["Workspace name", workspace.name],
                ["Plan", workspace.plan],
                ["Timezone", workspace.timeZone],
                ["Your role", ROLE_LABEL[membership.role]],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-2xl bg-white px-4 py-3.5 dark:bg-[#212226]"
                >
                  <dt className="font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
                    {label}
                  </dt>
                  <dd className="mt-1 text-[15px] capitalize">{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          {tab === "schedule" ? (
            <div className="max-w-[720px]">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-[13px] text-ink/60">
                  Cadence
                  <select
                    value={schedule.cadence}
                    onChange={(event) =>
                      setSchedule((current) => ({
                        ...current,
                        cadence: event.target.value as Cadence,
                      }))
                    }
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-transparent bg-white px-3.5 text-[14px] text-ink outline-none focus-visible:border-ink/30 dark:bg-[#212226]"
                  >
                    {(Object.keys(CADENCE_LABEL) as Cadence[]).map(
                      (cadence) => (
                        <option key={cadence} value={cadence}>
                          {CADENCE_LABEL[cadence]}
                        </option>
                      ),
                    )}
                  </select>
                </label>

                <label className="block text-[13px] text-ink/60">
                  Timezone
                  <input
                    value={schedule.timeZone}
                    onChange={(event) =>
                      setSchedule((current) => ({
                        ...current,
                        timeZone: event.target.value,
                      }))
                    }
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-transparent bg-white px-3.5 text-[14px] text-ink outline-none focus-visible:border-ink/30 dark:bg-[#212226]"
                  />
                </label>

                {(schedule.cadence === "weekly" ||
                  schedule.cadence === "fortnightly") && (
                  <label className="block text-[13px] text-ink/60">
                    Day of the week
                    <input
                      value={schedule.weekday}
                      onChange={(event) =>
                        setSchedule((current) => ({
                          ...current,
                          weekday: event.target.value,
                        }))
                      }
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-transparent bg-white px-3.5 text-[14px] text-ink outline-none focus-visible:border-ink/30 dark:bg-[#212226]"
                    />
                  </label>
                )}

                {(schedule.cadence === "monthly" ||
                  schedule.cadence === "quarterly") && (
                  <label className="block text-[13px] text-ink/60">
                    Day of the month
                    <input
                      inputMode="numeric"
                      value={
                        schedule.lastDay
                          ? "last"
                          : String(schedule.dayOfMonth ?? "")
                      }
                      onChange={(event) => {
                        const raw = event.target.value.trim().toLowerCase();
                        setSchedule((current) =>
                          raw === "last"
                            ? { ...current, lastDay: true, dayOfMonth: null }
                            : {
                                ...current,
                                lastDay: false,
                                dayOfMonth: Number(raw) || null,
                              },
                        );
                      }}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-transparent bg-white px-3.5 text-[14px] text-ink outline-none focus-visible:border-ink/30 dark:bg-[#212226]"
                    />
                  </label>
                )}

                <label className="block text-[13px] text-ink/60">
                  Time a period closes
                  <input
                    type="time"
                    value={schedule.time}
                    onChange={(event) =>
                      setSchedule((current) => ({
                        ...current,
                        time: event.target.value,
                      }))
                    }
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-transparent bg-white px-3.5 text-[14px] text-ink outline-none focus-visible:border-ink/30 dark:bg-[#212226]"
                  />
                </label>
              </div>

              <p className="mt-4 text-[13px] text-ink/60">
                {scheduleSummary(
                  schedule,
                  appliesFrom
                    ? dateIn(appliesFrom, schedule.timeZone)
                    : "the next Reporting period",
                )}
              </p>
              {scheduleLoad.kind === "failed" ? (
                <p role="alert" className="mt-2 text-[12.5px] text-destructive">
                  {scheduleLoad.message}{" "}
                  <button
                    type="button"
                    onClick={() => setScheduleTick((n) => n + 1)}
                    className="underline"
                  >
                    Try again
                  </button>
                </p>
              ) : null}

              <Button
                variant="blue"
                disabled={scheduleLoad.kind !== "ready" || savingSchedule}
                onClick={async () => {
                  const problem = scheduleProblem(schedule);
                  if (problem) {
                    setNotice(problem);
                    return;
                  }
                  /* @info - Saved is said only after the server answered 200; the audit row is the server's. */
                  setSavingSchedule(true);
                  const result = await settingsApi.saveSchedule(
                    workspace.id,
                    schedule,
                  );
                  setSavingSchedule(false);
                  if (!result.ok) {
                    setNotice(result.message);
                    return;
                  }
                  const from =
                    result.data.appliesFrom ??
                    result.data.pending?.effectiveFrom;
                  setAppliesFrom(from ?? null);
                  setNotice(
                    from
                      ? `Saved. It takes effect from ${dateIn(from, schedule.timeZone)}.`
                      : "Saved.",
                  );
                }}
                className="mt-5 h-10 gap-2 px-4 text-[13.5px]"
              >
                <HugeiconsIcon
                  icon={CheckmarkCircle02Icon}
                  className="size-4"
                />
                Save schedule
              </Button>
            </div>
          ) : null}

          {tab === "ai" ? (
            <div className="max-w-[720px]">
              {ai.allowed ? null : (
                <p className="mb-3 text-[13px] text-ink/55">{ai.reason}</p>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={aiEnabled}
                  aria-label="AI features"
                  disabled={!ai.allowed}
                  onClick={() => {
                    if (!aiEnabled) {
                      setConfirmAi(true);
                      return;
                    }
                    setAiEnabled(false);
                    write("ai.toggle", "AI switched off");
                    setNotice(
                      "AI features are off. The Assistant is greyed out for everyone.",
                    );
                  }}
                  className={cn(
                    "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                    aiEnabled
                      ? "bg-[#5558f0]"
                      : "bg-[#c9ccd3] dark:bg-[#4a4c53]",
                    !ai.allowed && "opacity-40",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 left-0 size-5 rounded-full bg-white shadow-sm transition-transform",
                      aiEnabled ? "translate-x-[22px]" : "translate-x-0.5",
                    )}
                  />
                </button>
                <p className="text-[13.5px] text-ink/70">
                  {aiEnabled ? "On" : "Off"}
                  {ai.allowed ? "" : " · not available on this plan"}
                </p>
              </div>

              {confirmAi ? (
                <div className="mt-4 rounded-2xl bg-white px-4 py-3.5 dark:bg-[#212226]">
                  <p className="text-[13.5px]">
                    Turning AI on sends Report text to the AI provider for
                    anyone in this Workspace. Continue?
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAi(false)}
                      className="h-9 rounded-xl bg-[#f6f7f9] px-3.5 text-[13px] hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:hover:bg-[#303137]"
                    >
                      Cancel
                    </button>
                    <Button
                      variant="blue"
                      onClick={() => {
                        setAiEnabled(true);
                        setConfirmAi(false);
                        write("ai.toggle", "AI switched on");
                        setNotice("AI features are on.");
                      }}
                      className="h-9 px-3.5 text-[13px]"
                    >
                      Turn on
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "data" ? (
            <div className="max-w-[720px]">
              <div className="flex flex-wrap gap-2">
                {(["reportsExport", "auditExport"] as const).map((feature) => (
                  <button
                    key={feature}
                    type="button"
                    disabled
                    title="Not available yet"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-3.5 text-[13px] text-ink/70 disabled:opacity-50 dark:bg-[#212226]"
                  >
                    <HugeiconsIcon icon={Download01Icon} className="size-3.5" />
                    {feature === "auditExport"
                      ? "Audit file"
                      : "Export reports"}{" "}
                    · Not available yet
                  </button>
                ))}
              </div>
              <p className="mt-4 text-[13px] text-ink/55">
                The record of changes is in the{" "}
                <Link href="/dashboard/settings/audit" className="underline">
                  audit log
                </Link>
                .
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </SpacePanel>
  );
}

/** The audit log: the server record, newest first. This screen has no edit and no delete. */
export function AuditScreen() {
  const { membership, workspace } = useShell();
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const isAdmin = membership.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    void retry;
    setFailure(null);
    setRows(null);
    void auditApi.list(workspace.id).then((result) => {
      if (!alive) return;
      if (result.ok) setRows(result.data);
      else {
        setFailure(result.message);
        setRows([]);
      }
    });
    return () => {
      alive = false;
    };
  }, [isAdmin, retry, workspace.id]);

  return (
    <div className="w-full px-4 py-6 sm:px-6">
      <header>
        <h1 className="font-bold text-[24px] text-ink tracking-[-0.03em]">
          Audit log
        </h1>
        <p className="mt-1 text-[13px] text-ink/60">
          {isAdmin
            ? `${workspace.name} · the most recent 50 changes, newest first.`
            : "The audit log belongs to a Workspace Admin."}
        </p>
      </header>

      {isAdmin ? (
        <div className="mt-4 overflow-hidden rounded-lg border border-hairline">
          <div className="hidden bg-surface-muted px-3.5 py-2 font-medium text-[11.5px] text-ink/55 uppercase tracking-wide sm:grid sm:grid-cols-[180px_minmax(0,1fr)_200px] sm:gap-3">
            <span>When</span>
            <span>What</span>
            <span>Who</span>
          </div>
          {failure ? (
            <p
              role="alert"
              className="px-3.5 py-8 text-center text-[13px] text-destructive"
            >
              {failure}{" "}
              <button
                type="button"
                onClick={() => setRetry((n) => n + 1)}
                className="underline"
              >
                Try again
              </button>
            </p>
          ) : rows === null ? (
            <div className="h-24 animate-pulse bg-surface-muted" />
          ) : rows.length === 0 ? (
            <p className="px-3.5 py-8 text-center text-[13px] text-ink/60">
              Nothing recorded yet. Submitting, inviting and changing members
              write here.
            </p>
          ) : (
            rows.map((row) => (
              <div
                key={row.id}
                className="border-hairline border-t px-3.5 py-2.5 text-[12.5px] sm:grid sm:grid-cols-[180px_minmax(0,1fr)_200px] sm:gap-3"
              >
                <span className="text-ink/55 tabular-nums">
                  {new Intl.DateTimeFormat("en-GB", {
                    dateStyle: "short",
                    timeStyle: "short",
                    timeZone: workspace.timeZone,
                  }).format(new Date(row.createdAt))}
                </span>
                <span className="text-ink">
                  {row.summary}{" "}
                  <span className="text-ink/45">({row.action})</span>
                </span>
                <span className="text-ink/50">{row.actorName ?? "System"}</span>
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
