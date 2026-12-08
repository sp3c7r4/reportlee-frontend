import assert from "node:assert/strict";
import { test } from "node:test";
import {
  coverage,
  type FigureRow,
  outcomes,
  outcomesBySpace,
  rowsFromReports,
  rowsFromReview,
  submissionsByPeriod,
} from "../src/lib/overview.ts";

const row = (over: Partial<FigureRow> & { id: string }): FigureRow => ({
  periodId: "1",
  periodLabel: "Week of 2 November",
  authorMembershipId: `m-${over.id}`,
  space: "Platform",
  submissionStatus: "submitted",
  reviewStatus: "pending",
  submittedAt: "2026-11-04T10:00:00.000Z",
  ...over,
});

test("submissions are counted per period, on time and late apart, oldest period first", () => {
  const rows = [
    row({
      id: "1",
      periodId: "2",
      periodLabel: "Week of 9 November",
      submittedAt: "2026-11-11T10:00:00.000Z",
    }),
    row({
      id: "2",
      periodId: "2",
      periodLabel: "Week of 9 November",
      submissionStatus: "late",
      submittedAt: "2026-11-12T10:00:00.000Z",
    }),
    row({ id: "3", periodId: "1" }),
    row({ id: "4", periodId: "1" }),
    row({ id: "5", periodId: "1", submissionStatus: "late" }),
  ];
  assert.deepEqual(submissionsByPeriod(rows), [
    { periodId: "1", label: "Week of 2 November", onTime: 2, late: 1 },
    { periodId: "2", label: "Week of 9 November", onTime: 1, late: 1 },
  ]);
});

test("a draft is not a submission", () => {
  const rows = [row({ id: "1", submissionStatus: "draft", submittedAt: null })];
  assert.deepEqual(submissionsByPeriod(rows), []);
  assert.deepEqual(outcomes(rows), { approved: 0, pending: 0, changes: 0 });
});

test("only the most recent periods are kept", () => {
  const rows = Array.from({ length: 12 }, (_, i) =>
    row({
      id: String(i),
      periodId: String(i + 1),
      periodLabel: `Period ${i + 1}`,
      submittedAt: `2026-0${(i % 9) + 1}-10T10:00:00.000Z`.replace(
        "2026-0",
        "2025-0",
      ),
    }),
  );
  const series = submissionsByPeriod(rows, 8);
  assert.equal(series.length, 8);
});

test("outcomes count approved, pending and changes requested", () => {
  const rows = [
    row({ id: "1", reviewStatus: "approved" }),
    row({ id: "2", reviewStatus: "approved" }),
    row({ id: "3", reviewStatus: "pending" }),
    row({ id: "4", reviewStatus: "rejected" }),
  ];
  assert.deepEqual(outcomes(rows), { approved: 2, pending: 1, changes: 1 });
});

test("outcomes by Space put the busiest Space first and name a report with no Space", () => {
  const rows = [
    row({ id: "1", space: "Platform", reviewStatus: "approved" }),
    row({ id: "2", space: "Platform" }),
    row({ id: "3", space: "Field Operations", reviewStatus: "rejected" }),
    row({ id: "4", space: null }),
  ];
  const result = outcomesBySpace(rows);
  assert.equal(result[0]?.space, "Platform");
  assert.deepEqual(result[0], {
    space: "Platform",
    approved: 1,
    pending: 1,
    changes: 0,
    total: 2,
  });
  assert.ok(result.some((r) => r.space === "No Space"));
});

test("coverage for an Admin counts every active non-Admin as expected", () => {
  const roster = [
    {
      membershipId: "m-1",
      name: "A",
      role: "staff",
      space: "Platform",
      active: true,
    },
    {
      membershipId: "m-2",
      name: "B",
      role: "staff",
      space: "Platform",
      active: true,
    },
    {
      membershipId: "m-3",
      name: "C",
      role: "head",
      space: "Platform",
      active: true,
    },
    {
      membershipId: "m-4",
      name: "D",
      role: "staff",
      space: "Platform",
      active: false,
    },
    {
      membershipId: "m-5",
      name: "E",
      role: "admin",
      space: null,
      active: true,
    },
  ];
  const rows = [
    row({ id: "1" }),
    row({ id: "2", submissionStatus: "late", reviewStatus: "approved" }),
  ];
  const c = coverage({
    rows,
    roster,
    viewer: { role: "admin", space: null, membershipId: "m-5" },
    periodId: "1",
  });
  assert.deepEqual(c, {
    expected: 3,
    onTime: 1,
    late: 1,
    missing: 1,
    awaiting: 1,
    decided: 1,
  });
});

test("coverage for a Head is their Space only", () => {
  const roster = [
    {
      membershipId: "m-1",
      name: "A",
      role: "staff",
      space: "Platform",
      active: true,
    },
    {
      membershipId: "m-2",
      name: "B",
      role: "staff",
      space: "Field Operations",
      active: true,
    },
  ];
  const c = coverage({
    rows: [row({ id: "1" })],
    roster,
    viewer: { role: "head", space: "Platform", membershipId: "m-9" },
    periodId: "1",
  });
  assert.equal(c.expected, 1);
  assert.equal(c.missing, 0);
});

test("coverage for Staff is one expected report: theirs", () => {
  const none = coverage({
    rows: [],
    roster: [],
    viewer: { role: "staff", space: "Platform", membershipId: "m-1" },
    periodId: "1",
  });
  assert.deepEqual(none, {
    expected: 1,
    onTime: 0,
    late: 0,
    missing: 1,
    awaiting: 0,
    decided: 0,
  });
  const some = coverage({
    rows: [row({ id: "1", authorMembershipId: "m-1" })],
    roster: [],
    viewer: { role: "staff", space: "Platform", membershipId: "m-1" },
    periodId: "1",
  });
  assert.equal(some.missing, 0);
});

test("two reports from one person count as one person, never a negative missing", () => {
  const roster = [
    {
      membershipId: "m-1",
      name: "A",
      role: "staff",
      space: "Platform",
      active: true,
    },
  ];
  const rows = [
    row({ id: "1", authorMembershipId: "m-1" }),
    row({ id: "2", authorMembershipId: "m-1" }),
  ];
  const c = coverage({
    rows,
    roster,
    viewer: { role: "admin", space: null, membershipId: "m-5" },
    periodId: "1",
  });
  assert.equal(c.missing, 0);
});

test("rows are read from a person's own reports and from the review list", () => {
  const own = rowsFromReports(
    [
      {
        id: "3",
        periodId: "3",
        periodLabel: "Week of 30 November",
        authorMembershipId: "7",
        submissionStatus: "submitted",
        reviewStatus: "rejected",
        submittedAt: "2026-12-01T16:07:00.000Z",
      },
    ],
    "QA Team",
  );
  assert.deepEqual(own[0], {
    id: "3",
    periodId: "3",
    periodLabel: "Week of 30 November",
    authorMembershipId: "7",
    space: "QA Team",
    submissionStatus: "submitted",
    reviewStatus: "rejected",
    submittedAt: "2026-12-01T16:07:00.000Z",
  });
  const review = rowsFromReview([
    {
      id: "5",
      authorMembershipId: "8",
      authorName: "Ivy Qa",
      space: "QA Team",
      spaceId: "8",
      periodId: "3",
      periodLabel: "Week of 30 November",
      submissionStatus: "submitted",
      reviewStatus: "pending",
      submittedAt: "2026-12-01T17:00:00.000Z",
    },
  ]);
  assert.equal(review[0]?.space, "QA Team");
  assert.equal(review[0]?.periodLabel, "Week of 30 November");
});

test("outcomes by period list the newest period first and keep each period's own counts", async () => {
  const { outcomesByPeriod } = await import("../src/lib/overview.ts");
  const rows = [
    row({
      id: "1",
      periodId: "1",
      periodLabel: "Week of 2 November",
      reviewStatus: "approved",
      submittedAt: "2026-11-04T10:00:00.000Z",
    }),
    row({
      id: "2",
      periodId: "2",
      periodLabel: "Week of 9 November",
      reviewStatus: "rejected",
      submittedAt: "2026-11-11T10:00:00.000Z",
    }),
    row({
      id: "3",
      periodId: "2",
      periodLabel: "Week of 9 November",
      reviewStatus: "pending",
      submittedAt: "2026-11-12T10:00:00.000Z",
    }),
  ];
  assert.deepEqual(outcomesByPeriod(rows), [
    {
      space: "Week of 9 November",
      approved: 0,
      pending: 1,
      changes: 1,
      total: 2,
    },
    {
      space: "Week of 2 November",
      approved: 1,
      pending: 0,
      changes: 0,
      total: 1,
    },
  ]);
});

test("time left reads in the largest sensible units and says when it is overdue", async () => {
  const { dueIn } = await import("../src/lib/overview.ts");
  const due = "2026-12-07T17:00:00.000Z";
  assert.equal(dueIn(due, "2026-12-02T13:00:00.000Z"), "5d 4h left");
  assert.equal(dueIn(due, "2026-12-07T13:40:00.000Z"), "3h 20m left");
  assert.equal(dueIn(due, "2026-12-07T16:48:00.000Z"), "12m left");
  assert.equal(dueIn(due, "2026-12-09T19:00:00.000Z"), "2d 2h overdue");
});

test("the ledger puts the people who need chasing first and links only real reports", async () => {
  const { ledger } = await import("../src/lib/overview.ts");
  const roster = [
    {
      membershipId: "m-1",
      name: "Ada",
      role: "staff",
      space: "Platform",
      active: true,
    },
    {
      membershipId: "m-2",
      name: "Ben",
      role: "staff",
      space: "Platform",
      active: true,
    },
    {
      membershipId: "m-3",
      name: "Cy",
      role: "staff",
      space: "Platform",
      active: true,
    },
    {
      membershipId: "m-4",
      name: "Di",
      role: "staff",
      space: "Other",
      active: true,
    },
    {
      membershipId: "m-5",
      name: "Ed",
      role: "admin",
      space: null,
      active: true,
    },
  ];
  const rows = [
    row({ id: "10", authorMembershipId: "m-1", reviewStatus: "approved" }),
    row({ id: "11", authorMembershipId: "m-2", submissionStatus: "late" }),
  ];
  const out = ledger({
    rows,
    roster,
    viewer: { role: "head", space: "Platform", membershipId: "m-9" },
    periodId: "1",
  });
  assert.deepEqual(
    out.map((r) => [r.name, r.state, r.review, r.reportId]),
    [
      ["Cy", "missing", null, null],
      ["Ben", "late", "pending", "11"],
      ["Ada", "on_time", "approved", "10"],
    ],
  );
});

test("a staff ledger is only the viewer", async () => {
  const { ledger } = await import("../src/lib/overview.ts");
  const roster = [
    {
      membershipId: "m-1",
      name: "Ada",
      role: "staff",
      space: "Platform",
      active: true,
    },
    {
      membershipId: "m-2",
      name: "Ben",
      role: "staff",
      space: "Platform",
      active: true,
    },
  ];
  const out = ledger({
    rows: [],
    roster,
    viewer: { role: "staff", space: "Platform", membershipId: "m-1" },
    periodId: "1",
  });
  assert.deepEqual(
    out.map((r) => r.name),
    ["Ada"],
  );
});
