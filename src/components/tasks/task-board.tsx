"use client";

import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import { SpacePanel } from "@/components/people/space-screen";
import {
  dueLabel,
  FilterToggle,
  isDueSoon,
  KanbanColumn,
  KanbanGrid,
  KanbanHeader,
  KanbanNotice,
  SegmentedControl,
  TaskCard,
} from "@/components/tasks/kanban/kanban";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { RosterMember } from "@/data/members";
import type { Priority, Task, TaskStatus } from "@/data/tasks";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { members, toRosterMember } from "@/lib/members";
import {
  assigneeOptions,
  assigneeProblem,
  DONE_DAYS,
  effectiveView,
  inDoneWindow,
  moveTask,
  type NewTaskInput,
  newTaskProblems,
  overdue,
  PRIORITY_LABEL,
  priorityOf,
  sortByPriority,
  type TaskViewer,
  tasksApi,
  VIEW_LABEL,
  type View,
  viewsFor,
  visibleTasks,
} from "@/lib/tasks";

/* @info - One move function serves the menu and the completion dialog, so a card
   cannot behave differently depending on how it was moved. */

const COLUMNS: Array<[TaskStatus, string]> = [
  ["todo", "To do"],
  ["doing", "Doing"],
  ["done", "Done"],
];

export function TaskBoard() {
  const { membership, workspace } = useShell();
  // Stable identity: a fresh object every render would re-run the effect below forever.
  const viewer: TaskViewer = useMemo(
    () => ({
      membershipId: membership.id,
      role: membership.role,
      space: membership.space,
    }),
    [membership.id, membership.role, membership.space],
  );

  const [tasks, setTasks] = useState<Task[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const now = useMemo(() => new Date().toISOString(), []);
  const [view, setView] = useState<View>(() => viewsFor(viewer)[0] ?? "mine");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [showOlder, setShowOlder] = useState(false);
  const [moving, setMoving] = useState<{
    task: Task;
    status: TaskStatus;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);
  const [settling, setSettling] = useState<string | null>(null);
  const board = useRef<HTMLDivElement>(null);

  /* @info - Motion is GSAP only, and only when the person allows it. Drag itself is
     native: a pointer lift that refuses to move is worse than no drag at all. */
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        if (!settling) return;
        const card = board.current?.querySelector<HTMLElement>(
          `[data-card="${settling}"]`,
        );
        if (!card) return;
        gsap.fromTo(
          card,
          { y: -10, opacity: 0.55, scale: 0.99 },
          { y: 0, opacity: 1, scale: 1, duration: 0.32, ease: "power2.out" },
        );
      });
      return () => mm.revert();
    },
    { dependencies: [settling], scope: board },
  );

  useEffect(() => {
    setView((current) => effectiveView(viewer, current));
  }, [viewer]);

  /* @info - The server decides which rows a view holds. A change of view, or a write,
     re-reads, so the board never shows a guess. */
  useEffect(() => {
    let live = true;
    setLoaded(false);
    void refresh;
    tasksApi.list(workspace.id, effectiveView(viewer, view)).then((result) => {
      if (!live) return;
      if (result.ok) {
        setTasks(result.data);
        setLoadError(null);
      } else {
        setLoadError(result.message);
      }
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, [workspace.id, viewer, view, refresh]);

  useEffect(() => {
    let live = true;
    members.listMembers(workspace.id).then((result) => {
      if (live && result.ok) setRoster(result.data.map(toRosterMember));
    });
    return () => {
      live = false;
    };
  }, [workspace.id]);

  /**
   * Pointer drag, not native HTML5 drag: the native path silently refuses in some
   * browsers and gives no way to tell a person why. Touch is excluded on purpose, so a
   * finger scrolls the page and the Move to menu is the phone's way to move a card.
   */
  const startDrag = (event: React.PointerEvent<HTMLElement>, task: Task) => {
    if (!canMove(task)) return;
    if (event.pointerType === "touch") return;
    event.preventDefault();

    const card = event.currentTarget;
    const origin = { x: event.clientX, y: event.clientY };
    let target: TaskStatus | null = null;
    const follow = gsap.quickTo(card, "x", {
      duration: 0.12,
      ease: "power2.out",
    });
    const followY = gsap.quickTo(card, "y", {
      duration: 0.12,
      ease: "power2.out",
    });

    setDragging(task.id);
    // The card sits under the cursor while it moves, so it must not answer the hit
    // test, or the column it came from is the only one ever found.
    gsap.set(card, {
      zIndex: 40,
      scale: 1.02,
      rotate: 1.2,
      pointerEvents: "none",
    });
    card.style.cursor = "grabbing";
    // Window listeners, so the card keeps following even when the pointer leaves it.
    try {
      card.setPointerCapture(event.pointerId);
    } catch {
      /* capture is a nicety, not the mechanism */
    }

    const move = (next: PointerEvent) => {
      follow(next.clientX - origin.x);
      followY(next.clientY - origin.y);
      const under = document
        .elementFromPoint(next.clientX, next.clientY)
        ?.closest<HTMLElement>("[data-column]");
      const column = (under?.dataset.column as TaskStatus | undefined) ?? null;
      // Its own column is not a target: highlighting it reads as a refusal.
      const nextTarget = column && column !== task.status ? column : null;
      target = nextTarget;
      setOverColumn(nextTarget);
    };

    const end = (next: PointerEvent) => {
      try {
        card.releasePointerCapture(event.pointerId);
      } catch {
        /* already released */
      }
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      card.style.cursor = "";
      setOverColumn(null);
      setDragging(null);
      gsap.to(card, {
        x: 0,
        y: 0,
        scale: 1,
        rotate: 0,
        zIndex: 0,
        pointerEvents: "auto",
        duration: 0.22,
        ease: "power2.out",
      });

      const landed = target;
      if (!landed || landed === task.status) return;
      if (landed === "done") {
        setMoving({ task, status: landed });
        return;
      }
      apply(task, landed);
      setSettling(task.id);
      void next;
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const rows = useMemo(
    () =>
      visibleTasks({
        tasks,
        roster,
        viewer,
        view: "all",
        filter: { overdue: overdueOnly },
        now,
      }),
    [tasks, roster, viewer, overdueOnly, now],
  );

  /* @info - A drag that ends anywhere, including outside the board, must put the card
     back down. GSAP holds the lift, React only holds which card is lifted. */
  useEffect(() => {
    if (dragging) return;
    if (!window.matchMedia(MOTION_OK).matches) return;
    const lifted = board.current?.querySelectorAll<HTMLElement>("[data-card]");
    if (!lifted) return;
    gsap.to(lifted, { scale: 1, rotate: 0, duration: 0.2, ease: "power2.out" });
  }, [dragging]);

  const apply = async (task: Task, status: TaskStatus, note?: string) => {
    const result = moveTask({
      task,
      status,
      viewer,
      view,
      now,
      note,
      readOnly: workspace.readOnly,
    });
    if (!result.ok) {
      setNotice(result.reason);
      return;
    }
    const saved = await tasksApi.move(task.id, status, note);
    if (!saved.ok) {
      setNotice(saved.message);
      return;
    }
    setTasks((rows) =>
      rows.map((row) => (row.id === task.id ? saved.data : row)),
    );
    setSettling(task.id);
    setNotice(
      `Moved to ${COLUMNS.find(([key]) => key === status)?.[1] ?? status}.`,
    );
  };

  const nameOf = (task: Task) =>
    task.assigneeName ??
    roster.find((m) => m.membershipId === task.assigneeMembershipId)?.name ??
    "Former member";

  const canMove = (task: Task) =>
    effectiveView(viewer, view) === "mine" &&
    task.assigneeMembershipId === viewer.membershipId &&
    !workspace.readOnly;

  const columns = COLUMNS.map(([status, label]) => ({
    status,
    label,
    cards: sortByPriority(
      rows.filter(
        (task) => task.status === status && inDoneWindow(task, now, showOlder),
      ),
    ),
    hidden:
      status === "done"
        ? rows.filter(
            (task) =>
              task.status === "done" && !inDoneWindow(task, now, showOlder),
          ).length
        : 0,
  }));

  const today = now.slice(0, 10);

  return (
    <>
      <SpacePanel fit>
        <KanbanHeader
          subtitle={`Follow-ups assigned to you or by you. Due dates are in ${workspace.timeZone}.`}
          controls={
            <>
              <SegmentedControl
                value={view}
                onChange={setView}
                options={viewsFor(viewer).map((option) => ({
                  value: option,
                  label: VIEW_LABEL[option],
                }))}
              />
              <FilterToggle pressed={overdueOnly} onChange={setOverdueOnly}>
                Overdue
              </FilterToggle>
              <Button
                onClick={() => setCreating(true)}
                disabled={workspace.readOnly}
                className="min-h-11 rounded-md bg-ink px-3 text-[12.5px] text-surface"
              >
                New task
              </Button>
            </>
          }
        />

        <div className="min-h-0 flex-1 lg:overflow-y-auto">
          {notice ? (
            <KanbanNotice className="mt-5">{notice}</KanbanNotice>
          ) : null}

          {loadError ? (
            <KanbanNotice className="mt-5">
              {loadError}{" "}
              <button
                type="button"
                className="underline"
                onClick={() => setRefresh((n) => n + 1)}
              >
                Try again
              </button>
            </KanbanNotice>
          ) : null}

          {!loaded ? (
            <div className="mt-7 h-24 animate-pulse rounded-2xl bg-ink/[0.05]" />
          ) : null}

          {loaded && !loadError ? (
            <div ref={board}>
              <KanbanGrid>
                {columns.map((column) => (
                  <KanbanColumn
                    key={column.status}
                    data-column={column.status}
                    status={column.status}
                    label={column.label}
                    count={column.cards.length}
                    isOver={overColumn === column.status}
                  >
                    {column.cards.map((task) => {
                      const problem =
                        roster.length > 0
                          ? assigneeProblem(task, roster)
                          : null;
                      const isDone = task.status === "done";
                      return (
                        <TaskCard
                          key={task.id}
                          data-card={task.id}
                          onPointerDown={(event) => startDrag(event, task)}
                          title={task.title}
                          priority={priorityOf(task)}
                          people={[{ name: nameOf(task) }]}
                          dateLabel={
                            isDone && task.completedAt
                              ? `Completed ${shortDate(task.completedAt.slice(0, 10))}`
                              : dueLabel(task.dueAt)
                          }
                          dueSoon={!isDone && isDueSoon(task.dueAt, today)}
                          overdue={overdue(task, now)}
                          done={isDone}
                          movable={canMove(task)}
                          lifted={dragging === task.id}
                          extra={
                            <>
                              {task.completionNote ? (
                                <p className="mt-2 text-[11.5px] text-ink/65">
                                  {task.completionNote}
                                </p>
                              ) : null}
                              {problem ? (
                                <p className="mt-2 text-[11.5px] text-warning">
                                  {problem}
                                </p>
                              ) : null}
                              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                {task.reportId ? (
                                  <Link
                                    href={`/dashboard/reports/${task.reportId}`}
                                    className="inline-flex min-h-9 items-center justify-center rounded-md bg-brand px-2.5 font-medium text-[11.5px] text-surface hover:bg-brand-hover"
                                  >
                                    Show report
                                  </Link>
                                ) : null}
                                <MoveMenu
                                  task={task}
                                  canMove={canMove(task)}
                                  onMove={(status) =>
                                    status === "done"
                                      ? setMoving({ task, status })
                                      : apply(task, status)
                                  }
                                />
                              </div>
                            </>
                          }
                        />
                      );
                    })}

                    {column.cards.length === 0 ? (
                      <p className="grid min-h-[132px] place-items-center px-2 text-center text-[12px] text-ink/45">
                        {tasks.length === 0 && column.status === "todo"
                          ? "No tasks yet. Use New task to add one."
                          : "Nothing here."}
                      </p>
                    ) : null}

                    {column.hidden > 0 ? (
                      <button
                        type="button"
                        onClick={() => setShowOlder(true)}
                        className="min-h-11 rounded-md text-[12px] text-ink/60 underline"
                      >
                        Show {column.hidden} older (Done keeps {DONE_DAYS} days)
                      </button>
                    ) : null}
                  </KanbanColumn>
                ))}
              </KanbanGrid>
            </div>
          ) : null}
        </div>
      </SpacePanel>

      <NewTaskDialog
        open={creating}
        onOpenChange={setCreating}
        roster={roster}
        me={membership.id}
        now={now}
        onCreate={async (input) => {
          const result = await tasksApi.create(workspace.id, input);
          if (result.ok) {
            setCreating(false);
            setNotice("Task added.");
            setRefresh((n) => n + 1);
          }
          return result.ok ? null : result;
        }}
      />

      <Dialog
        open={moving !== null}
        onOpenChange={(open) => !open && setMoving(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete this task</DialogTitle>
            <DialogDescription>
              A note is optional. Moving the card out of Done later clears it,
              because a completion on unfinished work is a lie.
            </DialogDescription>
          </DialogHeader>
          <CompletionForm
            onConfirm={(note) => {
              if (moving) apply(moving.task, moving.status, note);
              setMoving(null);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function shortDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

function MoveMenu({
  task,
  canMove,
  onMove,
}: {
  task: Task;
  canMove: boolean;
  onMove: (status: TaskStatus) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {COLUMNS.filter(([status]) => status !== task.status).map(
        ([status, label]) => (
          <button
            key={status}
            type="button"
            disabled={!canMove}
            title={canMove ? undefined : "Only the assignee moves this card."}
            onClick={() => onMove(status)}
            className="min-h-9 rounded-md bg-surface-muted px-2 text-[11.5px] text-ink/70 disabled:opacity-40"
          >
            Move to {label}
          </button>
        ),
      )}
    </div>
  );
}

function CompletionForm({ onConfirm }: { onConfirm: (note: string) => void }) {
  const [note, setNote] = useState("");

  return (
    <>
      <label
        className="block text-[12px] text-ink/60"
        htmlFor="completion-note"
      >
        Note (optional)
        <textarea
          id="completion-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          className="mt-1 w-full rounded-md border border-transparent bg-surface-muted px-3 py-2 text-[13px] text-ink outline-none focus-visible:border-ink/30"
        />
      </label>
      <DialogFooter>
        <Button
          onClick={() => onConfirm(note)}
          className="min-h-11 gap-1.5 rounded-md bg-ink px-3 text-[12.5px] text-surface"
        >
          <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-3.5" />
          Mark done
        </Button>
      </DialogFooter>
    </>
  );
}

function NewTaskDialog({
  open,
  onOpenChange,
  roster,
  me,
  now,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roster: RosterMember[];
  me: string;
  now: string;
  onCreate: (input: NewTaskInput) => Promise<{
    message: string;
    fieldErrors?: Record<string, string>;
  } | null>;
}) {
  const blank: NewTaskInput = {
    mode: "self",
    title: "",
    dueAt: "",
    priority: "medium",
    assignedByMembershipId: me,
    assigneeMembershipId: "",
  };
  const [form, setForm] = useState<NewTaskInput>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<NewTaskInput>) =>
    setForm((current) => ({ ...current, ...patch }));
  const active = roster.filter((m) => m.active);
  const field =
    "mt-1 w-full rounded-md border border-transparent bg-surface-muted px-3 py-2 text-[13px] text-ink outline-none focus-visible:border-ink/30";
  const err = (key: string) =>
    errors[key] ? (
      <span className="mt-1 block text-[11.5px] text-danger">
        {errors[key]}
      </span>
    ) : null;

  const submit = async () => {
    const problems = newTaskProblems(form, now);
    setErrors(problems);
    setFormError(null);
    if (Object.keys(problems).length > 0) return;
    setBusy(true);
    const failure = await onCreate(form);
    setBusy(false);
    if (failure) {
      setErrors(failure.fieldErrors ?? {});
      setFormError(failure.message);
    } else {
      setForm(blank);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
          <DialogDescription>
            Assign it to yourself, or record who asked and who will do it.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <SegmentedControl
            value={form.mode}
            onChange={(mode) => set({ mode })}
            options={[
              { value: "self", label: "Self assigned" },
              { value: "assigned", label: "Assigned" },
            ]}
          />
          <label className="block text-[12px] text-ink/60" htmlFor="task-title">
            Title
            <input
              id="task-title"
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              className={field}
            />
            {err("title")}
          </label>
          {form.mode === "assigned" ? (
            <>
              <label
                className="block text-[12px] text-ink/60"
                htmlFor="task-by"
              >
                Assigned by
                <select
                  id="task-by"
                  value={form.assignedByMembershipId}
                  onChange={(e) =>
                    set({
                      assignedByMembershipId: e.target.value,
                      assigneeMembershipId:
                        form.assigneeMembershipId === e.target.value
                          ? ""
                          : form.assigneeMembershipId,
                    })
                  }
                  className={field}
                >
                  <option value="">Choose a person</option>
                  {active.map((m) => (
                    <option key={m.membershipId} value={m.membershipId}>
                      {m.name}
                    </option>
                  ))}
                </select>
                {err("assignedBy")}
              </label>
              <label
                className="block text-[12px] text-ink/60"
                htmlFor="task-to"
              >
                Assigned to
                <select
                  id="task-to"
                  value={form.assigneeMembershipId}
                  onChange={(e) =>
                    set({ assigneeMembershipId: e.target.value })
                  }
                  className={field}
                >
                  <option value="">Choose a person</option>
                  {assigneeOptions(roster, form.assignedByMembershipId).map(
                    (m) => (
                      <option key={m.membershipId} value={m.membershipId}>
                        {m.name}
                      </option>
                    ),
                  )}
                </select>
                {err("assignee")}
              </label>
            </>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[12px] text-ink/60" htmlFor="task-due">
              Due date
              <input
                id="task-due"
                type="date"
                value={form.dueAt}
                onChange={(e) => set({ dueAt: e.target.value })}
                className={field}
              />
              {err("dueAt")}
            </label>
            <label className="block text-[12px] text-ink/60" htmlFor="task-pri">
              Priority
              <select
                id="task-pri"
                value={form.priority}
                onChange={(e) => set({ priority: e.target.value as Priority })}
                className={field}
              >
                {(Object.keys(PRIORITY_LABEL) as Priority[]).map((key) => (
                  <option key={key} value={key}>
                    {PRIORITY_LABEL[key]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {formError ? (
            <p className="text-[12px] text-danger" role="alert">
              {formError}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button
            onClick={() => void submit()}
            disabled={busy}
            className="min-h-11 rounded-md bg-ink px-3 text-[12.5px] text-surface"
          >
            {busy ? "Adding" : "Add task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
