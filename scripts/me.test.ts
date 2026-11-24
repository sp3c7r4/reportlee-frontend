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
  assert.equal(result.data.active, null);
});

test("the active membership is the last workspace when it is still one of theirs", async () => {
  const me = createMe(fake({ ok: true, data: MEMBERSHIPS }));
  const result = await me.fetchMemberships();
  if (!result.ok) return assert.fail("expected a session");
  assert.equal(result.data.active?.workspace.id, "7");
  assert.equal(result.data.active?.membership.role, "staff");
});

test("two workspaces follow lastWorkspaceId, not the first row", async () => {
  const second = {
    id: "9",
    name: "Second",
    slug: "second",
    memberCount: 1,
    plan: "team",
    memberLimit: null,
    aiFeatures: true,
    timeZone: "UTC",
    locationTagging: false,
    readOnly: false,
  };
  const me = createMe(
    fake({
      ok: true,
      data: {
        ...MEMBERSHIPS,
        memberships: [
          MEMBERSHIPS.memberships[0],
          {
            ...MEMBERSHIPS.memberships[0],
            id: "4",
            workspaceId: "9",
            role: "admin",
            spaceId: null,
            space: null,
          },
        ],
        workspaces: [MEMBERSHIPS.workspaces[0], second],
        lastWorkspaceId: "9",
      },
    }),
  );

  const result = await me.fetchMemberships();
  if (!result.ok) return assert.fail("expected a session");
  assert.equal(result.data.active?.workspace.id, "9");
  assert.equal(result.data.active?.membership.role, "admin");
});

test("a stale last workspace falls back to the first membership", async () => {
  const me = createMe(
    fake({ ok: true, data: { ...MEMBERSHIPS, lastWorkspaceId: "999" } }),
  );
  const result = await me.fetchMemberships();
  if (!result.ok) return assert.fail("expected a session");
  assert.equal(result.data.active?.workspace.id, "7");
});

test("a failure is passed through unchanged", async () => {
  const me = createMe(fake({ ok: false, message: "Session expired." }));
  const result = await me.fetchMe();
  assert.deepEqual(result, { ok: false, message: "Session expired." });
});
