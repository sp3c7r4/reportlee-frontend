import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import {
  createInvitations,
  PENDING_INVITE_KEY,
  rememberInvite,
  takePendingInvitePath,
} from "../src/lib/invitations.ts";

const memory = (seed: Record<string, string> = {}) => {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

const TOKEN = "Vld6abcdefghijklmnopqrstuvwxyz0123456789ABC";

test("preview and accept post the token in the body to the documented paths", async () => {
  const calls: { path: string; body: unknown }[] = [];
  const client = {
    post: async (path: string, body: unknown) => {
      calls.push({ path, body });
      return { ok: true, data: {} };
    },
  } as unknown as Client;
  const inv = createInvitations(client);
  await inv.preview(TOKEN);
  await inv.accept(TOKEN);
  assert.deepEqual(calls, [
    { path: "/invitations/preview", body: { token: TOKEN } },
    { path: "/invitations/accept", body: { token: TOKEN } },
  ]);
});

test("a remembered invite comes back once as an /invite path", () => {
  const storage = memory();
  rememberInvite(storage, TOKEN);
  assert.equal(takePendingInvitePath(storage), `/invite/${TOKEN}`);
  assert.equal(takePendingInvitePath(storage), null);
});

test("a stored value that is not a token shape never becomes a redirect", () => {
  const storage = memory({ [PENDING_INVITE_KEY]: "https://evil.example/x" });
  assert.equal(takePendingInvitePath(storage), null);
  assert.equal(storage.getItem(PENDING_INVITE_KEY), null);
});

test("a malformed token is not remembered", () => {
  const storage = memory();
  rememberInvite(storage, "../dashboard");
  assert.equal(storage.getItem(PENDING_INVITE_KEY), null);
});

test("no storage means no return path", () => {
  assert.equal(takePendingInvitePath(null), null);
});
