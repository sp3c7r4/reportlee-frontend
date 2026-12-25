"use client";

import { Geist } from "next/font/google";
import { type ReactNode, useState } from "react";
import {
  MembersIcon,
  RecordIcon,
  ReviewIcon,
  TasksIcon,
} from "@/components/dashboard/rail/icons";
import { cn } from "@/lib/utils";
import type { AdminOverviewData } from "./overview-data";
import { ReportStatusDonut } from "./report-status-donut";
import { ReportsBarChart } from "./reports-bar-chart";

/**
 * The Admin overview: a floating panel with the greeting, two actions, four stat
 * cards, the reports bar chart and the report status donut.
 *
 * Light and dark come from the shell's `.dark` class through Tailwind `dark:` classes.
 * No borders and no shadows: cards sit on a slightly darker fill than the panel.
 * Geist, Regular (400) for primary text and Light (300) for secondary text.
 */

const geist = Geist({
  subsets: ["latin"],
  weight: ["300", "400"],
  display: "swap",
});

type Range = "week" | "day";

export function AdminOverview({
  data,
  onExport,
  onNewTask,
  className,
}: {
  data: AdminOverviewData;
  onExport?: () => void;
  onNewTask?: () => void;
  className?: string;
}) {
  const [range, setRange] = useState<Range>("week");
  const outstanding = Math.max(0, data.expected - data.submitted);
  const bars = data.bars[range];

  return (
    <section
      aria-label="Dashboard"
      className={cn(
        geist.className,
        "rounded-3xl bg-white p-8 text-[#111114] antialiased dark:bg-[#212226] dark:text-white",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
            <span className="font-light">Hello, </span>
            <span>{data.firstName}</span>
          </h1>
          <p className="mt-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
            Cycle closes{" "}
            <span className="font-normal text-[#111114] dark:text-white">
              {data.closesAt}
            </span>
            {" · "}
            <span className="font-normal text-[#111114] dark:text-white">
              {outstanding} {outstanding === 1 ? "report" : "reports"}
            </span>{" "}
            still out
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* @info - A button only shows when something can answer it: the app has no export and no
              new-task flow yet, and a button that does nothing is worse than none. */}
          {onExport ? (
            <button
              type="button"
              onClick={onExport}
              className="flex h-10 items-center rounded-xl bg-[#f1f2f5] px-4 text-[13.5px] hover:bg-[#e9ebef] dark:bg-[#2a2b30] dark:hover:bg-[#303137]"
            >
              Export
            </button>
          ) : null}
          {onNewTask ? (
            <button
              type="button"
              onClick={onNewTask}
              className="flex h-10 items-center gap-2 rounded-xl bg-[#111114] pr-4 pl-3.5 text-[13.5px] text-white hover:bg-black dark:bg-white dark:text-[#111114] dark:hover:bg-[#f1f2f5]"
            >
              <span className="font-light text-[18px] leading-none">+</span>
              New task
            </button>
          ) : null}
        </div>
      </header>

      <div
        className={cn(
          "mt-7 grid grid-cols-2 gap-4",
          data.activeMembers === null ? "lg:grid-cols-3" : "lg:grid-cols-4",
        )}
      >
        <StatCard
          icon={<TasksIcon className="size-5" />}
          tone="orange"
          value={
            <>
              {data.submitted}
              <span className="text-[18px] opacity-45"> / {data.expected}</span>
            </>
          }
          label="Reports in this cycle"
        />
        <StatCard
          icon={<ReviewIcon className="size-5" />}
          tone="amber"
          value={data.awaitingReview}
          label="Awaiting review"
        />
        <StatCard
          icon={<RecordIcon className="size-5" />}
          tone="green"
          value={data.onTimeRate === null ? "None" : `${data.onTimeRate}%`}
          label="Submitted on time"
        />
        {data.activeMembers === null ? null : (
          <StatCard
            icon={<MembersIcon className="size-5" />}
            tone="violet"
            value={data.activeMembers}
            label="Active members"
          />
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHead
            title="Reports submitted"
            subtitle={
              range === "week"
                ? `Per reporting cycle, out of ${data.expected} expected`
                : "Per day, this cycle and last"
            }
          >
            <Segmented
              value={range}
              onChange={setRange}
              options={[
                { value: "week", label: "Week" },
                { value: "day", label: "Day" },
              ]}
            />
            <span className="flex h-7 items-center whitespace-nowrap rounded-lg bg-white px-[11px] text-[#5b5d63] text-[12px] dark:bg-[#212226] dark:text-[#a6a8ae]">
              Last {bars.length} {range === "week" ? "cycles" : "days"}
            </span>
          </CardHead>
          <div className="mt-[18px]">
            <ReportsBarChart
              bars={bars}
              expected={range === "week" ? data.expected : undefined}
            />
          </div>
        </Card>

        <Card>
          <CardHead title="Report status" subtitle="This cycle" />
          <div className="mt-3.5">
            <ReportStatusDonut
              slices={data.status}
              submitted={data.submitted}
              expected={data.expected}
            />
          </div>
        </Card>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- pieces */

const TONES = {
  orange:
    "bg-[rgba(255,107,44,.12)] text-[#ff6b2c] dark:bg-[rgba(255,107,44,.18)]",
  amber: "bg-[rgba(245,180,0,.14)] text-[#d99a00] dark:bg-[rgba(245,180,0,.2)]",
  green:
    "bg-[rgba(22,163,74,.12)] text-[#16a34a] dark:bg-[rgba(22,163,74,.18)]",
  violet:
    "bg-[rgba(124,92,255,.12)] text-[#7c5cff] dark:bg-[rgba(124,92,255,.18)]",
} as const;

function StatCard({
  icon,
  tone,
  value,
  label,
}: {
  icon: ReactNode;
  tone: keyof typeof TONES;
  value: ReactNode;
  label: string;
}) {
  return (
    <div className="flex flex-col rounded-2xl bg-[#f6f7f9] px-[18px] pt-4 pb-[18px] dark:bg-[#2a2b30]">
      <div className="flex items-start justify-between">
        <span
          className={cn(
            "grid size-10 place-items-center rounded-[11px]",
            TONES[tone],
          )}
        >
          {icon}
        </span>
        <MoreButton label={`More for ${label}`} />
      </div>
      <div className="mt-[22px] text-[28px] leading-none tracking-[-0.02em]">
        {value}
      </div>
      <div className="mt-2 font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
        {label}
      </div>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl bg-[#f6f7f9] px-[18px] pt-[18px] pb-3.5 dark:bg-[#2a2b30]">
      {children}
    </div>
  );
}

function CardHead({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px]">{title}</h2>
        <p className="mt-1 font-light text-[#5b5d63] text-[12.5px] dark:text-[#a6a8ae]">
          {subtitle}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {children}
        <span className="w-1.5" />
        <MoreButton label={`More for ${title}`} />
      </div>
    </div>
  );
}

function MoreButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="mt-0.5 rounded-md px-1 text-[14px] text-[#6f7177] leading-none tracking-[1px] hover:text-[#111114] dark:text-[#8f9198] dark:hover:text-white"
    >
      •••
    </button>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="flex h-7 gap-0.5 rounded-lg bg-white p-0.5 text-[12px] dark:bg-[#212226]">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md px-[11px]",
              on
                ? "bg-[#111114] text-white dark:bg-white dark:text-[#111114]"
                : "text-[#5b5d63] hover:text-[#111114] dark:text-[#a6a8ae] dark:hover:text-white",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
