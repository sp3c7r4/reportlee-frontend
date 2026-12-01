import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createCommentsApi } from "../src/lib/comments.ts";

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

const row = {
  id: "11",
  reportId: "3",
  authorMembershipId: "6",
  authorName: "Hana Qa",
  body: "Please add the figures.",
  createdAt: "2026-12-01T16:30:00.000Z",
};

test("the list becomes comments plus a name for each author, from the server", async () => {
  const api = createCommentsApi(
    clientFor({ "GET /reports/3/comments": { ok: true, data: [row] } }),
  );
  const result = await api.list("3");
  assert.deepEqual(result, {
    ok: true,
    data: {
      comments: [
        {
          id: "11",
          reportId: "3",
          authorMembershipId: "6",
          body: "Please add the figures.",
          at: "2026-12-01T16:30:00.000Z",
          kind: "comment",
        },
      ],
      names: { "6": "Hana Qa" },
    },
  });
});

test("an empty thread is an empty list, not a failure", async () => {
  const api = createCommentsApi(
    clientFor({ "GET /reports/3/comments": { ok: true, data: null } }),
  );
  assert.deepEqual(await api.list("3"), {
    ok: true,
    data: { comments: [], names: {} },
  });
});

test("posting sends only the body and returns the stored comment with its author name", async () => {
  const calls: Call[] = [];
  const api = createCommentsApi(
    clientFor({ "POST /reports/3/comments": { ok: true, data: row } }, calls),
  );
  const result = await api.post("3", "Please add the figures.");
  assert.deepEqual(calls[0], {
    method: "POST",
    path: "/reports/3/comments",
    body: { body: "Please add the figures." },
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.comment.id, "11");
    assert.equal(result.data.name, "Hana Qa");
  }
});

test("a refused post passes the server message through word for word", async () => {
  const api = createCommentsApi(
    clientFor({
      "POST /reports/3/comments": {
        ok: false,
        message: "Only a reviewer starts a thread. You can reply to one.",
      },
    }),
  );
  assert.deepEqual(await api.post("3", "Hello?"), {
    ok: false,
    message: "Only a reviewer starts a thread. You can reply to one.",
  });
});
