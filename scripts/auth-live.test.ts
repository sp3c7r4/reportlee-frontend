import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createAuth, type FlowStore } from "../src/lib/auth.ts";
import { TOKENS_KEY, type TokenStorage } from "../src/lib/tokens.ts";

/* @info - The auth calls decide whether a session exists, so every test here is
   about the token store: written once on success, written never on failure, and
   never written by a password reset. */

function memory(initial: Record<string, string> = {}): TokenStorage & {
  dump: () => Record<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
    dump: () => Object.fromEntries(data),
  };
}

function flowStore(): FlowStore & { current: () => unknown } {
  let held: unknown = null;
  return {
    read: () => held as never,
    write: (state) => {
      held = state;
    },
    clear: () => {
      held = null;
    },
    current: () => held,
  };
}

/** A client whose answers are a queue keyed by path. */
function clientFor(
  answers: Record<string, unknown>,
  calls: unknown[] = [],
): Client {
  const answer = (path: string) => {
    calls.push(path);
    return answers[path] ?? { ok: false, message: "unexpected path" };
  };
  return {
    get: async (path) => answer(path) as never,
    post: async (path) => answer(path) as never,
    put: async (path) => answer(path) as never,
    patch: async (path) => answer(path) as never,
    del: async (path) => answer(path) as never,
    setUnauthorizedHandler: () => {},
  };
}

const tokens = () => ({ accessToken: "access-1", refreshToken: "refresh-1" });

test("signing in stores the pair and greets by first name", async () => {
  const storage = memory();
  const auth = createAuth({
    client: clientFor({
      "/auth/login": {
        ok: true,
        data: { ...tokens(), user: { firstName: "Ada" } },
      },
    }),
    storage,
    flow: flowStore(),
  });

  const result = await auth.signIn("ada@example.com", "TestPass123!");

  assert.deepEqual(result, { ok: true, greeting: "Welcome back, Ada." });
  assert.deepEqual(JSON.parse(storage.getItem(TOKENS_KEY) ?? "{}"), tokens());
});

test("a failed sign-in stores nothing", async () => {
  const storage = memory();
  const auth = createAuth({
    client: clientFor({
      "/auth/login": {
        ok: false,
        message: "Those details did not match an account.",
      },
    }),
    storage,
    flow: flowStore(),
  });

  const result = await auth.signIn("ada@example.com", "WrongPass1!");

  assert.deepEqual(result, {
    ok: false,
    message: "Those details did not match an account.",
  });
  assert.equal(storage.getItem(TOKENS_KEY), null);
});

test("a code request hands back the verification token", async () => {
  const auth = createAuth({
    client: clientFor({
      "/auth/login": { ok: true, data: { token: "flow-1" } },
    }),
    storage: memory(),
    flow: flowStore(),
  });

  const result = await auth.requestSignInCode("ada@example.com");

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.token, "flow-1");
  assert.equal(typeof result.data.requestedAt, "number");
});

test("sign-up hands back the verification token", async () => {
  const auth = createAuth({
    client: clientFor({
      "/auth/signup": { ok: true, data: { token: "flow-2" } },
    }),
    storage: memory(),
    flow: flowStore(),
  });

  const result = await auth.signUp({
    firstName: "Ada",
    lastName: "Tester",
    email: "ada@example.com",
    password: "TestPass123!",
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.token, "flow-2");
});

test("a verified code establishes the session", async () => {
  const storage = memory();
  const flow = flowStore();
  flow.write({
    flow: "login",
    email: "ada@example.com",
    requestedAt: 1,
    token: "flow-1",
  });
  const auth = createAuth({
    client: clientFor({
      "/auth/verify-email": {
        ok: true,
        data: { ...tokens(), user: { firstName: "Ada" } },
      },
    }),
    storage,
    flow,
  });

  const result = await auth.verifyCode("123456");

  assert.deepEqual(result, { ok: true, data: { session: true } });
  assert.deepEqual(JSON.parse(storage.getItem(TOKENS_KEY) ?? "{}"), tokens());
});

test("a reset code stores no session and keeps its token for the reset", async () => {
  const storage = memory();
  const flow = flowStore();
  flow.write({
    flow: "reset",
    email: "ada@example.com",
    requestedAt: 1,
    token: "flow-1",
  });
  const auth = createAuth({
    client: clientFor({
      "/auth/verify-email": { ok: true, data: { accessToken: "reset-1" } },
    }),
    storage,
    flow,
  });

  const result = await auth.verifyCode("123456");

  assert.deepEqual(result, { ok: true, data: { session: false } });
  assert.equal(storage.getItem(TOKENS_KEY), null);
  assert.equal((flow.current() as { token?: string }).token, "reset-1");
});

test("setting a new password carries the reset token and stores nothing", async () => {
  const storage = memory();
  const flow = flowStore();
  flow.write({
    flow: "reset",
    email: "ada@example.com",
    requestedAt: 1,
    token: "reset-1",
  });
  const calls: unknown[] = [];
  const auth = createAuth({
    client: clientFor(
      { "/auth/reset-password": { ok: true, data: undefined } },
      calls,
    ),
    storage,
    flow,
  });

  const result = await auth.setNewPassword("TestPass456!");

  assert.equal(result.ok, true);
  assert.deepEqual(calls, ["/auth/reset-password"]);
  assert.equal(storage.getItem(TOKENS_KEY), null);
});

test("signing out clears the pair even when the server call fails", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(tokens()) });
  const auth = createAuth({
    client: clientFor({
      "/auth/logout": { ok: false, message: "Server is down." },
    }),
    storage,
    flow: flowStore(),
  });

  await auth.signOut();

  assert.equal(storage.getItem(TOKENS_KEY), null);
});

test("a reset code leaves an existing session alone", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(tokens()) });
  const flow = flowStore();
  flow.write({
    flow: "reset",
    email: "ada@example.com",
    requestedAt: 1,
    token: "flow-1",
  });
  const auth = createAuth({
    client: clientFor({
      "/auth/verify-email": { ok: true, data: { accessToken: "reset-1" } },
    }),
    storage,
    flow,
  });

  const result = await auth.verifyCode("123456");

  assert.deepEqual(result, { ok: true, data: { session: false } });
  // The pair that was there before the reset is still there.
  assert.deepEqual(JSON.parse(storage.getItem(TOKENS_KEY) ?? "{}"), tokens());
  assert.equal((flow.current() as { token?: string }).token, "reset-1");
});

test("a failed sign-in leaves an existing pair alone", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(tokens()) });
  const auth = createAuth({
    client: clientFor({
      "/auth/login": { ok: false, message: "Invalid email or password" },
    }),
    storage,
    flow: flowStore(),
  });

  await auth.signIn("ada@example.com", "WrongPass1!");

  assert.deepEqual(JSON.parse(storage.getItem(TOKENS_KEY) ?? "{}"), tokens());
});

test("a verification with no token at all is a failure, not a reset", async () => {
  const flow = flowStore();
  flow.write({
    flow: "login",
    email: "ada@example.com",
    requestedAt: 1,
    token: "flow-1",
  });
  const auth = createAuth({
    client: clientFor({ "/auth/verify-email": { ok: true, data: {} } }),
    storage: memory(),
    flow,
  });

  const result = await auth.verifyCode("123456");

  assert.equal(result.ok, false);
});

test("a field failure keeps its field errors", async () => {
  const auth = createAuth({
    client: clientFor({
      "/auth/signup": {
        ok: false,
        message: "Invalid email address",
        fieldErrors: { email: "Invalid email address" },
      },
    }),
    storage: memory(),
    flow: flowStore(),
  });

  const result = await auth.signUp({
    firstName: "Ada",
    lastName: "Tester",
    email: "not-an-email",
    password: "TestPass123!",
  });

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.fieldErrors?.email, "Invalid email address");
});

test("a request with no flow token is refused before it reaches the network", async () => {
  const calls: unknown[] = [];
  const auth = createAuth({
    client: clientFor({}, calls),
    storage: memory(),
    flow: flowStore(),
  });

  const result = await auth.verifyCode("123456");

  assert.equal(result.ok, false);
  assert.deepEqual(calls, []);
});
