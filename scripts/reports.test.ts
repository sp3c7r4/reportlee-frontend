import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createReports } from "../src/lib/reports.ts";

/** Records every call as {method, path, body} so a dropped field fails the test. */
type Call = { method: string; path: string; body: unknown };

function clientFor(
  answers: Record<string, unknown>,
  calls: Call[] = [],
): Client {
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
    put: answer("PUT"),
    patch: answer("PATCH"),
    del: answer("DELETE"),
    setUnauthorizedHandler: () => {},
  } as unknown as Client;
}

const content = {
  accomplishments: "<p>Shipped</p>",
  challenges: "",
  plans: "<p>More</p>",
  kpis: [{ name: "Reports reviewed", unit: "count", value: 4 }],
  attachments: [],
  taggedMembershipIds: ["7"],
  location: null,
};

test("the current period asks for the Workspace's calendar", async () => {
  const calls: Call[] = [];
  const api = createReports(clientFor({}, calls));

  await api.currentPeriod("6");

  assert.deepEqual(calls, [
    {
      method: "GET",
      path: "/reporting-periods/current?workspaceId=6",
      body: undefined,
    },
  ]);
});

test("the draft is asked for by period", async () => {
  const calls: Call[] = [];
  const api = createReports(clientFor({}, calls));

  await api.draft("3");

  assert.deepEqual(calls[0], {
    method: "GET",
    path: "/reports/draft?periodId=3",
    body: undefined,
  });
});

test("saving sends the period and every section", async () => {
  const calls: Call[] = [];
  const api = createReports(clientFor({}, calls));

  await api.saveDraft("3", content);

  assert.deepEqual(calls, [
    {
      method: "PATCH",
      path: "/reports/draft",
      body: { periodId: "3", ...content },
    },
  ]);
});

test("submitting posts to the report, not the period", async () => {
  const calls: Call[] = [];
  const api = createReports(clientFor({}, calls));

  await api.submit("12");

  assert.deepEqual(calls, [
    { method: "POST", path: "/reports/12/submit", body: {} },
  ]);
});

test("my own reports carry the Workspace and the paging", async () => {
  const calls: Call[] = [];
  const api = createReports(clientFor({}, calls));

  await api.myReports("6", { status: "draft", limit: 5 });

  assert.deepEqual(calls[0], {
    method: "GET",
    path: "/reports?workspaceId=6&status=draft&limit=5",
    body: undefined,
  });
});

test("the review list asks the Workspace, not the caller", async () => {
  const calls: Call[] = [];
  const api = createReports(clientFor({}, calls));

  await api.reviewList("6", { periodId: "3" });

  assert.equal(calls[0].path, "/workspaces/6/reports?periodId=3");
});

test("a null list is an empty list, not a failure", async () => {
  const api = createReports(
    clientFor({ "GET /workspaces/6/reports": { ok: true, data: null } }),
  );

  assert.deepEqual(await api.reviewList("6"), { ok: true, data: [] });
});

test("a failure reaches the screen with the server's words", async () => {
  const api = createReports(
    clientFor({
      "GET /workspaces/6/reports": {
        ok: false,
        message: "You are not a member of this Workspace.",
      },
    }),
  );

  assert.deepEqual(await api.reviewList("6"), {
    ok: false,
    message: "You are not a member of this Workspace.",
  });
});

test("one report asks for its own id", async () => {
  const calls: Call[] = [];
  const api = createReports(
    clientFor(
      {
        "GET /reports/12": { ok: true, data: { id: "12" } },
      },
      calls,
    ),
  );

  assert.deepEqual(await api.one("12"), { ok: true, data: { id: "12" } });
  assert.equal(calls[0].path, "/reports/12");
});

test("send saves the draft, then submits the id the server gave back", async () => {
  const calls: Call[] = [];
  const reports = createReports(
    clientFor(
      {
        "PATCH /reports/draft": { ok: true, data: { id: "41" } },
        "POST /reports/41/submit": { ok: true, data: { id: "41" } },
      },
      calls,
    ),
  );
  const result = await reports.send("9", content);
  assert.equal(result.ok, true);
  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.path}`),
    ["PATCH /reports/draft", "POST /reports/41/submit"],
  );
  assert.deepEqual(calls[0].body, { periodId: "9", ...content });
});

test("send does not submit when the save fails, and passes the message through", async () => {
  const calls: Call[] = [];
  const reports = createReports(
    clientFor(
      {
        "PATCH /reports/draft": {
          ok: false,
          message: "Write at least 50 characters.",
        },
      },
      calls,
    ),
  );
  const result = await reports.send("9", content);
  assert.deepEqual(result, {
    ok: false,
    message: "Write at least 50 characters.",
  });
  assert.equal(calls.length, 1);
});

test("send reports a submit refusal and keeps the saved draft id out of the message", async () => {
  const reports = createReports(
    clientFor({
      "PATCH /reports/draft": { ok: true, data: { id: "41" } },
      "POST /reports/41/submit": { ok: false, message: "Already submitted." },
    }),
  );
  assert.deepEqual(await reports.send("9", content), {
    ok: false,
    message: "Already submitted.",
  });
});

test("an empty draft comes back as null, not as a failure", async () => {
  const reports = createReports(
    clientFor({ "GET /reports/draft?periodId=9": { ok: true, data: null } }),
  );
  assert.deepEqual(await reports.draft("9"), { ok: true, data: null });
});

test("a decision posts the decision and the reason to the report's review route", async () => {
  const calls: Call[] = [];
  const reports = createReports(
    clientFor(
      {
        "POST /reports/41/review": {
          ok: true,
          data: { id: "41", reviewStatus: "rejected" },
        },
      },
      calls,
    ),
  );
  const result = await reports.review("41", {
    decision: "changes_requested",
    comment: "Add the numbers.",
  });
  assert.equal(result.ok, true);
  assert.deepEqual(calls[0], {
    method: "POST",
    path: "/reports/41/review",
    body: { decision: "changes_requested", comment: "Add the numbers." },
  });
});

test("an approval sends no comment key, and a refusal passes the message through", async () => {
  const calls: Call[] = [];
  const reports = createReports(
    clientFor(
      {
        "POST /reports/41/review": {
          ok: false,
          message: "This report already has a decision.",
        },
      },
      calls,
    ),
  );
  const result = await reports.review("41", { decision: "approved" });
  assert.deepEqual(result, {
    ok: false,
    message: "This report already has a decision.",
  });
  assert.deepEqual(calls[0]?.body, { decision: "approved" });
});

test("savedAttachments drops files still uploading or failed and keeps the key", async () => {
  const { savedAttachments } = await import("../src/lib/reports.ts");
  const out = savedAttachments([
    {
      name: "a.pdf",
      size: 1,
      type: "application/pdf",
      uploaded: true,
      key: "k1",
    },
    {
      name: "b.pdf",
      size: 1,
      type: "application/pdf",
      uploaded: false,
      progress: 40,
    },
    {
      name: "c.pdf",
      size: 1,
      type: "application/pdf",
      uploaded: false,
      error: "x",
    },
  ]);
  assert.deepEqual(out, [
    {
      name: "a.pdf",
      size: 1,
      type: "application/pdf",
      uploaded: true,
      key: "k1",
    },
  ]);
});
