"use client";

import {
  CheckmarkCircle02Icon,
  Comment01Icon,
  Notification01Icon,
  Shield01Icon,
  Task01Icon,
  UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import { SpacePanel } from "@/components/people/space-screen";
import { SegmentedControl } from "@/components/tasks/kanban/kanban";
import { Button } from "@/components/ui/button";
import {
  FIXED_CATEGORIES,
  type Notification,
  type NotificationCategory,
  notificationsApi,
  unreadCount,
} from "@/lib/notifications";
import { type NotificationSwitch, settingsApi } from "@/lib/settings";
import { cn } from "@/lib/utils";

const KIND_ICON = {
  decision: CheckmarkCircle02Icon,
  comment: Comment01Icon,
  task: Task01Icon,
  invitation: UserAdd01Icon,
  security: Shield01Icon,
} as const;

/* @info - Solid container, white icon, one colour per kind. */
const KIND_TONE: Record<Notification["kind"], string> = {
  decision: "bg-[#16a34a] text-white",
  comment: "bg-[#5558f0] text-white",
  task: "bg-[#e08a00] text-white",
  invitation: "bg-[#7c4dd8] text-white",
  security: "bg-[#d42a2f] text-white",
};

/** The bell's page. A count, never a dot: a dot cannot tell one from nine. */
export function NotificationsScreen() {
  const { membership, workspace } = useShell();
  const [items, setItems] = useState<Notification[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    let alive = true;
    void retry;
    void membership.id;
    setFailure(null);
    setLoaded(false);
    void notificationsApi.list().then((result) => {
      if (!alive) return;
      if (result.ok) setItems(result.data);
      else setFailure(result.message);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [membership.id, retry]);

  /** @info - A row turns read only after the server said so, so a reload never disagrees. */
  const markRead = async (id: string) => {
    const result = await notificationsApi.markRead(id);
    if (result.ok) {
      setItems((current) =>
        current.map((row) => (row.id === id ? { ...row, read: true } : row)),
      );
    }
  };

  const markAll = async () => {
    const result = await notificationsApi.markAllRead();
    if (result.ok) {
      setItems((current) => current.map((item) => ({ ...item, read: true })));
    } else {
      setFailure(result.message);
    }
  };

  const unread = unreadCount(items);
  const shown =
    filter === "unread" ? items.filter((item) => !item.read) : items;

  const days = useMemo(() => {
    const map = new Map<string, Notification[]>();
    for (const item of shown) {
      const day = new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "short",
        timeZone: workspace.timeZone,
      }).format(new Date(item.at));
      map.set(day, [...(map.get(day) ?? []), item]);
    }
    return [...map.entries()];
  }, [shown, workspace.timeZone]);

  const timeOf = (iso: string) =>
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: workspace.timeZone,
    }).format(new Date(iso));

  return (
    <SpacePanel fit>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
            Notifications
          </h1>
          <p className="mt-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
            {unread === 0 ? "Everything is read." : `${unread} unread`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/settings/notifications"
            className="flex h-10 items-center rounded-xl bg-[#f6f7f9] px-3.5 text-[13px] hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:hover:bg-[#303137]"
          >
            Preferences
          </Link>
          <Button
            variant="blue"
            onClick={() => void markAll()}
            disabled={unread === 0}
            className="h-10 gap-2 px-3.5 text-[13.5px]"
          >
            <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4" />
            Mark all read
          </Button>
        </div>
      </header>

      <div className="mt-6 flex">
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "unread", label: `Unread ${unread}` },
          ]}
        />
      </div>

      {failure ? (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13px] text-destructive dark:bg-[#2a2b30]"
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
      ) : null}

      {/* @info - Only this area scrolls, so the panel stays level with the sidebar. */}
      <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
        {!loaded ? (
          <div className="h-24 animate-pulse rounded-2xl bg-ink/[0.05]" />
        ) : shown.length === 0 && !failure ? (
          <div className="grid place-items-center rounded-2xl bg-[#f6f7f9] px-4 py-14 text-center dark:bg-[#2a2b30]">
            <HugeiconsIcon
              icon={Notification01Icon}
              className="size-7 text-ink/40"
            />
            <p className="mt-3 text-[15px]">
              {filter === "unread" ? "No unread notifications" : "All quiet"}
            </p>
            <p className="mt-1 font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
              {filter === "unread"
                ? "Everything you have received has been read."
                : "Nothing has reached you yet."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {days.map(([day, rows]) => (
              <section key={day}>
                <h2 className="px-1 font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
                  {day}
                </h2>
                <ul className="mt-2 flex list-none flex-col gap-2 p-0">
                  {rows.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => void markRead(item.id)}
                        className={cn(
                          "flex items-start gap-3.5 rounded-2xl px-[18px] py-3.5",
                          item.read
                            ? "bg-[#f6f7f9] hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:hover:bg-[#303137]"
                            : "bg-[#eef0fd] hover:bg-[#e4e6fb] dark:bg-[#2b2d44] dark:hover:bg-[#33355a]",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-xl",
                            KIND_TONE[item.kind],
                          )}
                        >
                          <HugeiconsIcon
                            icon={KIND_ICON[item.kind]}
                            className="size-[18px]"
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px]">{item.title}</p>
                          <p className="mt-0.5 font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
                            {item.body}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 pt-0.5">
                          <span className="font-light text-[#6f7177] text-[12px] tabular-nums dark:text-[#8f9198]">
                            {timeOf(item.at)}
                          </span>
                          {item.read ? null : (
                            <span
                              className="size-2 rounded-full bg-[#5558f0]"
                              role="img"
                              aria-label="Unread"
                            />
                          )}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </SpacePanel>
  );
}

const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  decisions: "Decisions",
  comments: "Comments",
  tasks: "Tasks",
  summaries: "Weekly summaries",
  invitations: "Invitations",
  security: "Security",
};

const DEFAULT_SWITCHES: Record<string, boolean> = {
  decisions: true,
  comments: true,
  tasks: true,
  summaries: false,
};

const isSwitch = (
  category: NotificationCategory,
): category is NotificationSwitch => category in DEFAULT_SWITCHES;

/** Preferences: the two fixed categories have no switch, because they cannot be off. */
export function NotificationPreferences() {
  const { user } = useShell();
  const [enabled, setEnabled] =
    useState<Record<string, boolean>>(DEFAULT_SWITCHES);
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "ready" }
    | { kind: "failed"; message: string }
  >({ kind: "loading" });
  const [problem, setProblem] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    void tick;
    setState({ kind: "loading" });
    void settingsApi.categories().then((result) => {
      if (!alive) return;
      if (!result.ok) {
        setState({ kind: "failed", message: result.message });
        return;
      }
      setEnabled({ ...DEFAULT_SWITCHES, ...result.data });
      setState({ kind: "ready" });
    });
    return () => {
      alive = false;
    };
  }, [tick]);

  /** @info - The switch moves only after the server stored it, so a reload never disagrees with the screen. */
  const toggle = async (category: NotificationCategory) => {
    if (!isSwitch(category)) return;
    const next = !enabled[category];
    setProblem(null);
    const result = await settingsApi.saveCategories({ [category]: next });
    if (!result.ok) {
      setProblem(result.message);
      return;
    }
    setEnabled({ ...DEFAULT_SWITCHES, ...result.data });
  };

  return (
    <SpacePanel>
      <header>
        <Link
          href="/dashboard/settings"
          className="font-light text-[#5b5d63] text-[13px] hover:underline dark:text-[#a6a8ae]"
        >
          Settings
        </Link>
        <h1 className="mt-1 text-[34px] leading-[1.1] tracking-[-0.02em]">
          Notification preferences
        </h1>
        <p className="mt-2 max-w-[640px] font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
          These follow {user.name.split(" ")[0]} across every Workspace.
          Invitations and security notices are always on.
        </p>
      </header>

      {state.kind === "failed" ? (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13px] text-destructive dark:bg-[#2a2b30]"
        >
          {state.message}{" "}
          <button
            type="button"
            onClick={() => setTick((n) => n + 1)}
            className="underline"
          >
            Try again
          </button>
        </p>
      ) : null}
      {problem ? (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13px] text-destructive dark:bg-[#2a2b30]"
        >
          {problem}
        </p>
      ) : null}

      <ul className="mt-7 flex max-w-[720px] list-none flex-col gap-2 p-0">
        {(Object.keys(CATEGORY_LABEL) as NotificationCategory[]).map(
          (category) => {
            const fixed = FIXED_CATEGORIES.includes(category);
            const on = fixed || enabled[category];
            return (
              <li
                key={category}
                className="flex min-h-14 items-center justify-between gap-4 rounded-2xl bg-[#f6f7f9] px-[18px] py-3 dark:bg-[#2a2b30]"
              >
                <div className="min-w-0">
                  <p className="text-[14px]">{CATEGORY_LABEL[category]}</p>
                  {fixed ? (
                    <p className="font-light text-[#5b5d63] text-[12.5px] dark:text-[#a6a8ae]">
                      Cannot be switched off.
                    </p>
                  ) : null}
                </div>
                {/* @info - The knob needs left-0: without it the absolute knob starts from its static position and slides out of the track. */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${CATEGORY_LABEL[category]} notifications`}
                  disabled={fixed || state.kind !== "ready"}
                  onClick={() => void toggle(category)}
                  className={cn(
                    "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed",
                    on ? "bg-[#5558f0]" : "bg-[#c9ccd3] dark:bg-[#4a4c53]",
                    fixed && "opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 left-0 size-5 rounded-full bg-white shadow-sm transition-transform",
                      on ? "translate-x-[22px]" : "translate-x-0.5",
                    )}
                  />
                </button>
              </li>
            );
          },
        )}
      </ul>
    </SpacePanel>
  );
}
