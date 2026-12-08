import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createWorkspaces } from "../src/lib/workspaces.ts";

/* @info - Step one is the only call in the flow that cannot be skipped, so these tests pin
   the path, the body and the failure straight through: a screen that thinks a Workspace was
   created when the server refused it sends the person into the no-membership gate again. */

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

const CREATED = {
  workspace: { id: "7", name: "Meridian", slug: "meridian" },
  membership: { id: "9", workspaceId: "7", role: "admin" },
};

test("create posts the name and the slug and answers the pair", async () => {
  const calls: Call[] = [];
  const workspaces = createWorkspaces(
    clientFor({ "POST /workspaces": { ok: true, data: CREATED } }, calls),
  );

  const result = await workspaces.create("Meridian", "meridian");

  assert.deepEqual(calls, [
    {
      method: "POST",
      path: "/workspaces",
      body: { name: "Meridian", slug: "meridian" },
    },
  ]);
  assert.deepEqual(result, { ok: true, data: CREATED });
});

test("a refused create keeps the server's message", async () => {
  const workspaces = createWorkspaces(
    clientFor({
      "POST /workspaces": {
        ok: false,
        message: "That address is already taken.",
        fieldErrors: { slug: "That address is already taken." },
      },
    }),
  );

  const result = await workspaces.create("Meridian", "meridian");

  assert.equal(result.ok, false);
  assert.equal(
    result.ok === false ? result.message : "",
    "That address is already taken.",
  );
  assert.equal(
    result.ok === false ? result.fieldErrors?.slug : "",
    "That address is already taken.",
  );
});

test("slugAvailable asks for the encoded slug and reports a free one", async () => {
  const calls: Call[] = [];
  const workspaces = createWorkspaces(
    clientFor(
      {
        "GET /workspaces/slug-available?slug=meridian%20labs": {
          ok: true,
          data: { available: true },
        },
      },
      calls,
    ),
  );

  const result = await workspaces.slugAvailable("meridian labs");

  assert.deepEqual(calls, [
    {
      method: "GET",
      path: "/workspaces/slug-available?slug=meridian%20labs",
      body: undefined,
    },
  ]);
  assert.deepEqual(result, { ok: true, data: { available: true } });
});

test("slugAvailable carries every reason the server gives", async () => {
  for (const reason of ["taken", "reserved", "invalid"] as const) {
    const workspaces = createWorkspaces(
      clientFor({
        "GET /workspaces/slug-available?slug=x": {
          ok: true,
          data: { available: false, reason },
        },
      }),
    );

    const result = await workspaces.slugAvailable("x");

    assert.deepEqual(result, { ok: true, data: { available: false, reason } });
  }
});
