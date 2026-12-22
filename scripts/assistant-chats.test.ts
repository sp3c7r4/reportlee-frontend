import assert from "node:assert/strict";
import { test } from "node:test";
import {
  age,
  chatTitle,
  greeting,
  loadChats,
  MAX_CHATS,
  saveChats,
  topicsFor,
} from "../src/lib/assistant-chats.ts";

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};

test("chats round trip per person and never mix", () => {
  const s = memory();
  const chat = {
    id: "1",
    title: "Hi",
    updatedAt: 5,
    turns: [{ id: "a", role: "you" as const, text: "hi" }],
  };
  saveChats(s, "7", [chat]);
  assert.deepEqual(loadChats(s, "7"), [chat]);
  assert.deepEqual(loadChats(s, "8"), []);
});

test("bad or blocked storage means no history, never a throw", () => {
  const broken = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("full");
    },
  };
  assert.deepEqual(loadChats(broken, "7"), []);
  saveChats(broken, "7", []);
  const s = memory();
  s.setItem("reportlee.assistant.chats.7", "{not json");
  assert.deepEqual(loadChats(s, "7"), []);
  s.setItem(
    "reportlee.assistant.chats.7",
    JSON.stringify([{ id: 1 }, "x", null]),
  );
  assert.deepEqual(loadChats(s, "7"), []);
  assert.deepEqual(loadChats(null, "7"), []);
});

test("only the newest chats are kept", () => {
  const s = memory();
  const many = Array.from({ length: MAX_CHATS + 5 }, (_, i) => ({
    id: String(i),
    title: "t",
    updatedAt: i,
    turns: [],
  }));
  saveChats(s, "7", many);
  assert.equal(loadChats(s, "7").length, MAX_CHATS);
});

test("titles are the first question, shortened", () => {
  assert.equal(chatTitle("  hi   there "), "hi there");
  assert.equal(chatTitle("x".repeat(80)).length, 48);
  assert.equal(chatTitle("   "), "New chat");
});

test("age, greeting and topics read plainly", () => {
  assert.equal(age(0, 30_000), "now");
  assert.equal(age(0, 5 * 60_000), "5m");
  assert.equal(age(0, 3 * 3_600_000), "3h");
  assert.equal(age(0, 2 * 86_400_000), "2d");
  const g = greeting("Hana", new Date(2026, 11, 22, 9, 0));
  assert.match(g, /^Good morning, Hana\. .+\?$/);
  assert.match(greeting(null, new Date(2026, 11, 22, 23, 0)), /^Hello\. .+\?$/);
  assert.equal(
    topicsFor("staff").some((t) => t.teamOnly),
    false,
  );
  assert.equal(
    topicsFor("head").some((t) => t.teamOnly),
    true,
  );
});
