import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  displayStatus,
  SLUG_PATTERN,
  slugFrom,
} from "../src/lib/admin/blog.ts";
import { auditLabel } from "../src/lib/admin/operators.ts";
import { createClient } from "../src/lib/api.ts";
import { TOKENS_KEY, type TokenStorage } from "../src/lib/tokens.ts";

function memory(initial: Record<string, string>): TokenStorage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const ADMIN_KEY = "reportlee.admin.tokens";
const pair = (n: string) =>
  JSON.stringify({ accessToken: `a-${n}`, refreshToken: `r-${n}` });

test("the operator client sends the operator token, never the dashboard one", async () => {
  const seen: (string | null)[] = [];
  const api = createClient({
    baseUrl: "http://api.test/api/v1",
    storage: memory({ [TOKENS_KEY]: pair("dash"), [ADMIN_KEY]: pair("admin") }),
    tokensKey: ADMIN_KEY,
    fetch: (async (_u: unknown, init?: RequestInit) => {
      seen.push(new Headers(init?.headers).get("authorization"));
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
      });
    }) as typeof fetch,
  });
  await api.get("/admin/me");
  assert.deepEqual(seen, ["Bearer a-admin"]);
});

test("an operator 401 refreshes at the admin route and clears only the admin tokens", async () => {
  const urls: string[] = [];
  const storage = memory({
    [TOKENS_KEY]: pair("dash"),
    [ADMIN_KEY]: pair("admin"),
  });
  let signedOut = 0;
  const api = createClient({
    baseUrl: "http://api.test/api/v1",
    storage,
    tokensKey: ADMIN_KEY,
    refreshPath: "/admin/auth/refresh",
    publicPaths: ["/admin/auth/"],
    onUnauthorized: () => signedOut++,
    fetch: (async (url: unknown) => {
      urls.push(String(url));
      return new Response(
        JSON.stringify({ success: false, error: { message: "no" } }),
        { status: 401 },
      );
    }) as typeof fetch,
  });
  const result = await api.get("/admin/operators");
  assert.equal(result.ok, false);
  assert.ok(urls.includes("http://api.test/api/v1/admin/auth/refresh"));
  assert.ok(
    !urls.some((u) => u.endsWith("/auth/refresh") && !u.includes("/admin/")),
  );
  assert.equal(storage.getItem(ADMIN_KEY), null);
  assert.notEqual(storage.getItem(TOKENS_KEY), null);
  assert.equal(signedOut, 1);
});

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

test("no admin file imports the dashboard (platform-admin-console D5)", () => {
  const admin = [
    ...files("src/components/admin"),
    ...files("src/lib/admin"),
    ...files("src/app/(admin)"),
  ].filter((f) => /\.tsx?$/.test(f));
  const banned =
    /from "(@\/components\/(dashboard|reports|people|overview|review|tasks|assistant|notifications)|@\/lib\/(session|cookies|auth|me|reports|auth-simulator))/;
  for (const file of admin) {
    assert.doesNotMatch(readFileSync(file, "utf8"), banned, file);
  }
});

test("a future published post is Scheduled, a past one Published", () => {
  const now = Date.parse("2026-01-10T00:00:00Z");
  assert.equal(
    displayStatus(
      { status: "published", publishedAt: "2026-02-01T00:00:00Z" },
      now,
    ),
    "Scheduled",
  );
  assert.equal(
    displayStatus(
      { status: "published", publishedAt: "2026-01-01T00:00:00Z" },
      now,
    ),
    "Published",
  );
  assert.equal(
    displayStatus({ status: "draft", publishedAt: null }, now),
    "Draft",
  );
  assert.equal(
    displayStatus({ status: "archived", publishedAt: null }, now),
    "Archived",
  );
});

test("slugFrom always yields a valid slug", () => {
  for (const title of [
    "Hello, World!",
    "  Ünïcode  títle ",
    "!!!",
    "a".repeat(200),
  ]) {
    assert.match(slugFrom(title), SLUG_PATTERN, title);
  }
  assert.ok(slugFrom("a".repeat(200)).length <= 80);
});

test("an unknown audit action shows as it is", () => {
  assert.equal(auditLabel("blog.published"), "Post published");
  assert.equal(auditLabel("something.new"), "something.new");
});

test("an audit target reads as words, and none is the word None", async () => {
  const { auditTarget } = await import("../src/lib/admin/operators.ts");
  assert.equal(auditTarget("post:2"), "Post 2");
  assert.equal(auditTarget("user:5"), "User 5");
  assert.equal(auditTarget(null), "None");
});
