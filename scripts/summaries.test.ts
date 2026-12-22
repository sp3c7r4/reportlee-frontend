import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canSeeSummaries,
  countsLine,
  scopeLabel,
  statusLabel,
} from "../src/lib/summaries.ts";

test("only Heads and Admins see summaries", () => {
  assert.equal(canSeeSummaries("staff"), false);
  assert.equal(canSeeSummaries("head"), true);
  assert.equal(canSeeSummaries("admin"), true);
});

test("the counts line leaves out late and missing when they are zero", () => {
  assert.equal(
    countsLine({ expected: 8, submitted: 8, late: 0, missing: 0 }),
    "8 of 8 submitted",
  );
  assert.equal(
    countsLine({ expected: 8, submitted: 5, late: 1, missing: 3 }),
    "5 of 8 submitted, 1 late, 3 missing",
  );
  assert.equal(
    countsLine({ expected: 0, submitted: 0, late: 0, missing: 0 }),
    "0 of 0 submitted",
  );
});

test("scope and status read plainly, with no dash", () => {
  assert.equal(scopeLabel({ spaceName: null }), "Whole Workspace");
  assert.equal(scopeLabel({ spaceName: "Site A" }), "Site A");
  assert.equal(statusLabel("failed"), "Summary text unavailable");
  assert.equal(statusLabel("pending"), "Being written");
});
