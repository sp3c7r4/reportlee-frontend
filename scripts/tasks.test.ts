import assert from "node:assert/strict";
import test from "node:test";
import { CO_LEAGUE_ROSTER } from "../src/data/members.ts";
import { SAMPLE_NOW } from "../src/data/reports.ts";
import { SAMPLE_TASKS } from "../src/data/tasks.ts";
import {
  assigneeOptions,
  assigneeProblem,
  newTaskProblems,
  PRIORITY_LABEL,
  priorityOf,
  sortByPriority,
  dueProblem,
  effectiveView,
  moveTask,
  overdue,
  viewsFor,
  visibleTasks,
} from "../src/lib/tasks.ts";

/* @info - The board's rules, written from the task-board spec before the module
   existed: which views a role gets, who may move a card, and what a move clears. */

const admin = {
  membershipId: "mem_admin",
  role: "admin" as const,
  space: null,
};
const head = {
  membershipId: "mem_head_platform",
  role: "head" as const,
  space: "Platform",
};
const staff = {
  membershipId: "mem_tunde",
  role: "staff" as const,
  space: "Platform",
};
const assignee = {
  membershipId: "mem_staff",
  role: "staff" as const,
  space: "Platform",
};

test("a Staff member is offered Assigned to me and Assigned by me", () => {
  assert.deepEqual(viewsFor(staff), ["mine", "by"]);
});

test("a Head is offered three views", () => {
  assert.deepEqual(viewsFor(head), ["mine", "by", "space"]);
});

test("an Admin gets Assigned to me, Assigned by me and Everyone", () => {
  assert.deepEqual(viewsFor(admin), ["mine", "by", "all"]);
});

test("a view the role is not offered falls back to the first it is", () => {
  assert.equal(effectiveView(staff, "space"), "mine");
  assert.equal(effectiveView(staff, "all"), "mine");
  assert.equal(effectiveView(head, "space"), "space");
});

test("Assigned to me is the tasks assigned to the viewer", () => {
  const rows = visibleTasks({
    tasks: SAMPLE_TASKS,
    roster: CO_LEAGUE_ROSTER,
    viewer: staff,
    view: "mine",
  });
  assert.ok(rows.length > 0);
  assert.equal(
    rows.every((task) => task.assigneeMembershipId === staff.membershipId),
    true,
  );
});

test("an Admin can reach Assigned to me", () => {
  assert.equal(effectiveView(admin, "mine"), "mine");
});

test("a Head's My Space stops at their own Space", () => {
  const rows = visibleTasks({
    tasks: SAMPLE_TASKS,
    roster: CO_LEAGUE_ROSTER,
    viewer: head,
    view: "space",
  });
  assert.ok(rows.length > 0);
  assert.equal(
    rows.every(
      (task) =>
        CO_LEAGUE_ROSTER.find(
          (m) => m.membershipId === task.assigneeMembershipId,
        )?.space === "Platform",
    ),
    true,
  );
});

test("an assignee moves a card in Assigned to me", () => {
  const task = SAMPLE_TASKS.find(
    (row) => row.assigneeMembershipId === staff.membershipId,
  );
  assert.ok(task);
  const moved = moveTask({
    task,
    status: "doing",
    viewer: staff,
    view: "mine",
    now: SAMPLE_NOW,
  });
  assert.equal(moved.ok, true);
  assert.equal(moved.task.status, "doing");
});

test("a reviewer cannot move somebody else's card", () => {
  const task = SAMPLE_TASKS.find(
    (row) => row.assigneeMembershipId === staff.membershipId,
  );
  assert.ok(task);
  const moved = moveTask({
    task,
    status: "done",
    viewer: head,
    view: "space",
    now: SAMPLE_NOW,
  });
  assert.equal(moved.ok, false);
  assert.match(moved.reason ?? "", /assignee/i);
});

test("a read-only Workspace blocks the move", () => {
  const task = SAMPLE_TASKS.find(
    (row) => row.assigneeMembershipId === staff.membershipId,
  );
  assert.ok(task);
  const moved = moveTask({
    task,
    status: "doing",
    viewer: staff,
    view: "mine",
    now: SAMPLE_NOW,
    readOnly: true,
  });
  assert.equal(moved.ok, false);
  assert.match(moved.reason ?? "", /read-only/i);
});

test("leaving Done clears the completion note and file", () => {
  const done = SAMPLE_TASKS.find(
    (row) =>
      row.status === "done" &&
      row.assigneeMembershipId === assignee.membershipId,
  );
  assert.ok(done);
  const moved = moveTask({
    task: done,
    status: "doing",
    viewer: assignee,
    view: "mine",
    now: SAMPLE_NOW,
  });
  assert.equal(moved.ok, true);
  assert.equal(moved.task.completionNote, null);
  assert.equal(moved.task.completionFile, null);
  assert.equal(moved.task.completedAt, null);
});

test("a completion keeps the note it was given", () => {
  const task = SAMPLE_TASKS.find(
    (row) =>
      row.status === "todo" &&
      row.assigneeMembershipId === assignee.membershipId,
  );
  assert.ok(task);
  const moved = moveTask({
    task,
    status: "done",
    viewer: assignee,
    view: "mine",
    now: SAMPLE_NOW,
    note: "Sent the corrected sheet.",
  });
  assert.equal(moved.task.completionNote, "Sent the corrected sheet.");
  assert.ok(moved.task.completedAt);
});

test("a due date is required and cannot be in the past", () => {
  assert.match(dueProblem("", SAMPLE_NOW) ?? "", /due date/i);
  assert.match(dueProblem("2026-10-25", SAMPLE_NOW) ?? "", /today/i);
  assert.equal(dueProblem("2026-10-26", SAMPLE_NOW), null);
  assert.equal(dueProblem("2026-11-02", SAMPLE_NOW), null);
});

test("overdue is measured against the today of the Workspace", () => {
  const late = SAMPLE_TASKS.find(
    (row) => row.dueAt < SAMPLE_NOW && row.status !== "done",
  );
  assert.ok(late);
  assert.equal(overdue(late, SAMPLE_NOW), true);
});

test("a deactivated assignee is flagged so an Admin can reassign", () => {
  const task = SAMPLE_TASKS[0];
  const roster = CO_LEAGUE_ROSTER.map((member) =>
    member.membershipId === task.assigneeMembershipId
      ? { ...member, active: false }
      : member,
  );
  const problem = assigneeProblem(task, roster);
  assert.match(problem ?? "", /deactivated/i);
  assert.equal(assigneeProblem(task, CO_LEAGUE_ROSTER), null);
});

test("a task carries a priority, and a stored one keeps it", () => {
  assert.equal(
    priorityOf({ ...SAMPLE_TASKS[0], priority: "critical" }),
    "critical",
  );
  assert.equal(PRIORITY_LABEL.critical, "Critical");
  assert.deepEqual(Object.keys(PRIORITY_LABEL), [
    "low",
    "medium",
    "high",
    "critical",
  ]);
});

test("a task saved before priority existed reads as medium", () => {
  const legacy = { ...SAMPLE_TASKS[0] } as Record<string, unknown>;
  delete legacy.priority;
  assert.equal(priorityOf(legacy as never), "medium");
});

test("a column orders critical first and low last", () => {
  const rows = sortByPriority([
    { ...SAMPLE_TASKS[0], id: "a", priority: "low" },
    { ...SAMPLE_TASKS[0], id: "b", priority: "critical" },
    { ...SAMPLE_TASKS[0], id: "c", priority: "medium" },
    { ...SAMPLE_TASKS[0], id: "d", priority: "high" },
  ]);
  assert.deepEqual(
    rows.map((row) => row.priority),
    ["critical", "high", "medium", "low"],
  );
});

const person = (membershipId: string, active = true) => ({
  membershipId,
  name: membershipId,
  role: "staff" as const,
  space: null,
  active,
});

test("Assigned to leaves out Assigned by and anyone deactivated", () => {
  const roster = [person("a"), person("b"), person("c", false)];
  assert.deepEqual(
    assigneeOptions(roster, "a").map((m) => m.membershipId),
    ["b"],
  );
});

const draft = {
  mode: "assigned" as const,
  title: "Send the figures",
  dueAt: "2026-12-30",
  priority: "medium" as const,
  assignedByMembershipId: "a",
  assigneeMembershipId: "b",
};

test("a valid assigned task has no problems", () => {
  assert.deepEqual(newTaskProblems(draft, "2026-12-14"), {});
});

test("a self task needs only a title and a date", () => {
  const self = {
    ...draft,
    mode: "self" as const,
    assignedByMembershipId: "",
    assigneeMembershipId: "",
  };
  assert.deepEqual(newTaskProblems(self, "2026-12-14"), {});
  assert.ok(newTaskProblems({ ...self, title: "  " }, "2026-12-14").title);
});

test("an assigned task needs both people and they must differ", () => {
  const none = newTaskProblems(
    { ...draft, assignedByMembershipId: "", assigneeMembershipId: "" },
    "2026-12-14",
  );
  assert.ok(none.assignedBy && none.assignee);
  assert.ok(
    newTaskProblems({ ...draft, assigneeMembershipId: "a" }, "2026-12-14")
      .assignee,
  );
});

test("a past due date is refused", () => {
  assert.ok(
    newTaskProblems({ ...draft, dueAt: "2026-01-01" }, "2026-12-14").dueAt,
  );
});
