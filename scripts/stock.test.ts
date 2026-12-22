import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canManage,
  needsReason,
  orderActionsFor,
  orderStatusLabel,
  quantityProblem,
  showQty,
} from "../src/lib/stock.ts";

test("quantities: above 0, three decimals, no junk", () => {
  assert.equal(quantityProblem("10"), null);
  assert.equal(quantityProblem("0.125"), null);
  for (const bad of ["", "0", "-1", "1.2345", "abc", "1e3", "12345678"])
    assert.notEqual(quantityProblem(bad), null, bad);
  assert.equal(quantityProblem("-2.5", true), null);
  assert.notEqual(quantityProblem("0", true), null);
});

test("display drops trailing zeros only after a point", () => {
  assert.equal(showQty("10.000"), "10");
  assert.equal(showQty("2.500"), "2.5");
  assert.equal(showQty("100"), "100");
});

test("only the actions the server lists are offered, in reading order", () => {
  const labels = orderActionsFor({
    actions: ["cancel", "submit", "edit", "email"],
  }).map((a) => a.key);
  assert.deepEqual(labels, ["submit", "cancel"]);
  assert.deepEqual(orderActionsFor({ actions: [] }), []);
});

test("return and cancel ask for a reason, nothing else does", () => {
  assert.equal(needsReason("return"), true);
  assert.equal(needsReason("cancel"), true);
  assert.equal(needsReason("approve"), false);
});

test("roles and labels", () => {
  assert.equal(canManage("staff"), false);
  assert.equal(canManage("head"), true);
  assert.equal(orderStatusLabel("submitted"), "Waiting for approval");
});
