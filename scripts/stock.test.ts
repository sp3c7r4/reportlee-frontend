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

test("the API calls hit the paths and bodies the backend routes take", async () => {
  const { createStockApi } = await import("../src/lib/stock.ts");
  const seen: { m: string; p: string; b?: unknown }[] = [];
  const fake = {
    get: async (p: string) => {
      seen.push({ m: "GET", p });
      return { ok: true, data: [] };
    },
    post: async (p: string, b?: unknown) => {
      seen.push({ m: "POST", p, b });
      return { ok: true, data: {} };
    },
  } as never;
  const a = createStockApi(fake);
  await a.stock("2", "5");
  await a.use("2", { materialId: "9", quantity: "1" });
  await a.act("2", "7", "return", "Wrong");
  await a.act("2", "7", "approve");
  await a.orders("2", "30");
  await a.emailOrder("2", "7", "supplier");
  assert.deepEqual(seen, [
    { m: "GET", p: "/workspaces/2/stock?spaceId=5" },
    {
      m: "POST",
      p: "/workspaces/2/stock/use",
      b: { materialId: "9", quantity: "1" },
    },
    { m: "POST", p: "/workspaces/2/orders/7/return", b: { reason: "Wrong" } },
    { m: "POST", p: "/workspaces/2/orders/7/approve", b: {} },
    { m: "GET", p: "/workspaces/2/orders?cursor=30" },
    { m: "POST", p: "/workspaces/2/orders/7/email", b: { to: "supplier" } },
  ]);
});
