import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clearTokens,
  hasSession,
  readTokens,
  TOKENS_KEY,
  type TokenStorage,
  writeTokens,
} from "../src/lib/tokens.ts";

/* @info - The token store is the one place a credential lands, so the failure cases
   matter more than the happy one: a blocked storage, a corrupt value and half a pair
   must all read as "signed out", never as a session with a hole in it. */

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

const PAIR = { accessToken: "access-1", refreshToken: "refresh-1" };

test("a written pair reads back", () => {
  const storage = memory();
  assert.equal(writeTokens(storage, PAIR), true);
  assert.deepEqual(readTokens(storage), PAIR);
});

test("an empty store is signed out", () => {
  assert.equal(readTokens(memory()), null);
});

test("a corrupt value is signed out, not a crash", () => {
  assert.equal(readTokens(memory({ [TOKENS_KEY]: "{not json" })), null);
  assert.equal(readTokens(memory({ [TOKENS_KEY]: "null" })), null);
  assert.equal(readTokens(memory({ [TOKENS_KEY]: '"a string"' })), null);
});

test("half a pair is not a pair", () => {
  const noRefresh = memory({
    [TOKENS_KEY]: JSON.stringify({ accessToken: "a" }),
  });
  const noAccess = memory({
    [TOKENS_KEY]: JSON.stringify({ refreshToken: "r" }),
  });
  const empty = memory({
    [TOKENS_KEY]: JSON.stringify({ accessToken: "", refreshToken: "r" }),
  });
  assert.equal(readTokens(noRefresh), null);
  assert.equal(readTokens(noAccess), null);
  assert.equal(readTokens(empty), null);
});

test("a blocked storage reads as signed out and does not throw", () => {
  const blocked: TokenStorage = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {
      throw new Error("blocked");
    },
  };
  assert.equal(readTokens(blocked), null);
  assert.equal(writeTokens(blocked, PAIR), false);
  assert.doesNotThrow(() => clearTokens(blocked));
});

test("no storage at all is signed out", () => {
  assert.equal(readTokens(null), null);
  assert.equal(writeTokens(null, PAIR), false);
  assert.doesNotThrow(() => clearTokens(null));
});

test("clearing twice is fine, and leaves other keys alone", () => {
  const storage = memory({ "reportlee.theme": "dark" });
  writeTokens(storage, PAIR);
  clearTokens(storage);
  clearTokens(storage);
  assert.equal(readTokens(storage), null);
  assert.equal(storage.dump()["reportlee.theme"], "dark");
});

test("hasSession answers the frame's question", () => {
  assert.equal(hasSession(memory()), false);
  assert.equal(
    hasSession(memory({ [TOKENS_KEY]: JSON.stringify(PAIR) })),
    true,
  );
});
