"use client";

import { Geist } from "next/font/google";
import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

/**
 * The floating header: a rounded bar above the page content.
 *
 * Left: back and forward (and, below lg, the Menu button that opens the drawer).
 * Centre: where you are, as "Workspace / Page".
 * Right: for Staff and Heads of Space, their own report's progress and Continue report;
 * otherwise the page's action slot (empty for an admin on the overview, so it reads plain).
 *
 * Light and dark come from the shell's `.dark` class through `dark:` classes. No border,
 * no shadow. Geist, Regular (400) and Light (300).
 */

const geist = Geist({
  subsets: ["latin"],
  weight: ["300", "400"],
  display: "swap",
});

/* Chevrons from SVG Repo, "Monochrome General Icons" (left-arrow 541283,
 * right-arrow 541287), SVG Repo License. */
const LEFT =
  "M466.752 516.736l180.992-181.056a42.688 42.688 0 1 0-60.288-60.288l-211.2 211.2a42.688 42.688 0 0 0 0 60.288l211.2 211.2a42.688 42.688 0 1 0 60.288-60.288L466.752 516.736z";
const RIGHT =
  "M557.248 516.736L376.32 335.68a42.688 42.688 0 1 1 60.288-60.288l211.2 211.2c16.64 16.64 16.64 43.648 0 60.288l-211.2 211.2a42.688 42.688 0 1 1-60.288-60.288l180.992-181.056z";

export type ReportProgress = {
  /** For example "Report due in 3 days". Says nothing about weekly: cycles are custom. */
  dueLabel: string;
  done: number;
  total: number;
  /** Where Continue report goes, for example the draft's edit page. */
  href: string;
};

export type FloatingHeaderProps = {
  workspaceName: string;
  pageLabel: string;
  onBack?: () => void;
  onForward?: () => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
  /** Below lg the rail is hidden; this opens the drawer instead. */
  onOpenMenu?: () => void;
  /** Staff and Heads of Space: their report in progress. Hidden when absent. */
  report?: ReportProgress | null;
  /** Extra content for the right side, e.g. the page's action slot. */
  actions?: ReactNode;
  /** A ref for the element pages portal their single action into. */
  actionSlotRef?: Ref<HTMLDivElement>;
  /** Hides the page's action when Continue report already says it, so one button shows, not two. */
  hideActionSlot?: boolean;
  className?: string;
};

export function FloatingHeader({
  workspaceName,
  pageLabel,
  onBack,
  onForward,
  canGoBack = true,
  canGoForward = false,
  onOpenMenu,
  report,
  actions,
  actionSlotRef,
  hideActionSlot,
  className,
}: FloatingHeaderProps) {
  return (
    <header
      className={cn(
        geist.className,
        "@container flex h-14 items-center rounded-2xl bg-white px-3.5 text-[#111114] antialiased dark:bg-[#212226] dark:text-white",
        className,
      )}
    >
      {/* Equal-width sides keep the breadcrumb exactly centred. */}
      <div className="flex min-w-0 flex-1 basis-0 items-center">
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation"
            className="mr-1 grid size-8 place-items-center rounded-[9px] hover:bg-[#f3f4f8] lg:hidden dark:hover:bg-[#2d2e34]"
          >
            <span className="flex w-4 flex-col gap-[3px]" aria-hidden="true">
              <span className="h-[1.5px] rounded bg-current" />
              <span className="h-[1.5px] rounded bg-current" />
              <span className="h-[1.5px] rounded bg-current" />
            </span>
          </button>
        )}
        <NavButton
          label="Back"
          path={LEFT}
          enabled={canGoBack}
          onClick={onBack}
        />
        <NavButton
          label="Forward"
          path={RIGHT}
          enabled={canGoForward}
          onClick={onForward}
        />
      </div>

      <nav aria-label="Breadcrumb" className="min-w-0 shrink">
        <ol className="m-0 flex list-none items-center gap-2 whitespace-nowrap p-0 text-[13.5px]">
          <li className="hidden truncate font-light text-[#6f7177] sm:block dark:text-[#8f9198]">
            {workspaceName}
          </li>
          <li
            aria-hidden="true"
            className="hidden text-[#6f7177] sm:block dark:text-[#8f9198]"
          >
            /
          </li>
          <li aria-current="page" className="truncate">
            {pageLabel}
          </li>
        </ol>
      </nav>

      <div className="flex min-w-0 flex-1 basis-0 items-center justify-end gap-3">
        {report && <ReportPulse report={report} />}
        {actions}
        <div
          ref={actionSlotRef}
          className={cn(
            "flex items-center gap-2 empty:hidden",
            hideActionSlot && "hidden",
          )}
        />
      </div>
    </header>
  );
}

function NavButton({
  label,
  path,
  enabled,
  onClick,
}: {
  label: string;
  path: string;
  enabled: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={!enabled}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-[9px] transition-colors",
        enabled
          ? "text-[#111114] hover:bg-[#f3f4f8] dark:text-white dark:hover:bg-[#2d2e34]"
          : "cursor-default text-[#6f7177] opacity-60 dark:text-[#8f9198]",
      )}
    >
      <svg
        viewBox="0 0 1024 1024"
        className="size-6"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </button>
  );
}

function ReportPulse({ report }: { report: ReportProgress }) {
  const segments = Array.from(
    { length: report.total },
    (_, i) => i < report.done,
  );
  return (
    <>
      <div className="hidden flex-col items-end gap-1.5 @min-[800px]:flex">
        <div
          className="flex gap-[3px]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={report.total}
          aria-valuenow={report.done}
          aria-label={`${report.done} of ${report.total} sections written`}
        >
          {segments.map((filled, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length segment row
              key={i}
              className={cn(
                "h-1.5 w-[22px] rounded-[3px]",
                filled ? "bg-[#ff6b2c]" : "bg-[#e6e7ea] dark:bg-[#34363b]",
              )}
            />
          ))}
        </div>
        <div className="whitespace-nowrap font-light text-[#6f7177] text-[11px] dark:text-[#8f9198]">
          <span className="font-normal text-[#111114] dark:text-white">
            {report.dueLabel}
          </span>{" "}
          · {report.done} of {report.total} sections
        </div>
      </div>
      <Link
        href={report.href}
        className="flex h-[34px] items-center whitespace-nowrap rounded-[10px] bg-[#111114] px-3.5 text-[13px] text-white hover:bg-black dark:bg-white dark:text-[#111114] dark:hover:bg-[#f1f2f5]"
      >
        Continue report
      </Link>
    </>
  );
}
