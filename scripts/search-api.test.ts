import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createSearchApi } from "../src/lib/search.ts";

type Call = { method: string; path: string };

const clientFor = (answers: Record<string, unknown>, calls: Call[] = []) =>
  ({
    get: async (path: string) => {
      calls.push({ method: "GET", path });
      return (answers[`GET ${path}`] ?? {
        ok: false,
        message: "unexpected path",
      }) as never;
    },
  }) as unknown as Client;

const dto = {
  reportId: "3",
  periodLabel: "Week of 30 November",
  authorName: "Sam Qa",
  snippet: "...cleared the harbour backlog...",
  submittedAt: "2026-12-01T16:07:00.000Z",
};

test("the query is encoded into the Workspace's search path", async () => {
  const calls: Call[] = [];
  const api = createSearchApi(
    clientFor(
      {
        "GET /workspaces/3/search?q=harbour%20audit&limit=20": {
          ok: true,
          data: [dto],
        },
      },
      calls,
    ),
  );
  const result = await api.reports("3", "  harbour audit  ");
  assert.equal(
    calls[0]?.path,
    "/workspaces/3/search?q=harbour%20audit&limit=20",
  );
  assert.equal(result.ok, true);
});

test("a hit becomes a row that links to the report and names who and when", async () => {
  const api = createSearchApi(
    clientFor({
      "GET /workspaces/3/search?q=harbour&limit=20": { ok: true, data: [dto] },
    }),
  );
  const result = await api.reports("3", "harbour");
  assert.deepEqual(result, {
    ok: true,
    data: [
      {
        id: "3",
        title: "Sam Qa, Week of 30 November",
        subtitle: "...cleared the harbour backlog...",
        href: "/dashboard/reports/3",
      },
    ],
  });
});

test("a query under two characters asks nothing and finds nothing", async () => {
  const calls: Call[] = [];
  const api = createSearchApi(clientFor({}, calls));
  assert.deepEqual(await api.reports("3", " a "), { ok: true, data: [] });
  assert.equal(calls.length, 0);
});

test("no rows is an empty list, and a failure passes the message through", async () => {
  const none = createSearchApi(
    clientFor({
      "GET /workspaces/3/search?q=zzz&limit=20": { ok: true, data: null },
    }),
  );
  assert.deepEqual(await none.reports("3", "zzz"), { ok: true, data: [] });
  const down = createSearchApi(
    clientFor({
      "GET /workspaces/3/search?q=zzz&limit=20": {
        ok: false,
        message: "Try again soon.",
      },
    }),
  );
  assert.deepEqual(await down.reports("3", "zzz"), {
    ok: false,
    message: "Try again soon.",
  });
});
