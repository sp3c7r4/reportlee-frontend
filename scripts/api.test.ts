import assert from "node:assert/strict";
import { test } from "node:test";
import { type ClientDeps, createClient } from "../src/lib/api.ts";
import { TOKENS_KEY, type TokenStorage } from "../src/lib/tokens.ts";

/* @info - The client owns the only retry in the app, so these tests are about what it
   must never do: refresh twice, retry a request that already failed after a refresh,
   or hand a screen an envelope instead of a payload. */

const PAIR = { accessToken: "access-1", refreshToken: "refresh-1" };

function memory(initial: Record<string, string> = {}): TokenStorage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

type Call = { url: string; method: string; auth: string | null; body: unknown };

function recorder(handler: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    const call: Call = {
      url: String(input),
      method: init?.method ?? "GET",
      auth: headers.get("authorization"),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    calls.push(call);
    return handler(call);
  }) as typeof fetch;
  return { calls, fetchImpl };
}

function client(overrides: Partial<ClientDeps> & { fetch: typeof fetch }) {
  const storage =
    overrides.storage ?? memory({ [TOKENS_KEY]: JSON.stringify(PAIR) });
  return createClient({
    baseUrl: "http://api.test/api/v1",
    storage,
    ...overrides,
  });
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

test("the stored access token is sent as a bearer", async () => {
  const { calls, fetchImpl } = recorder(() =>
    json({ success: true, data: { id: "1" } }),
  );
  const api = client({ fetch: fetchImpl });

  const result = await api.get<{ id: string }>("/reports");

  assert.deepEqual(result, { ok: true, data: { id: "1" } });
  assert.equal(calls[0].auth, "Bearer access-1");
  assert.equal(calls[0].url, "http://api.test/api/v1/reports");
});

test("a public call carries no bearer even with tokens stored", async () => {
  const { calls, fetchImpl } = recorder(() =>
    json({ success: true, data: { token: "t" } }),
  );
  const api = client({ fetch: fetchImpl });

  await api.post("/auth/login", { email: "a@example.com", loginType: "otp" });

  assert.equal(calls[0].auth, null);
});

test("every public path is public", async () => {
  const { calls, fetchImpl } = recorder(() =>
    json({ success: true, data: { token: "t" } }),
  );
  const api = client({ fetch: fetchImpl });

  for (const path of [
    "/auth/login",
    "/auth/signup",
    "/auth/refresh",
    "/auth/forgot-password",
  ]) {
    await api.post(path, {});
  }

  assert.deepEqual(
    calls.map((call) => call.auth),
    [null, null, null, null],
  );
});

test("a wrong password does not end an existing session", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(PAIR) });
  let signedOut = 0;
  const { calls, fetchImpl } = recorder(() =>
    json(
      { success: false, error: { message: "Invalid email or password" } },
      401,
    ),
  );
  const api = client({
    fetch: fetchImpl,
    storage,
    onUnauthorized: () => signedOut++,
  });

  const result = await api.post("/auth/login", { email: "a@example.com" });

  assert.equal(result.ok, false);
  assert.equal(storage.getItem(TOKENS_KEY), JSON.stringify(PAIR));
  assert.equal(signedOut, 0);
  assert.equal(calls.filter((c) => c.url.endsWith("/auth/refresh")).length, 0);
});

test("an expired verification code does not end an existing session", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(PAIR) });
  let signedOut = 0;
  const { calls, fetchImpl } = recorder(() =>
    json({ success: false, error: { message: "Token expired" } }, 401),
  );
  const api = client({
    fetch: fetchImpl,
    storage,
    onUnauthorized: () => signedOut++,
  });

  const result = await api.post(
    "/auth/reset-password",
    { password: "TestPass456!" },
    { token: "flow-token" },
  );

  assert.equal(result.ok, false);
  assert.equal(storage.getItem(TOKENS_KEY), JSON.stringify(PAIR));
  assert.equal(signedOut, 0);
  assert.equal(calls.filter((c) => c.url.endsWith("/auth/refresh")).length, 0);
});

test("an explicit token wins over the stored one", async () => {
  const { calls, fetchImpl } = recorder(() =>
    json({ success: true, data: {} }),
  );
  const api = client({ fetch: fetchImpl });

  await api.post(
    "/auth/verify-email",
    { otp: "123456" },
    { token: "flow-token" },
  );

  assert.equal(calls[0].auth, "Bearer flow-token");
});

test("the envelope is unwrapped", async () => {
  const { fetchImpl } = recorder(() =>
    json({ timestamp: "t", status: 200, success: true, data: [1, 2] }),
  );
  const api = client({ fetch: fetchImpl });

  assert.deepEqual(await api.get("/reports"), { ok: true, data: [1, 2] });
});

test("a field map becomes fieldErrors and a message", async () => {
  const { fetchImpl } = recorder(() =>
    json(
      {
        success: false,
        error: { email: "Invalid email address", password: "Too short" },
      },
      400,
    ),
  );
  const api = client({ fetch: fetchImpl });

  const result = await api.post("/auth/signup", {});

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.deepEqual(result.fieldErrors, {
    email: "Invalid email address",
    password: "Too short",
  });
  assert.equal(result.message, "Invalid email address");
});

test("a message failure stays a message", async () => {
  const { fetchImpl } = recorder(() =>
    json(
      {
        success: false,
        error: { message: "Those details did not match an account." },
      },
      401,
    ),
  );
  const api = client({ fetch: fetchImpl, storage: memory() });

  const result = await api.post("/auth/login", {});

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.message, "Those details did not match an account.");
  assert.equal(result.fieldErrors, undefined);
});

test("an HTML failure does not throw", async () => {
  const { fetchImpl } = recorder(
    () => new Response("<html>500</html>", { status: 500 }),
  );
  const api = client({ fetch: fetchImpl });

  const result = await api.get("/reports");

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.message, /went wrong/i);
});

test("a network failure reads as a connection problem", async () => {
  const { fetchImpl } = recorder(() => {
    throw new TypeError("fetch failed");
  });
  const api = client({ fetch: fetchImpl });

  const result = await api.get("/reports");

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.message, /reach the server/i);
});

test("a 401 refreshes once and retries the call", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(PAIR) });
  let reportCalls = 0;
  const { calls, fetchImpl } = recorder((call) => {
    if (call.url.endsWith("/auth/refresh")) {
      return json({
        success: true,
        data: { accessToken: "access-2", refreshToken: "refresh-2" },
      });
    }
    reportCalls += 1;
    return reportCalls === 1
      ? json({ success: false, error: { message: "expired" } }, 401)
      : json({ success: true, data: { id: "9" } });
  });
  const api = client({ fetch: fetchImpl, storage });

  const result = await api.get<{ id: string }>("/reports");

  assert.deepEqual(result, { ok: true, data: { id: "9" } });
  assert.equal(calls.filter((c) => c.url.endsWith("/auth/refresh")).length, 1);
  assert.equal(calls.at(-1)?.auth, "Bearer access-2");
  assert.deepEqual(JSON.parse(storage.getItem(TOKENS_KEY) ?? "{}"), {
    accessToken: "access-2",
    refreshToken: "refresh-2",
  });
});

test("three calls that fail at once share one refresh", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(PAIR) });
  const seen = new Set<string>();
  const { calls, fetchImpl } = recorder((call) => {
    if (call.url.endsWith("/auth/refresh")) {
      return json({
        success: true,
        data: { accessToken: "access-2", refreshToken: "refresh-2" },
      });
    }
    if (call.auth === "Bearer access-2") {
      return json({ success: true, data: { id: call.url.split("/").pop() } });
    }
    seen.add(call.url);
    return json({ success: false, error: { message: "expired" } }, 401);
  });
  const api = client({ fetch: fetchImpl, storage });

  const results = await Promise.all([
    api.get("/reports/a"),
    api.get("/reports/b"),
    api.get("/reports/c"),
  ]);

  assert.equal(calls.filter((c) => c.url.endsWith("/auth/refresh")).length, 1);
  assert.deepEqual(
    results.map((r) => (r.ok ? r.data : r.message)),
    [{ id: "a" }, { id: "b" }, { id: "c" }],
  );
});

test("a dead refresh clears the store and reports the failure once", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(PAIR) });
  let signedOut = 0;
  const { calls, fetchImpl } = recorder((call) => {
    if (call.url.endsWith("/auth/refresh")) {
      return json({ success: false, error: { message: "No session." } }, 401);
    }
    return json({ success: false, error: { message: "expired" } }, 401);
  });
  const api = client({
    fetch: fetchImpl,
    storage,
    onUnauthorized: () => signedOut++,
  });

  const result = await api.get("/reports");

  assert.equal(result.ok, false);
  assert.equal(storage.getItem(TOKENS_KEY), null);
  assert.equal(signedOut, 1);
  assert.equal(calls.filter((c) => c.url.endsWith("/reports")).length, 1);
});

test("a 401 after a successful refresh gives up instead of looping", async () => {
  const storage = memory({ [TOKENS_KEY]: JSON.stringify(PAIR) });
  let signedOut = 0;
  const { calls, fetchImpl } = recorder((call) => {
    if (call.url.endsWith("/auth/refresh")) {
      return json({
        success: true,
        data: { accessToken: "access-2", refreshToken: "refresh-2" },
      });
    }
    return json({ success: false, error: { message: "still expired" } }, 401);
  });
  const api = client({
    fetch: fetchImpl,
    storage,
    onUnauthorized: () => signedOut++,
  });

  const result = await api.get("/reports");

  assert.equal(result.ok, false);
  assert.equal(calls.filter((c) => c.url.endsWith("/auth/refresh")).length, 1);
  assert.equal(calls.filter((c) => c.url.endsWith("/reports")).length, 2);
  /* The retry proved the new token is dead too, so the pair must go: a session that
   * cannot make one call is not a session. */
  assert.equal(storage.getItem(TOKENS_KEY), null);
  assert.equal(signedOut, 1);
});
