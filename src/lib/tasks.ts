import type { RosterMember } from "../data/members";
import { type ApiResult, api } from "./api.ts";
import {
  type Priority,
  type Task,
  type TaskStatus,
  SAMPLE_TASKS,
} from "../data/tasks.ts";
import type { Role } from "./nav";

/**
 * The board's rules, with no React. One move function serves the drag, the phone menu
 * and the completion dialog, because three ideas of what a move does is three bugs.
 */

export type TaskViewer = {
  membershipId: string;
  role: Role;
  space: string | null;
};

export type View = "mine" | "by" | "space" | "all";

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

/** The tone the chip takes. Priority is severity, so it never borrows the brand colour. */
export const PRIORITY_TONE: Record<
  Priority,
  "neutral" | "info" | "warning" | "danger"
> = {
  low: "neutral",
  medium: "info",
  high: "warning",
  critical: "danger",
};

const PRIORITY_ORDER: Record<Priority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/** A task saved before priority existed reads as Medium rather than vanishing. */
export function priorityOf(task: Task): Priority {
  const stored = (task as { priority?: Priority }).priority;
  return stored && stored in PRIORITY_ORDER ? stored : "medium";
}

export function sortByPriority(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (left, right) =>
      PRIORITY_ORDER[priorityOf(left)] - PRIORITY_ORDER[priorityOf(right)],
  );
}

export const VIEW_LABEL: Record<View, string> = {
  mine: "Assigned to me",
  by: "Assigned by me",
  space: "My Space",
  all: "Everyone",
};

export function viewsFor(viewer: TaskViewer): View[] {
  /* @info - Mirrors VIEWS_FOR in the backend task service. Anyone can assign and be assigned
     a task now, so every role has "mine" and "by". */
  if (viewer.role === "staff") return ["mine", "by"];
  if (viewer.role === "head") return ["mine", "by", "space"];
  return ["mine", "by", "all"];
}

export function effectiveView(viewer: TaskViewer, requested: View): View {
  const allowed = viewsFor(viewer);
  return allowed.includes(requested) ? requested : (allowed[0] ?? "mine");
}

function spaceOf(roster: RosterMember[], membershipId: string): string | null {
  return (
    roster.find((member) => member.membershipId === membershipId)?.space ?? null
  );
}

export type TaskFilter = { overdue: boolean };

export function visibleTasks(input: {
  tasks: Task[];
  roster: RosterMember[];
  viewer: TaskViewer;
  view: View;
  filter?: TaskFilter;
  now?: string;
}): Task[] {
  const view = effectiveView(input.viewer, input.view);

  const rows = input.tasks.filter((task) => {
    if (view === "mine")
      return task.assigneeMembershipId === input.viewer.membershipId;
    if (view === "by")
      return task.assignedByMembershipId === input.viewer.membershipId;
    if (view === "space") {
      return (
        spaceOf(input.roster, task.assigneeMembershipId) === input.viewer.space
      );
    }
    return true;
  });

  if (!input.filter?.overdue || !input.now) return rows;
  return rows.filter((task) => overdue(task, input.now as string));
}

/** Done is a 14 day window; `showOlder` reveals the rest on purpose. */
export const DONE_DAYS = 14;

export function inDoneWindow(
  task: Task,
  now: string,
  showOlder: boolean,
): boolean {
  if (task.status !== "done") return true;
  if (showOlder) return true;
  if (!task.completedAt) return true;
  const completed = Date.parse(task.completedAt);
  return Date.parse(now) - completed <= DONE_DAYS * 86_400_000;
}

export function overdue(task: Task, now: string): boolean {
  if (task.status === "done") return false;
  return Date.parse(task.dueAt) < Date.parse(now.slice(0, 10));
}

export function dueProblem(date: string, now: string): string | null {
  if (date.trim() === "") return "A due date is required.";
  const today = now.slice(0, 10);
  if (Date.parse(date) < Date.parse(today)) {
    return `Choose today or later. ${today} is the earliest allowed.`;
  }
  return null;
}

export function assigneeProblem(
  task: Task,
  roster: RosterMember[],
): string | null {
  const assignee = roster.find(
    (member) => member.membershipId === task.assigneeMembershipId,
  );
  if (!assignee) return "The assignee has left. Reassign this task.";
  if (!assignee.active) {
    return "The assignee was deactivated. An Admin can reassign this task.";
  }
  return null;
}

export type MoveResult =
  | { ok: true; task: Task; reason: null }
  | { ok: false; task: Task; reason: string };

export function moveTask(input: {
  task: Task;
  status: TaskStatus;
  viewer: TaskViewer;
  view: View;
  now: string;
  note?: string | null;
  file?: Task["completionFile"];
  readOnly?: boolean;
}): MoveResult {
  const { task, viewer } = input;

  if (input.readOnly) {
    return {
      ok: false,
      task,
      reason: "This Workspace is read-only, so the board cannot be changed.",
    };
  }
  if (effectiveView(viewer, input.view) !== "mine") {
    return {
      ok: false,
      task,
      reason:
        "Only the assignee moves this card. Open Assigned to me to move it.",
    };
  }
  if (task.assigneeMembershipId !== viewer.membershipId) {
    return {
      ok: false,
      task,
      reason: "Only the assignee moves this card.",
    };
  }

  const leavingDone = task.status === "done" && input.status !== "done";

  return {
    ok: true,
    task: {
      ...task,
      status: input.status,
      completedAt: input.status === "done" ? input.now : null,
      completionNote: leavingDone
        ? null
        : input.status === "done"
          ? (input.note ?? task.completionNote)
          : null,
      completionFile: leavingDone
        ? null
        : input.status === "done"
          ? (input.file ?? task.completionFile)
          : null,
    },
    reason: null,
  };
}

/** A task starts from a review comment, so the caller passes the comment's report. */
export function newTask(input: {
  reportId: string;
  title: string;
  assigneeMembershipId: string;
  assignedByMembershipId: string;
  dueAt: string;
  priority: Priority;
  now: string;
  id: string;
}): Task {
  return {
    id: input.id,
    reportId: input.reportId,
    title: input.title,
    assigneeMembershipId: input.assigneeMembershipId,
    assignedByMembershipId: input.assignedByMembershipId,
    dueAt: input.dueAt,
    status: "todo",
    priority: input.priority,
    completionNote: null,
    completionFile: null,
    completedAt: null,
    createdAt: input.now,
  };
}

/**
 * The two pickers of the New task dialog. "Assigned to" may be anyone active except the
 * person chosen as "Assigned by", since a task assigned to its own assigner is a self task.
 * The server repeats every one of these checks.
 */
export function assigneeOptions(
  roster: RosterMember[],
  assignedBy: string,
): RosterMember[] {
  return roster.filter(
    (member) => member.active && member.membershipId !== assignedBy,
  );
}

export type NewTaskInput = {
  mode: "self" | "assigned";
  title: string;
  dueAt: string;
  priority: Priority;
  assignedByMembershipId: string;
  assigneeMembershipId: string;
};

/** Field errors for the dialog, keyed by field. An empty object means send it. */
export function newTaskProblems(
  input: NewTaskInput,
  now: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.title.trim() === "") errors.title = "Write what needs doing.";
  else if (input.title.trim().length > 140)
    errors.title = "Keep the title to 140 characters.";
  const due = dueProblem(input.dueAt, now);
  if (due) errors.dueAt = due;
  if (input.mode === "assigned") {
    if (!input.assignedByMembershipId)
      errors.assignedBy = "Choose who assigned it.";
    if (!input.assigneeMembershipId)
      errors.assignee = "Choose who it is assigned to.";
    else if (input.assigneeMembershipId === input.assignedByMembershipId)
      errors.assignee = "Choose a different person from Assigned by.";
  }
  return errors;
}

export const createTasksApi = (client: typeof api) => ({
  list: async (workspaceId: string, view: View): Promise<ApiResult<Task[]>> => {
    const result = await client.get<Task[] | null>(
      `/tasks?workspaceId=${encodeURIComponent(workspaceId)}&view=${view}`,
    );
    return result.ok ? { ok: true, data: result.data ?? [] } : result;
  },
  create: (workspaceId: string, input: NewTaskInput) =>
    client.post<Task>("/tasks", {
      workspaceId,
      mode: input.mode,
      title: input.title.trim(),
      dueAt: input.dueAt,
      priority: input.priority,
      ...(input.mode === "assigned"
        ? {
            assignedByMembershipId: input.assignedByMembershipId,
            assigneeMembershipId: input.assigneeMembershipId,
          }
        : {}),
    }),
  move: (id: string, status: TaskStatus, completionNote?: string) =>
    client.patch<Task>(`/tasks/${id}`, {
      status,
      ...(completionNote ? { completionNote } : {}),
    }),
  remove: (id: string) => client.del<void>(`/tasks/${id}`),
});

export const tasksApi = createTasksApi(api);

export { SAMPLE_TASKS };
