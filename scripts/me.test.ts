import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createMe } from "../src/lib/me.ts";

/* @info - The session's data source. A person with no membership is the case that
   decides where they land, so an empty list must be an empty list, not undefined. */

const ME = {
  id: 18,
  firstName: "Ada",
  lastName: "Tester",
  email: "ada.tester@example.com",
  roles: ["member"],
  onboarded: true,
};

const MEMBERSHIPS = {
  user: { id: "18", name: "Ada Tester", email: "ada.tester@example.com" },
  memberships: [
    {
      id: "3",
      userId: "18",
      workspaceId: "7",
      role: "staff",
      space: "Engineering",
      spaceId: "5",
    },
  ],
  workspaces: [
    {
      id: "7",
      name: "Acme",
      slug: "acme",
      memberCount: 4,
      plan: "starter",
      memberLimit: 10,
      aiFeatures: false,
      timeZone: "Africa/Lagos",
      locationTagging: false,
      readOnly: false,
    },
  ],
  lastWorkspaceId: "7",
};

function fake(result: unknown): Client {
  return {
    get: async () => result as never,
    post: async () => result as never,
    put: async () => result as never,
    patch: async () => result as never,
    del: async () => result as never,
    setUnauthorizedHandler: () => {},
  };
}

test("the person is read from /auth/me", async () => {
  const me = createMe(fake({ ok: true, data: ME }));
  const result = await me.fetchMe();
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.firstName, "Ada");
  assert.deepEqual(result.data.roles, ["member"]);
});

test("no membership is an empty list, not undefined", async () => {
  // Built without the three keys at all, so the defaults in me.ts are what answer.
  const me = createMe(fake({ ok: true, data: { user: MEMBERSHIPS.user } }));
  const result = await me.fetchMemberships();
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.data.memberships, []);
  assert.deepEqual(result.data.workspaces, []);
  assert.equal(result.data.lastWorkspaceId, null);
});

test("a failure is passed through unchanged", async () => {
  const me = createMe(fake({ ok: false, message: "Session expired." }));
  const result = await me.fetchMe();
  assert.deepEqual(result, { ok: false, message: "Session expired." });
});

test("recording the last workspace sends one body", async () => {
  const calls: unknown[] = [];
  const client = {
    get: async () => ({ ok: true, data: {} }) as never,
    post: async () => ({ ok: true, data: {} }) as never,
    put: async (path: string, body: unknown) => {
      calls.push({ path, body });
      return { ok: true, data: { lastWorkspaceId: "9" } } as never;
    },
    patch: async () => ({ ok: true, data: {} }) as never,
    del: async () => ({ ok: true, data: {} }) as never,
    setUnauthorizedHandler: () => {},
  };
  const me = createMe(client as never);

  const result = await me.setLastWorkspace("9");

  assert.deepEqual(result, { ok: true, data: undefined });
  assert.deepEqual(calls, [
    { path: "/me/last-workspace", body: { workspaceId: "9" } },
  ]);
});

test("a failed workspace write is passed through", async () => {
  const client = {
    get: async () => ({ ok: true, data: {} }) as never,
    post: async () => ({ ok: true, data: {} }) as never,
    put: async () => ({ ok: false, message: "Workspace not found." }) as never,
    patch: async () => ({ ok: true, data: {} }) as never,
    del: async () => ({ ok: true, data: {} }) as never,
    setUnauthorizedHandler: () => {},
  };
  const me = createMe(client as never);

  assert.deepEqual(await me.setLastWorkspace("999"), {
    ok: false,
    message: "Workspace not found.",
  });
});
