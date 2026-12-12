import assert from "node:assert/strict";
import { test } from "node:test";
import { reportProgressFor } from "../src/lib/report-progress.ts";

const period = { dueAt: "2026-12-11T17:00:00.000Z" };
const draft = (
  over: Partial<
    Record<"accomplishments" | "challenges" | "plans", string>
  > = {},
) => ({
  accomplishments: "<p>Shipped the thing</p>",
  challenges: "",
  plans: "<p> </p>",
  ...over,
});

test("no draft means nothing to continue", () => {
  assert.equal(
    reportProgressFor({ draft: null, period, now: "2026-12-08T10:00:00.000Z" }),
    null,
  );
});

test("done counts only sections with real text, out of three", () => {
  const p = reportProgressFor({
    draft: draft(),
    period,
    now: "2026-12-08T10:00:00.000Z",
  });
  assert.deepEqual([p?.done, p?.total], [1, 3]);
  const all = reportProgressFor({
    draft: draft({ challenges: "<p>x</p>", plans: "<p>y</p>" }),
    period,
    now: "2026-12-08T10:00:00.000Z",
  });
  assert.equal(all?.done, 3);
});

test("the due label counts days and never says weekly", () => {
  const at = (now: string) =>
    reportProgressFor({ draft: draft(), period, now })?.dueLabel;
  assert.equal(at("2026-12-08T17:00:00.000Z"), "Report due in 3 days");
  assert.equal(at("2026-12-10T18:00:00.000Z"), "Report due in 1 day");
  assert.equal(at("2026-12-11T09:00:00.000Z"), "Report due today");
  assert.equal(at("2026-12-12T09:00:00.000Z"), "Report overdue");
  assert.ok(!/weekly/i.test(at("2026-12-08T17:00:00.000Z") ?? ""));
});

test("Continue report goes to the report form", () => {
  assert.equal(
    reportProgressFor({
      draft: draft(),
      period,
      now: "2026-12-08T10:00:00.000Z",
    })?.href,
    "/dashboard/reports/new",
  );
});
