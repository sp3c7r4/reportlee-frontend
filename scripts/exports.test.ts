import assert from "node:assert/strict";
import test from "node:test";
import { defaultRange, isActive, rangeProblem } from "../src/lib/exports.ts";

test("queued and building are active, ready and failed are not", () => {
  assert.equal(isActive("queued"), true);
  assert.equal(isActive("building"), true);
  assert.equal(isActive("ready"), false);
  assert.equal(isActive("failed"), false);
});

test("the default range is the last 90 days", () => {
  assert.deepEqual(defaultRange("2026-12-14T10:00:00.000Z"), {
    from: "2026-09-15",
    to: "2026-12-14",
  });
});

test("a range must have both dates in order", () => {
  assert.equal(rangeProblem("2026-01-01", "2026-02-01"), null);
  assert.ok(rangeProblem("", "2026-02-01"));
  assert.ok(rangeProblem("2026-03-01", "2026-02-01"));
});
