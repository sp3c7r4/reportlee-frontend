import assert from "node:assert/strict";
import { test } from "node:test";
import { frameState, pickActive } from "../src/lib/frame.ts";
import type { Session } from "../src/lib/me.ts";

/* @info - The frame's four real questions: which Workspace is active, and what to draw
   while the session is unknown, gone, empty or ready. All of it is a function of two
   results, so none of it needs a browser. */

const SESSION: Session = {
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
    {
      id: "4",
      userId: "18",
      workspaceId: "9",
      role: "admin",
      space: null,
      spaceId: null,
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
    {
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
    },
  ],
  lastWorkspaceId: "9",
};

const ME = { ok: true, data: { id: 18, firstName: "Ada", roles: ["member"] } };
const okSession = (overrides = {}) => ({
  ok: true,
  data: { ...SESSION, ...overrides },
});

test("the remembered Workspace wins", () => {
  const active = pickActive(SESSION);
  assert.equal(active?.workspace.id, "9");
  assert.equal(active?.membership.role, "admin");
});

test("a Workspace they have left falls back to the first", () => {
  const active = pickActive({ ...SESSION, lastWorkspaceId: "999" });
  assert.equal(active?.workspace.id, "7");
});

test("no membership is no active Workspace", () => {
  assert.equal(
    pickActive({ ...SESSION, memberships: [], workspaces: [] }),
    null,
  );
});

test("a membership with no matching workspace is no active Workspace", () => {
  assert.equal(pickActive({ ...SESSION, workspaces: [] }), null);
});

test("before either call answers, the frame is loading", () => {
  assert.deepEqual(
    frameState({ me: null, memberships: null, hasSession: true }),
    {
      kind: "loading",
    },
  );
});

test("one call still in flight is still loading", () => {
  assert.deepEqual(
    frameState({ me: ME as never, memberships: null, hasSession: true }),
    { kind: "loading" },
  );
});

test("both calls answered, the frame is ready", () => {
  const state = frameState({
    me: ME as never,
    memberships: okSession() as never,
    hasSession: true,
  });
  assert.equal(state.kind, "ready");
  if (state.kind !== "ready") return;
  assert.equal(state.user.name, "Ada Tester");
  assert.equal(state.active.workspace.id, "9");
  assert.equal(state.memberships.length, 2);
});

test("a verified person in no Workspace goes to setup", () => {
  const state = frameState({
    me: ME as never,
    memberships: okSession({
      memberships: [],
      workspaces: [],
      lastWorkspaceId: null,
    }) as never,
    hasSession: true,
  });
  assert.equal(state.kind, "no-membership");
});

test("a failure with no tokens left is signed out", () => {
  const state = frameState({
    me: { ok: false, message: "Unauthorised" } as never,
    memberships: { ok: false, message: "Unauthorised" } as never,
    hasSession: false,
  });
  assert.deepEqual(state, { kind: "signed-out" });
});

test("a failure with the tokens still there is a retry, not a sign-out", () => {
  const state = frameState({
    me: ME as never,
    memberships: {
      ok: false,
      message: "We could not reach the server.",
    } as never,
    hasSession: true,
  });
  assert.equal(state.kind, "failed");
  if (state.kind !== "failed") return;
  assert.match(state.message, /reach the server/);
});

test("memberships with no matching workspace is a retry, not a new account", () => {
  const state = frameState({
    me: ME as never,
    memberships: okSession({ workspaces: [] }) as never,
    hasSession: true,
  });
  assert.equal(state.kind, "failed");
});

test("an empty membership list is the only no-membership case", () => {
  const state = frameState({
    me: ME as never,
    memberships: okSession({ memberships: [], workspaces: [] }) as never,
    hasSession: true,
  });
  assert.equal(state.kind, "no-membership");
});
