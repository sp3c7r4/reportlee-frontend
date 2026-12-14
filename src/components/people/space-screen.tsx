"use client";

import { Delete02Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import { KanbanPage, SegmentedControl } from "@/components/tasks/kanban/kanban";
import { Button } from "@/components/ui/button";
import type { RosterMember, SpaceSummary } from "@/data/members";
import { type KpiTemplateField, periodLabel } from "@/data/reports";
import { ROLE_LABEL } from "@/data/viewer";
import {
  members as membersApi,
  toRosterMember,
  toSpaceSummary,
} from "@/lib/members";
import { type ReviewReportDto, reportsApi } from "@/lib/reports";
import {
  applyTemplate,
  canEditTemplate,
  reportsInSpace,
  spaceStats,
} from "@/lib/spaces";
import { cn } from "@/lib/utils";

/* @info - One Space, three tabs. Every figure here counts the people in this Space,
   never the Workspace, because a Head must not be handed the Workspace totals. */

/* @info - The same floating panel the Dashboard and Tasks use, so every page reads as one family. */
export function SpacePanel({
  children,
  fit = false,
}: {
  children: React.ReactNode;
  /** The panel is exactly as tall as the sidebar, so a long list scrolls inside it, never the page. */
  fit?: boolean;
}) {
  return (
    <div
      className={cn(
        "pt-3 pr-3 pb-3 pl-1.5",
        fit && "lg:h-[calc(100dvh-4.25rem)]",
      )}
    >
      <KanbanPage
        className={
          fit
            ? "flex flex-col lg:h-full lg:overflow-hidden"
            : "min-h-[calc(100dvh-4.25rem)]"
        }
      >
        {children}
      </KanbanPage>
    </div>
  );
}

type Tab = "reports" | "members" | "template";

const TABS: Array<[Tab, string]> = [
  ["reports", "Reports"],
  ["members", "Members"],
  ["template", "KPI template"],
];

export function SpaceScreen({ id }: { id: string }) {
  const { membership, workspace } = useShell();
  const [spaces, setSpaces] = useState<SpaceSummary[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const [spaceList, members] = await Promise.all([
        membersApi.listSpaces(workspace.id),
        membersApi.listMembers(workspace.id),
      ]);
      if (!live) return;
      if (!spaceList.ok) {
        setLoadError(spaceList.message);
        setLoaded(true);
        return;
      }
      if (!members.ok) {
        setLoadError(members.message);
        setLoaded(true);
        return;
      }
      setSpaces(spaceList.data.map(toSpaceSummary));
      setRoster(members.data.map(toRosterMember));
      setLoaded(true);
    })();
    return () => {
      live = false;
    };
  }, [workspace.id]);

  const space = useMemo(
    () => spaces.find((entry) => entry.id === id) ?? null,
    [spaces, id],
  );

  const [tab, setTab] = useState<Tab>("reports");
  const [template, setTemplate] = useState<KpiTemplateField[]>(
    space?.kpiTemplate ?? [],
  );
  const [notice, setNotice] = useState<string | null>(null);

  /* @info - The Space arrives after the first render, so the state above started empty and the
     saved template never showed. Follow the Space once it is loaded. */
  useEffect(() => {
    setTemplate(space?.kpiTemplate ?? []);
  }, [space]);

  /* @info - The review route is the Workspace's report list; a Head's answer is already their own
     Space, and an Admin sees every Space, so the Space name filters what arrives. */
  const [reviewRows, setReviewRows] = useState<ReviewReportDto[]>([]);

  useEffect(() => {
    if (!space) return;
    let live = true;
    void (async () => {
      const result = await reportsApi.reviewList(workspace.id);
      if (live && result.ok) setReviewRows(result.data);
    })();
    return () => {
      live = false;
    };
  }, [space, workspace.id]);

  const stats = useMemo(
    () =>
      space
        ? spaceStats({
            space,
            roster,
            reports: reviewRows,
          })
        : null,
    [space, roster, reviewRows],
  );

  const reports = useMemo(
    () => (space ? reportsInSpace(reviewRows, roster, space.name) : []),
    [space, roster, reviewRows],
  );

  if (loadError) {
    return (
      <SpacePanel>
        <h1 className="font-bold text-[24px] text-ink tracking-[-0.03em]">
          This Space could not be loaded.
        </h1>
        <p className="mt-2 text-[13px] text-ink/60">{loadError}</p>
      </SpacePanel>
    );
  }

  /* Nothing is claimed before the two lists answer, and an id that is not in the list is
   * a not-found, not an empty Space. */
  if (!loaded) {
    return (
      <SpacePanel>
        <output className="text-[13px] text-ink/60">
          Loading this Space...
        </output>
      </SpacePanel>
    );
  }

  if (!space || !stats) {
    return (
      <SpacePanel>
        <h1 className="font-bold text-[24px] text-ink tracking-[-0.03em]">
          That Space could not be found.
        </h1>
        <p className="mt-2 text-[13px] text-ink/60">
          It may have been archived.{" "}
          <Link href="/dashboard/spaces" className="underline">
            Back to Spaces
          </Link>
        </p>
      </SpacePanel>
    );
  }

  const head = roster.find(
    (member) => member.membershipId === space.headMembershipId,
  );
  const guard = canEditTemplate(
    {
      membershipId: membership.id,
      role: membership.role,
      space: membership.space,
    },
    space,
  );

  /* @info - The server owns the template. It was only kept in this page before, so a Staff
     member starting a Report never saw it. The screen shows the saved list after the answer. */
  const saveTemplate = async (next: KpiTemplateField[]) => {
    if (!space) return;
    const result = await membersApi.updateSpace(workspace.id, space.id, {
      kpiTemplate: next,
    });
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setTemplate(next);
    setNotice("Saved. Reports started after this change use the new fields.");
  };

  return (
    <SpacePanel fit>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
              {space.name}
            </h1>
            {space.archived ? (
              <span className="rounded-md bg-[#f6f7f9] px-2 py-0.5 text-[11px] text-ink/55 dark:bg-[#2a2b30]">
                Archived
              </span>
            ) : null}
          </div>
          <p className="mt-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
            {head
              ? `Head of Space: ${head.name}`
              : "No Head, reviewed by Workspace Admins"}{" "}
            · {stats.people} {stats.people === 1 ? "member" : "members"}
          </p>
        </div>
        <Link
          href="/dashboard/spaces"
          className="flex h-10 items-center rounded-xl bg-[#f6f7f9] px-3.5 text-[13px] hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:hover:bg-[#303137]"
        >
          All Spaces
        </Link>
      </header>

      <dl className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          [
            "Submitted this period",
            `${stats.peopleSubmitted} of ${stats.expected}`,
          ],
          ["Pending review", String(stats.pending)],
          ["Approved", String(stats.approved)],
          ["Missing", String(stats.missing)],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl bg-[#f6f7f9] px-[18px] pt-4 pb-4 dark:bg-[#2a2b30]"
          >
            <dd className="text-[28px] leading-none tabular-nums">{value}</dd>
            <dt className="mt-2 font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
              {label}
            </dt>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex">
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={TABS.map(([value, label]) => ({ value, label }))}
        />
      </div>

      {notice ? (
        <p className="mt-4 rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13px] dark:bg-[#2a2b30]">
          {notice}
        </p>
      ) : null}

      {/* @info - Only this area scrolls, so the panel stays level with the sidebar. */}
      <div className="min-h-0 flex-1 lg:overflow-y-auto">
        {tab === "reports" ? (
          <div className="mt-4 overflow-hidden rounded-2xl bg-[#f6f7f9] dark:bg-[#2a2b30]">
            <div className="px-[18px] pt-4 pb-2 text-[15px]">
              Reports in {space.name}
            </div>
            {reports.map((report) => {
              const author = roster.find(
                (member) => member.membershipId === report.authorMembershipId,
              );
              const row = reviewRows.find((item) => item.id === report.id);
              return (
                <div
                  key={report.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-ink/[0.06] border-t px-[18px] py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] text-ink">
                      {author?.name ?? "Former member"}
                    </p>
                    <p className="text-[11.5px] text-ink/50">
                      {row?.periodLabel ?? periodLabel(report.periodId)} ·{" "}
                      {report.reviewStatus}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/reports/${report.id}`}
                    className="flex h-8 items-center rounded-lg bg-white px-3 text-[12.5px] hover:bg-[#eef0f3] dark:bg-[#212226] dark:hover:bg-[#34363c]"
                  >
                    Open report
                  </Link>
                </div>
              );
            })}
            {reports.length === 0 ? (
              <p className="border-ink/[0.06] border-t px-[18px] py-8 text-center text-[13px] text-ink/60">
                Nobody in this Space has submitted a Report yet.
              </p>
            ) : null}
          </div>
        ) : null}

        {tab === "members" ? (
          <div className="mt-4 overflow-hidden rounded-2xl bg-[#f6f7f9] dark:bg-[#2a2b30]">
            <div className="px-[18px] pt-4 pb-2 text-[15px]">
              Members of {space.name}
            </div>
            {roster
              .filter((member) => member.space === space.name)
              .map((member) => (
                <div
                  key={member.membershipId}
                  className="flex flex-wrap items-center justify-between gap-2 border-ink/[0.06] border-t px-[18px] py-3.5"
                >
                  <p className="text-[13.5px] text-ink">
                    {member.name}
                    {member.active ? null : (
                      <span className="ml-2 text-[11.5px] text-ink/45">
                        Deactivated
                      </span>
                    )}
                  </p>
                  <p className="text-[12px] text-ink/60">
                    {ROLE_LABEL[member.role]}
                  </p>
                </div>
              ))}
            {roster.some((member) => member.space === space.name) ? null : (
              <p className="border-ink/[0.06] border-t px-[18px] py-8 text-center text-[13px] text-ink/60">
                Nobody is in this Space. A member joins one through Change
                Space.
              </p>
            )}
          </div>
        ) : null}

        {tab === "template" ? (
          <TemplateEditor
            key={JSON.stringify(template)}
            template={template}
            guard={guard}
            onSave={saveTemplate}
            sampleRow={applyTemplate(template, [])[0] ?? null}
          />
        ) : null}
      </div>
    </SpacePanel>
  );
}

function TemplateEditor({
  template,
  guard,
  onSave,
  sampleRow,
}: {
  template: KpiTemplateField[];
  guard: { allowed: boolean; reason: string | null };
  onSave: (next: KpiTemplateField[]) => void | Promise<void>;
  sampleRow: { name: string; unit: string; value: number | null } | null;
}) {
  /* @info - Each row keeps an id of its own. Keyed by its text, the row remounted on every
     letter and the input lost focus. */
  const nextId = useRef(0);
  const [rows, setRows] = useState<Array<KpiTemplateField & { rid: number }>>(
    () => template.map((row) => ({ ...row, rid: nextId.current++ })),
  );

  return (
    <section className="mt-4 rounded-2xl bg-[#f6f7f9] p-[18px] dark:bg-[#2a2b30]">
      <h2 className="text-[15px]">KPI template</h2>
      <p className="mt-1 text-[12.5px] text-ink/60">
        Suggested fields, prefilled when someone in this Space starts a Report.
        Never required, and a blank figure is "not provided", never zero.
      </p>
      {guard.allowed ? null : (
        <p className="mt-2 text-[12px] text-ink/50">{guard.reason}</p>
      )}

      <div className="mt-3 grid gap-2">
        {rows.map((row, index) => (
          <div key={row.rid} className="flex flex-wrap items-center gap-2">
            <input
              aria-label={`KPI name ${index + 1}`}
              value={row.name}
              disabled={!guard.allowed}
              onChange={(event) =>
                setRows((current) =>
                  current.map((item, i) =>
                    i === index ? { ...item, name: event.target.value } : item,
                  ),
                )
              }
              className="min-h-11 min-w-0 flex-1 rounded-md border border-transparent bg-white px-3 text-[13px] text-ink outline-none focus-visible:border-ink/30 dark:bg-[#212226]"
            />
            <input
              aria-label={`KPI unit ${index + 1}`}
              value={row.unit}
              disabled={!guard.allowed}
              onChange={(event) =>
                setRows((current) =>
                  current.map((item, i) =>
                    i === index ? { ...item, unit: event.target.value } : item,
                  ),
                )
              }
              className="min-h-11 w-28 rounded-md border border-transparent bg-white px-3 text-[13px] text-ink outline-none focus-visible:border-ink/30 dark:bg-[#212226]"
            />
            <Button
              variant="destructive"
              aria-label={`Remove KPI ${index + 1}`}
              disabled={!guard.allowed}
              onClick={() =>
                setRows((current) => current.filter((_, i) => i !== index))
              }
              className="min-h-11 gap-1.5 px-3.5 text-[13px]"
            >
              <HugeiconsIcon icon={Delete02Icon} className="size-4" />
              Remove
            </Button>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-2 text-[12.5px] text-ink/60">
          No fields. Reports in this Space start with an empty KPI table.
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          variant="blue"
          disabled={!guard.allowed}
          onClick={() =>
            setRows((current) => [
              ...current,
              { name: "", unit: "count", rid: nextId.current++ },
            ])
          }
          className="min-h-11 gap-1.5 px-3.5 text-[13px]"
        >
          <HugeiconsIcon icon={PlusSignIcon} className="size-3.5" />
          Add field
        </Button>
        <Button
          disabled={!guard.allowed}
          onClick={() =>
            void onSave(
              rows
                .filter((row) => row.name.trim() !== "")
                .map(({ name, unit }) => ({
                  name: name.trim(),
                  unit: unit.trim(),
                })),
            )
          }
          className="min-h-11 rounded-md bg-ink px-3 text-[12.5px] text-surface"
        >
          Save template
        </Button>
      </div>

      {sampleRow ? (
        <p className="mt-3 text-[11.5px] text-ink/45">
          A new Report in this Space opens with {rows.length}{" "}
          {rows.length === 1 ? "row" : "rows"}, the first reading "
          {sampleRow.name}" in {sampleRow.unit}. A Report already started keeps
          the rows it began with.
        </p>
      ) : null}
    </section>
  );
}

export function SpaceRoute({ params }: { params: Promise<{ id: string }> }) {
  const resolved = use(params);
  return <SpaceScreen id={resolved.id} />;
}
