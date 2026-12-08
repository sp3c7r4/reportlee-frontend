"use client";

import { ChartColumnIcon, Table01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ReactNode, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Panel, PanelEmpty } from "@/components/data/panel";
import type { PeriodPoint, SpaceOutcomes } from "@/lib/overview";
import { cn } from "@/lib/utils";

/* @info - Series colours are the product's status tokens, so a green bar here means exactly what a
   green badge means in a table. Neutral grey is "not yet", never a status of its own. */
const COLOR = {
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--destructive)",
  grid: "var(--hairline)",
  tick: "color-mix(in oklab, var(--ink) 55%, transparent)",
} as const;

const AXIS = { fontSize: 12, fontFamily: "inherit" } as const;

type Series = { key: string; label: string; color: string };

function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="mt-3 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[12px] text-ink/65">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-[3px]"
            style={{ background: s.color }}
          />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  series,
}: {
  active?: boolean;
  payload?: { dataKey?: string | number; value?: number }[];
  label?: string | number;
  series: Series[];
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-40 rounded-lg border border-hairline bg-surface-alt px-3 py-2 text-[12px] shadow-[0_6px_18px_rgba(0,0,0,0.08)]">
      <p className="font-medium text-ink">{label}</p>
      <ul className="mt-1.5 flex list-none flex-col gap-1 p-0">
        {series.map((s) => {
          const hit = payload.find((p) => p.dataKey === s.key);
          return (
            <li key={s.key} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-1.5 text-ink/65">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-[2px]"
                  style={{ background: s.color }}
                />
                {s.label}
              </span>
              <span className="font-medium text-ink tabular-nums">
                {hit?.value ?? 0}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Chart or table, one control: the same numbers, two ways to read them. */
function ViewToggle({
  view,
  onChange,
}: {
  view: "chart" | "table";
  onChange: (next: "chart" | "table") => void;
}) {
  const option = (
    value: "chart" | "table",
    label: string,
    icon: typeof Table01Icon,
  ) => (
    <button
      type="button"
      aria-pressed={view === value}
      aria-label={label}
      title={label}
      onClick={() => onChange(value)}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] transition-colors",
        view === value
          ? "bg-surface-alt font-medium text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
          : "text-ink/55 hover:text-ink",
      )}
    >
      <HugeiconsIcon icon={icon} strokeWidth={1.8} className="size-3.5" />
      <span className="hidden 2xl:inline">{label}</span>
    </button>
  );
  return (
    <div className="inline-flex rounded-lg bg-ink/[0.06] p-0.5">
      {option("chart", "Chart", ChartColumnIcon)}
      {option("table", "Table", Table01Icon)}
    </div>
  );
}

function DataGrid({
  columns,
  rows,
}: {
  columns: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-hairline border-b text-[12px] text-ink/55">
            {columns.map((c, i) => (
              <th
                key={c}
                scope="col"
                className={cn("py-2 font-medium", i > 0 && "text-right")}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={String(r[0])}
              className="border-hairline border-b last:border-0"
            >
              {r.map((cell, i) => (
                <td
                  key={`${r[0]}-${columns[i]}`}
                  className={cn(
                    "py-2.5",
                    i === 0 ? "text-ink" : "text-right text-ink tabular-nums",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Frame({
  title,
  description,
  bare,
  summary,
  empty,
  children,
  table,
  className,
}: {
  title: string;
  description?: string;
  bare?: boolean;
  /** What a screen reader hears instead of the picture. */
  summary: string;
  empty: { title: string; body: string } | null;
  children: ReactNode;
  table: ReactNode;
  className?: string;
}) {
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <Panel
      title={title}
      description={description}
      bare={bare}
      className={className}
      actions={
        empty ? undefined : <ViewToggle view={view} onChange={setView} />
      }
    >
      {empty ? (
        <PanelEmpty title={empty.title} body={empty.body} />
      ) : view === "chart" ? (
        <figure
          role="img"
          aria-label={summary}
          className="m-0 flex h-full flex-col"
        >
          {children}
        </figure>
      ) : (
        table
      )}
    </Panel>
  );
}

const PERIOD_SERIES: Series[] = [
  { key: "onTime", label: "On time", color: COLOR.success },
  { key: "late", label: "Late", color: COLOR.warning },
];

export function SubmissionsChart({
  data,
  className,
  bare,
}: {
  data: PeriodPoint[];
  className?: string;
  bare?: boolean;
}) {
  const summary = `Submissions by period. ${data
    .map((d) => `${d.label}: ${d.onTime} on time, ${d.late} late`)
    .join(". ")}.`;
  return (
    <Frame
      title="Submissions by period"
      bare={bare}
      summary={summary}
      className={className}
      empty={
        data.length === 0
          ? {
              title: "No submissions yet",
              body: "Once reports are submitted, each period appears here.",
            }
          : null
      }
      table={
        <DataGrid
          columns={["Period", "On time", "Late", "Total"]}
          rows={data.map((d) => [d.label, d.onTime, d.late, d.onTime + d.late])}
        />
      }
    >
      <div className="h-[260px] w-full lg:h-auto lg:min-h-0 lg:flex-1">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={data}
            margin={{ top: 4, right: 4, bottom: 0, left: -18 }}
          >
            <CartesianGrid vertical={false} stroke={COLOR.grid} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: COLOR.grid }}
              tick={{ ...AXIS, fill: COLOR.tick }}
              interval="preserveStartEnd"
              tickFormatter={(v: string) => v.replace(/^Week of /, "")}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ ...AXIS, fill: COLOR.tick }}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-muted)" }}
              content={<ChartTooltip series={PERIOD_SERIES} />}
            />
            <Bar
              dataKey="onTime"
              stackId="s"
              fill={COLOR.success}
              maxBarSize={44}
            />
            <Bar
              dataKey="late"
              stackId="s"
              fill={COLOR.warning}
              maxBarSize={44}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Legend series={PERIOD_SERIES} />
    </Frame>
  );
}

const OUTCOME_SERIES: Series[] = [
  { key: "approved", label: "Approved", color: COLOR.success },
  { key: "pending", label: "Pending", color: COLOR.warning },
  { key: "changes", label: "Changes requested", color: COLOR.danger },
];

export function OutcomesChart({
  data,
  title,
  className,
  bare,
}: {
  data: SpaceOutcomes[];
  title: string;
  className?: string;
  bare?: boolean;
}) {
  const summary = `${title}. ${data
    .map(
      (d) =>
        `${d.space}: ${d.approved} approved, ${d.pending} pending, ${d.changes} changes requested`,
    )
    .join(". ")}.`;
  return (
    <Frame
      title={title}
      bare={bare}
      summary={summary}
      className={className}
      empty={
        data.length === 0
          ? {
              title: "Nothing to show yet",
              body: "Decisions appear here as reports are reviewed.",
            }
          : null
      }
      table={
        <DataGrid
          columns={["Space", "Approved", "Pending", "Changes", "Total"]}
          rows={data.map((d) => [
            d.space,
            d.approved,
            d.pending,
            d.changes,
            d.total,
          ])}
        />
      }
    >
      <div
        style={{ minHeight: Math.max(140, data.length * 44 + 36) }}
        className="w-full lg:min-h-0 lg:flex-1"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
            barCategoryGap={10}
          >
            <CartesianGrid horizontal={false} stroke={COLOR.grid} />
            <XAxis
              type="number"
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ ...AXIS, fill: COLOR.tick }}
            />
            <YAxis
              type="category"
              dataKey="space"
              width={104}
              tickLine={false}
              axisLine={false}
              tick={{ ...AXIS, fill: COLOR.tick }}
              tickFormatter={(v: string) => {
                const short = v.replace(/^Week of /, "");
                return short.length > 16 ? `${short.slice(0, 15)}...` : short;
              }}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-muted)" }}
              content={<ChartTooltip series={OUTCOME_SERIES} />}
            />
            <Bar
              dataKey="approved"
              stackId="o"
              fill={COLOR.success}
              maxBarSize={22}
            />
            <Bar
              dataKey="pending"
              stackId="o"
              fill={COLOR.warning}
              maxBarSize={22}
            />
            <Bar
              dataKey="changes"
              stackId="o"
              fill={COLOR.danger}
              maxBarSize={22}
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Legend series={OUTCOME_SERIES} />
    </Frame>
  );
}
