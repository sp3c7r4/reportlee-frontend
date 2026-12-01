import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createAuditApi } from "../src/lib/audit.ts";
import { createNotificationsApi } from "../src/lib/notifications.ts";

type Call = { method: string; path: string; body?: unknown };

const clientFor = (answers: Record<string, unknown>, calls: Call[] = []) => {
  const answer = (method: string) => async (path: string, body?: unknown) => {
    calls.push({ method, path, body });
    return (answers[`${method} ${path}`] ?? {
      ok: false,
      message: "unexpected path",
    }) as never;
  };
  return {
    get: answer("GET"),
    post: answer("POST"),
    patch: answer("PATCH"),
    put: answer("PUT"),
    del: answer("DELETE"),
  } as unknown as Client;
};

const dto = {
  id: 7,
  type: "system",
  title: "A report is waiting for you",
  message: "A report was submitted and is ready to review.",
  metadata: {
    kind: "report.submitted",
    category: "decisions",
    href: "/dashboard/reports/3",
  },
  read: false,
  createdAt: "2026-12-01T16:07:00.000Z",
};

test("the list maps the server rows to what the screen draws", async () => {
  const api = createNotificationsApi(
    clientFor({
      "GET /notifications": {
        ok: true,
        data: { items: [dto], total: 1, page: 1, limit: 20 },
      },
    }),
  );
  const result = await api.list();
  assert.deepEqual(result, {
    ok: true,
    data: [
      {
        id: "7",
        kind: "decision",
        title: "A report is waiting for you",
        body: "A report was submitted and is ready to review.",
        at: "2026-12-01T16:07:00.000Z",
        read: false,
        href: "/dashboard/reports/3",
      },
    ],
  });
});

test("a row with no usable link falls back to the dashboard, never to an off-site address", async () => {
  const api = createNotificationsApi(
    clientFor({
      "GET /notifications": {
        ok: true,
        data: {
          items: [
            {
              ...dto,
              id: 8,
              metadata: { kind: "x", href: "https://evil.example/x" },
            },
            { ...dto, id: 9, metadata: {} },
          ],
          total: 2,
          page: 1,
          limit: 20,
        },
      },
    }),
  );
  const result = await api.list();
  assert.equal(result.ok, true);
  if (result.ok)
    assert.deepEqual(
      result.data.map((n) => n.href),
      ["/dashboard", "/dashboard"],
    );
});

test("the unread count comes from its own route", async () => {
  const api = createNotificationsApi(
    clientFor({
      "GET /notifications/unread-count": { ok: true, data: { count: 3 } },
    }),
  );
  assert.deepEqual(await api.unread(), { ok: true, data: 3 });
});

test("marking one read and marking all read hit the documented routes", async () => {
  const calls: Call[] = [];
  const api = createNotificationsApi(
    clientFor(
      {
        "PATCH /notifications/7/read": { ok: true, data: { updated: true } },
        "POST /notifications/read-all": { ok: true, data: { message: "ok" } },
      },
      calls,
    ),
  );
  await api.markRead("7");
  await api.markAllRead();
  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.path}`),
    ["PATCH /notifications/7/read", "POST /notifications/read-all"],
  );
});

test("a failed list passes the server message through", async () => {
  const api = createNotificationsApi(
    clientFor({
      "GET /notifications": { ok: false, message: "Sign in again." },
    }),
  );
  assert.deepEqual(await api.list(), { ok: false, message: "Sign in again." });
});

test("the audit read asks for the Workspace's own trail and keeps the server's rows as they are", async () => {
  const rows = [
    {
      id: "4",
      action: "report.submitted",
      target: "report:3",
      summary: "Report 3 submitted",
      actorName: "Sam Qa",
      createdAt: "2026-12-01T16:07:00.000Z",
    },
  ];
  const calls: Call[] = [];
  const api = createAuditApi(
    clientFor(
      { "GET /workspaces/3/audit?limit=50": { ok: true, data: rows } },
      calls,
    ),
  );
  assert.deepEqual(await api.list("3"), { ok: true, data: rows });
  assert.equal(calls[0]?.path, "/workspaces/3/audit?limit=50");
});

test("a refused audit read (403 for a non-Admin) passes the message through", async () => {
  const api = createAuditApi(
    clientFor({
      "GET /workspaces/3/audit?limit=50": {
        ok: false,
        message: "You do not have access.",
      },
    }),
  );
  assert.deepEqual(await api.list("3"), {
    ok: false,
    message: "You do not have access.",
  });
});
