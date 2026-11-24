import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createMembers } from "../src/lib/members.ts";

/* @info - These calls are the only thing standing between a screen and a lie: an action
   that answers ok while writing nothing. So each test asserts the path, the body and the
   failure, not just the type. */

type Call = { method: string; path: string; body: unknown };

function clientFor(
  answers: Record<string, unknown>,
  calls: Call[] = [],
): Client {
  const answer = (method: string) => async (path: string, body?: unknown) => {
    calls.push({ method, path, body });
    return (answers[`${method} ${path}`] ??
      answers[path] ?? {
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

const ROSTER = [
  {
    membershipId: "3",
    name: "Ada Tester",
    role: "staff",
    space: "Engineering",
    spaceId: "5",
    active: true,
    joinedAt: "2026-01-01T00:00:00.000Z",
    email: "ada.tester@example.com",
  },
];

test("the roster is read from the workspace's members", async () => {
  const calls: Call[] = [];
  const api = createMembers(
    clientFor(
      { "GET /workspaces/1/members": { ok: true, data: ROSTER } },
      calls,
    ),
  );

  const result = await api.listMembers("1");

  assert.deepEqual(result, { ok: true, data: ROSTER });
  assert.deepEqual(calls, [
    { method: "GET", path: "/workspaces/1/members", body: undefined },
  ]);
});

test("a missing roster is an empty list", async () => {
  const api = createMembers(
    clientFor({ "GET /workspaces/1/members": { ok: true, data: null } }),
  );
  assert.deepEqual(await api.listMembers("1"), { ok: true, data: [] });
});

test("a failed roster keeps its message", async () => {
  const api = createMembers(
    clientFor({
      "GET /workspaces/1/members": {
        ok: false,
        message: "You do not have access.",
      },
    }),
  );
  assert.deepEqual(await api.listMembers("1"), {
    ok: false,
    message: "You do not have access.",
  });
});

test("an invitation sends exactly the rows it was given", async () => {
  const calls: Call[] = [];
  const api = createMembers(
    clientFor(
      { "POST /workspaces/1/invitations": { ok: true, data: [] } },
      calls,
    ),
  );

  await api.inviteMembers("1", [
    { email: "new@example.com", role: "staff", spaceId: "5" },
  ]);

  assert.deepEqual(calls[0].body, {
    invitations: [{ email: "new@example.com", role: "staff", spaceId: "5" }],
  });
});

test("a revoke is a delete on that invitation", async () => {
  const calls: Call[] = [];
  const api = createMembers(
    clientFor(
      { "DELETE /workspaces/1/invitations/9": { ok: true, data: null } },
      calls,
    ),
  );

  await api.revokeInvitation("1", "9");

  assert.deepEqual(calls, [
    { method: "DELETE", path: "/workspaces/1/invitations/9", body: undefined },
  ]);
});

test("a member update sends only the fields it was given", async () => {
  const calls: Call[] = [];
  const api = createMembers(
    clientFor(
      { "PATCH /workspaces/1/members/3": { ok: true, data: ROSTER[0] } },
      calls,
    ),
  );

  await api.updateMember("1", "3", { spaceId: "6" });

  assert.deepEqual(calls[0].body, { spaceId: "6" });
});

test("a space patch can archive without a name", async () => {
  const calls: Call[] = [];
  const api = createMembers(
    clientFor(
      { "PATCH /workspaces/1/spaces/2": { ok: true, data: {} } },
      calls,
    ),
  );

  await api.updateSpace("1", "2", { archived: true });

  assert.deepEqual(calls[0].path, "/workspaces/1/spaces/2");
  assert.deepEqual(calls[0].body, { archived: true });
});

test("a seat limit failure reaches the screen as the API worded it", async () => {
  const api = createMembers(
    clientFor({
      "POST /workspaces/1/invitations": {
        ok: false,
        message: "This plan has 10 seats and all of them are used.",
      },
    }),
  );

  const result = await api.inviteMembers("1", [
    { email: "new@example.com", role: "staff" },
  ]);

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.message, /10 seats/);
});
