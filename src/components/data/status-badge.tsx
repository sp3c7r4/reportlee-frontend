import {
  Alert02Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  FileEditIcon,
  MinusSignIcon,
  SentIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  REPORT_STATUS,
  type ReportStatus,
  type StatusEntry,
  type StatusIcon,
  type StatusTone,
  SUBMISSION_STATUS,
  type SubmissionStatus,
} from "@/lib/status";
import { cn } from "@/lib/utils";

/* @info - The icon is half the signal: every badge pairs a tint with a shape, so colour is never
   the only way to tell Approved from Pending. */
const ICON: Record<StatusIcon, typeof Clock01Icon> = {
  clock: Clock01Icon,
  check: CheckmarkCircle02Icon,
  cancel: Cancel01Icon,
  "file-edit": FileEditIcon,
  sent: SentIcon,
  alert: Alert02Icon,
  minus: MinusSignIcon,
};

const TONE: Record<StatusTone, string> = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  neutral: "bg-ink/[0.06] text-ink/65",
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
        "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-md px-2 font-medium text-[12px] leading-none",
        TONE[entry.tone],
        className,
      )}
    >
      <HugeiconsIcon
        icon={ICON[entry.icon]}
        strokeWidth={2}
        className="size-3.5 shrink-0"
      />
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
