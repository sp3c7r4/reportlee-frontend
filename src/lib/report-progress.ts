import type { ReportProgress } from "../components/dashboard/header/floating-header.tsx";
import { htmlToText } from "./report-draft.ts";

const DAY = 86_400_000;

/**
 * The header's "Continue report" state, from the viewer's open draft and the period's deadline.
 * Null when there is no draft: nothing is invented, and the page's own Submit report shows instead.
 * The wording says nothing about weeks, because each Workspace sets its own cycle.
 */
export function reportProgressFor(input: {
  draft: { accomplishments: string; challenges: string; plans: string } | null;
  period: { dueAt: string };
  now: string;
}): ReportProgress | null {
  if (input.draft === null) return null;
  const sections = [
    input.draft.accomplishments,
    input.draft.challenges,
    input.draft.plans,
  ];
  const left = Date.parse(input.period.dueAt) - Date.parse(input.now);
  const days = Math.ceil(left / DAY);
  const dueLabel =
    left < 0
      ? "Report overdue"
      : left < DAY &&
          days <= 1 &&
          new Date(input.now).getUTCDate() ===
            new Date(input.period.dueAt).getUTCDate()
        ? "Report due today"
        : `Report due in ${days} ${days === 1 ? "day" : "days"}`;
  return {
    dueLabel,
    done: sections.filter((html) => htmlToText(html) !== "").length,
    total: sections.length,
    href: "/dashboard/reports/new",
  };
}
