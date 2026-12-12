import {
  REPORT_STATUS,
  type ReportStatus,
  type StatusEntry,
  type StatusTone,
  SUBMISSION_STATUS,
  type SubmissionStatus,
} from "@/lib/status";
import { cn } from "@/lib/utils";

/* @info - Solid pill, white text, no icon: the word carries the meaning and the colour groups it.
   Amber is the one light fill, so it takes dark text to stay readable. */
const TONE: Record<StatusTone, string> = {
  success: "bg-[#1b7a5e] text-white",
  warning: "bg-[#ffa500] text-[#111114]",
  danger: "bg-[#f24e1e] text-white",
  neutral: "bg-[#6b6f78] text-white dark:bg-[#4a4c53]",
};

export function StatusBadge({
  entry,
  label,
  className,
}: {
  entry: StatusEntry;
  /** Overrides the shared word where a screen has a more exact one. */
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center whitespace-nowrap rounded-lg px-3 text-[13px] leading-none",
        TONE[entry.tone],
        className,
      )}
    >
      {label ?? entry.label}
    </span>
  );
}

/** What the reviewer decided. "Rejected" is shown as the product says it: changes requested. */
export function ReviewBadge({ status }: { status: ReportStatus }) {
  return (
    <StatusBadge
      entry={REPORT_STATUS[status]}
      label={status === "rejected" ? "Changes requested" : undefined}
    />
  );
}

export function SubmissionBadge({ status }: { status: SubmissionStatus }) {
  return <StatusBadge entry={SUBMISSION_STATUS[status]} />;
}
