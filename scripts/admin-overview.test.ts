import assert from "node:assert/strict";
import { test } from "node:test";
import { adminOverviewFrom } from "../src/lib/admin-overview.ts";
import type { FigureRow } from "../src/lib/overview.ts";

const row = (over: Partial<FigureRow> & { id: string }): FigureRow => ({
  periodId: "2",
  periodLabel: "Week of 7 December",
  authorMembershipId: `m-${over.id}`,
  space: "Platform",
  submissionStatus: "submitted",
  reviewStatus: "pending",
  submittedAt: "2026-12-08T10:00:00.000Z",
  ...over,
});

const base = {
  firstName: "Amaka",
  period: { id: "2", dueAt: "2026-12-11T17:00:00.000Z" },
  timeZone: "UTC",
  activeMembers: 4,
  expected: 4,
  now: "2026-12-09T09:00:00.000Z",
};

test("the headline counts come from the rows, not from a sample", () => {
  const rows = [
    row({ id: "1", reviewStatus: "approved" }),
    row({ id: "2", submissionStatus: "late", reviewStatus: "rejected" }),
    row({ id: "3" }),
  ];
  const data = adminOverviewFrom({ ...base, rows });
  assert.equal(data.submitted, 3);
  assert.equal(data.expected, 4);
  assert.equal(data.awaitingReview, 1);
  assert.equal(data.closesAt, "Fri 17:00");
  assert.equal(data.activeMembers, 4);
  assert.deepEqual(
    data.status.map((s) => [s.key, s.value]),
    [
      ["approved", 1],
      ["review", 1],
      ["sentBack", 1],
      ["missing", 1],
    ],
  );
});

test("on-time rate is over the recent periods, and null when nothing was submitted", () => {
  const rows = [
    row({ id: "1" }),
    row({ id: "2", submissionStatus: "late" }),
    row({ id: "3", periodId: "1", periodLabel: "Week of 30 November" }),
    row({ id: "4", periodId: "1", periodLabel: "Week of 30 November" }),
  ];
  assert.equal(adminOverviewFrom({ ...base, rows }).onTimeRate, 75);
  assert.equal(adminOverviewFrom({ ...base, rows: [] }).onTimeRate, null);
});

test("week bars are oldest first, short labelled, and the open period is marked", () => {
  const rows = [
    row({
      id: "1",
      periodId: "1",
      periodLabel: "Week of 30 November",
      submittedAt: "2026-12-01T10:00:00.000Z",
    }),
    row({ id: "2" }),
    row({ id: "3" }),
  ];
  const { week } = adminOverviewFrom({ ...base, rows }).bars;
  assert.deepEqual(week, [
    { label: "30 Nov", value: 1 },
    { label: "7 Dec", value: 2, open: true },
  ]);
});

test("day bars cover the last 8 days, ending today, counted by submit date", () => {
  const rows = [
    row({ id: "1", submittedAt: "2026-12-08T10:00:00.000Z" }),
    row({ id: "2", submittedAt: "2026-12-08T11:00:00.000Z" }),
    row({ id: "3", submittedAt: "2026-12-09T08:00:00.000Z" }),
    row({ id: "4", submittedAt: "2026-11-01T08:00:00.000Z" }),
  ];
  const { day } = adminOverviewFrom({ ...base, rows }).bars;
  assert.equal(day.length, 8);
  assert.deepEqual(day.at(-1), { label: "Today", value: 1, open: true });
  assert.deepEqual(day.at(-2), { label: "Tue", value: 2 });
  assert.equal(
    day.reduce((n, d) => n + d.value, 0),
    3,
  );
});

test("drafts are never counted", () => {
  const data = adminOverviewFrom({
    ...base,
    rows: [row({ id: "1", submissionStatus: "draft" })],
  });
  assert.equal(data.submitted, 0);
});
