import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  hasTokens,
  setTokens,
  TOKENS_KEY,
} from "../src/lib/tokens.ts";

function fakeWindow(): Record<string, string> {
  const data: Record<string, string> = {};
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => data[k] ?? null,
      setItem: (k: string, v: string) => {
        data[k] = v;
      },
      removeItem: (k: string) => {
        delete data[k];
      },
    },
  };
  return data;
}

describe("tokens", () => {
  afterEach(() => {
    clearTokens();
    delete (globalThis as { window?: unknown }).window;
  });

  it("survives a reload: a fresh read finds what was stored", () => {
    const data = fakeWindow();
    setTokens({ accessToken: "a1", refreshToken: "r1" });
    assert.ok(data[TOKENS_KEY], "written to storage");
    assert.equal(getAccessToken(), "a1");
    assert.equal(getRefreshToken(), "r1");
    assert.equal(hasTokens(), true);
  });

  it("treats a partial pair in storage as no session", () => {
    const data = fakeWindow();
    data[TOKENS_KEY] = JSON.stringify({ accessToken: "only" });
    assert.equal(hasTokens(), false);
    assert.equal(getAccessToken(), null);
  });

  it("clearTokens removes the stored pair", () => {
    const data = fakeWindow();
    setTokens({ accessToken: "a", refreshToken: "r" });
    clearTokens();
    assert.equal(data[TOKENS_KEY], undefined);
    assert.equal(hasTokens(), false);
  });

  it("falls back to memory without a window", () => {
    setTokens({ accessToken: "a", refreshToken: "r" });
    assert.equal(hasTokens(), true);
  });
});
