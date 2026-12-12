"use client";

import { Geist } from "next/font/google";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { AssistantIcon } from "@/components/dashboard/rail/icons";
import type { Priority, TaskStatus } from "@/data/tasks";
import { cn } from "@/lib/utils";

/**
 * The Kanban design for Tasks, as building blocks the existing `TaskBoard` renders with.
 *
 * They hold no state and fetch nothing. Every root element passes extra props through,
 * so the board's pointer drag (`onPointerDown`), its `data-card` / `data-column`
 * attributes and its refs keep working exactly as before.
 *
 * Light and dark come from the shell's `.dark` class through `dark:` classes. No
 * borders, no shadows: columns are a soft fill, cards sit on white (light) or a lifted
 * grey (dark). Geist, Regular (400) and Light (300).
 */

export const kanbanFont = Geist({
  subsets: ["latin"],
  weight: ["300", "400"],
  display: "swap",
});

/* ------------------------------------------------------------- page frame */

export function KanbanPage({
  className,
  children,
  ...rest
}: ComponentPropsWithoutRef<"section">) {
  return (
    <section
      {...rest}
      className={cn(
        kanbanFont.className,
        "rounded-3xl bg-white p-8 text-[#111114] antialiased dark:bg-[#212226] dark:text-white",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function KanbanHeader({
  title = "Tasks",
  subtitle,
  controls,
  onNewTask,
}: {
  title?: string;
  subtitle?: ReactNode;
  /** View switch, filters: rendered left of New task. */
  controls?: ReactNode;
  onNewTask?: () => void;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
            {subtitle}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {controls}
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
  );
}

/** A pill row of options; the selected one is solid. Uses aria-pressed buttons. */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode }[];
}) {
  return (
    <div className="flex h-10 gap-0.5 rounded-xl bg-[#f6f7f9] p-[3px] text-[13px] dark:bg-[#2a2b30]">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "whitespace-nowrap rounded-[9px] px-3.5",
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

/** A soft toggle, e.g. "Overdue". */
export function FilterToggle({
  pressed,
  onChange,
  children,
}: {
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onChange(!pressed)}
      className={cn(
        "flex h-10 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-[13px]",
        pressed
          ? "bg-[#111114] text-white dark:bg-white dark:text-[#111114]"
          : "bg-[#f6f7f9] text-[#111114] hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:text-white dark:hover:bg-[#303137]",
      )}
    >
      {children}
    </button>
  );
}

/** Notices and errors inside the page, in the same soft fill as the columns. */
export function KanbanNotice({
  children,
  tone = "info",
  className,
}: {
  children: ReactNode;
  tone?: "info" | "alert";
  className?: string;
}) {
  return (
    <div
      role={tone === "alert" ? "alert" : undefined}
      className={cn(
        "rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13px] dark:bg-[#2a2b30]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- columns */

export function KanbanGrid({
  className,
  children,
  ...rest
}: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      {...rest}
      className={cn("mt-7 grid items-start gap-4 lg:grid-cols-3", className)}
    >
      {children}
    </div>
  );
}

const COLUMN_DOT: Record<TaskStatus, string> = {
  todo: "bg-[#8f9198]",
  doing: "bg-[#257de0] dark:bg-[#338ced]",
  done: "bg-[#16a34a]",
};

export function KanbanColumn({
  status,
  label,
  count,
  isOver = false,
  onAdd,
  footer,
  className,
  children,
  ...rest
}: ComponentPropsWithoutRef<"section"> & {
  status: TaskStatus;
  label: string;
  count: number;
  /** True while a dragged card is over this column. */
  isOver?: boolean;
  onAdd?: () => void;
  footer?: ReactNode;
}) {
  return (
    <section
      {...rest}
      className={cn(
        "flex flex-col gap-2.5 rounded-[18px] px-2.5 pt-2.5 pb-2 transition-colors",
        isOver
          ? "bg-[#eceef2] dark:bg-[#303137]"
          : "bg-[#f6f7f9] dark:bg-[#2a2b30]",
        className,
      )}
    >
      <h2 className="flex h-9 items-center gap-[9px] pr-1 pl-1.5 font-normal text-[14px]">
        <span className={cn("size-2 rounded-full", COLUMN_DOT[status])} />
        {label}
        <span className="grid h-5 min-w-5 place-items-center rounded-[10px] bg-white px-1.5 font-light text-[#5b5d63] text-[11.5px] tabular-nums dark:bg-[#212226] dark:text-[#a6a8ae]">
          {count}
        </span>
        <span className="flex-1" />
        {onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add task to ${label}`}
            className="grid size-[26px] place-items-center rounded-lg bg-white font-light text-[#5b5d63] text-[16px] hover:text-[#111114] dark:bg-[#212226] dark:text-[#a6a8ae] dark:hover:text-white"
          >
            +
          </button>
        ) : null}
      </h2>
      {children}
      {footer}
    </section>
  );
}

export function AddTaskRow({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 items-center justify-center rounded-xl font-light text-[#5b5d63] text-[12.5px] hover:bg-white/60 dark:text-[#a6a8ae] dark:hover:bg-white/5"
    >
      + Add task
    </button>
  );
}

/* ------------------------------------------------------------------ cards */

/* Solid badges with white text; every shade passes contrast for small text. */
const PRIORITY_STYLE: Record<Priority, string> = {
  critical: "bg-[#7f1d1d]",
  high: "bg-[#dc2626]",
  medium: "bg-[#b45309]",
  low: "bg-[#5b5d63] dark:bg-[#5f6168]",
};
const PRIORITY_TEXT: Record<Priority, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export type CardPerson = { name: string; avatarUrl?: string };

export type TaskCardProps = Omit<
  ComponentPropsWithoutRef<"article">,
  "title"
> & {
  title: string;
  priority: Priority;
  /** The Space, or another short context line, top left. */
  context?: string | null;
  description?: string | null;
  /** Steps done, for a task with a checklist. */
  progress?: { done: number; total: number } | null;
  people?: CardPerson[];
  comments?: number;
  /** "Due Fri 12 Dec", or "Completed 6 Dec" on a done card. */
  dateLabel: string;
  /** Due within two days: a small yellow dot and darker text. */
  dueSoon?: boolean;
  overdue?: boolean;
  done?: boolean;
  /** While being dragged. */
  lifted?: boolean;
  /** The card can be dragged: shows the grab cursor. */
  movable?: boolean;
  /** Extra controls under the footer, e.g. the board's Move menu. */
  extra?: ReactNode;
};

export function TaskCard({
  title,
  priority,
  context,
  description,
  progress,
  people = [],
  comments = 0,
  dateLabel,
  dueSoon = false,
  overdue = false,
  done = false,
  lifted = false,
  movable = false,
  extra,
  className,
  ...rest
}: TaskCardProps) {
  return (
    <article
      {...rest}
      className={cn(
        "rounded-[14px] bg-white px-3.5 pt-3.5 pb-[13px] transition-opacity dark:bg-[#34363c]",
        movable && "cursor-grab select-none active:cursor-grabbing",
        lifted && "opacity-60",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[#6f7177] text-[11.5px] tracking-[0.02em] dark:text-[#8f9198]">
          {context ?? ""}
        </span>
        <span
          className={cn(
            "inline-flex h-5 shrink-0 items-center rounded-md px-[7px] text-[11px] text-white",
            PRIORITY_STYLE[priority],
          )}
        >
          {PRIORITY_TEXT[priority]}
        </span>
      </div>

      <p
        className={cn(
          "mt-2.5 text-[14px] leading-[1.35]",
          done && "text-[#5b5d63] dark:text-[#a6a8ae]",
        )}
      >
        {title}
      </p>

      {description ? (
        <p className="mt-[5px] font-light text-[#5b5d63] text-[12.5px] leading-[1.45] dark:text-[#a6a8ae]">
          {description}
        </p>
      ) : null}

      {progress && progress.total > 0 ? (
        <div className="mt-3 flex items-center gap-2.5">
          <div
            className="flex flex-1 gap-0.5"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            aria-label={`${progress.done} of ${progress.total} steps done`}
          >
            {Array.from({ length: progress.total }, (_, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length segment row
                key={i}
                className={cn(
                  "h-[5px] flex-1 rounded-sm",
                  i < progress.done
                    ? "bg-[#257de0] dark:bg-[#338ced]"
                    : "bg-[#e3e5ea] dark:bg-[#45474e]",
                )}
              />
            ))}
          </div>
          <span className="text-[#5b5d63] text-[11.5px] tabular-nums dark:text-[#a6a8ae]">
            {progress.done}/{progress.total}
          </span>
        </div>
      ) : null}

      <div className="mt-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {people.length ? <AvatarStack people={people} /> : null}
          {comments > 0 ? (
            <span className="flex items-center gap-1 text-[#6f7177] text-[12px] dark:text-[#8f9198]">
              <AssistantIcon className="size-3.5" />
              {comments}
              <span className="sr-only">comments</span>
            </span>
          ) : null}
        </div>
        <DateLabel
          label={dateLabel}
          soon={dueSoon}
          overdue={overdue}
          done={done}
        />
      </div>

      {extra}
    </article>
  );
}

function DateLabel({
  label,
  soon,
  overdue,
  done,
}: {
  label: string;
  soon: boolean;
  overdue: boolean;
  done: boolean;
}) {
  if (overdue && !done) {
    return (
      <span className="flex items-center gap-1.5 whitespace-nowrap text-[#dc2626] text-[12px] dark:text-[#f87171]">
        <span className="size-1.5 rounded-full bg-current" />
        {label} · overdue
      </span>
    );
  }
  if (soon && !done) {
    return (
      <span className="flex items-center gap-1.5 whitespace-nowrap text-[12px]">
        <span className="size-1.5 rounded-full bg-[#f2a600]" />
        {label}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "whitespace-nowrap font-light text-[12px]",
        done
          ? "text-[#6f7177] dark:text-[#8f9198]"
          : "text-[#5b5d63] dark:text-[#a6a8ae]",
      )}
    >
      {label}
    </span>
  );
}

const TINTS = [
  "bg-[#dbe9fb] dark:bg-[#23364d]",
  "bg-[#fde3d6] dark:bg-[#4a2a1c]",
  "bg-[#d2f1e8] dark:bg-[#14382f]",
  "bg-[#fdf0cc] dark:bg-[#3f2f0a]",
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/** Up to three overlapping avatars, then +N. The ring is the card colour, not a border. */
export function AvatarStack({
  people,
  max = 3,
}: {
  people: CardPerson[];
  max?: number;
}) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span className="flex">
      <span className="sr-only">{people.map((p) => p.name).join(", ")}</span>
      {shown.map((person, i) => (
        <span
          key={person.name}
          title={person.name}
          style={{ zIndex: max - i }}
          className={cn(
            "relative flex rounded-full ring-2 ring-white dark:ring-[#34363c]",
            i > 0 && "-ml-1.5",
          )}
        >
          {person.avatarUrl ? (
            // biome-ignore lint/performance/noImgElement: user-uploaded avatar, any origin
            <img
              src={person.avatarUrl}
              alt=""
              className="size-[26px] rounded-full object-cover"
            />
          ) : (
            <span
              className={cn(
                "grid size-[26px] place-items-center rounded-full text-[10px]",
                TINTS[i % TINTS.length],
              )}
            >
              {initials(person.name)}
            </span>
          )}
        </span>
      ))}
      {rest > 0 ? (
        <span className="relative -ml-1.5 grid size-[26px] place-items-center rounded-full bg-[#f6f7f9] text-[#5b5d63] text-[10px] ring-2 ring-white dark:bg-[#2a2b30] dark:text-[#a6a8ae] dark:ring-[#34363c]">
          +{rest}
        </span>
      ) : null}
    </span>
  );
}

/* ---------------------------------------------------------------- helpers */

/** "Due Fri 12 Dec" from a YYYY-MM-DD date, read as a calendar day (no timezone shift). */
export function dueLabel(dueAt: string): string {
  const [y, m, d] = dueAt.split("-").map(Number);
  const date = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  const text = date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return `Due ${text.replace(",", "")}`;
}

/** Due today, tomorrow or the day after, by calendar day. */
export function isDueSoon(dueAt: string, today: string): boolean {
  const days =
    (Date.parse(`${dueAt}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
    86_400_000;
  return days >= 0 && days <= 2;
}
