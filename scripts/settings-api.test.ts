import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client } from "../src/lib/api.ts";
import { createSettings, scheduleBody } from "../src/lib/settings.ts";

type Call = { method: string; path: string; body: unknown };

const clientFor = (answers: Record<string, unknown>, calls: Call[] = []) => {
  const answer = (method: string) => async (path: string, body?: unknown) => {
    calls.push({ method, path, body });
    return (answers[`${method} ${path}`] ?? {
      ok: false,
      message: "unexpected path",
    }) as never;
  };
  return {
    get: answer("GET"),
    put: answer("PUT"),
    post: answer("POST"),
    patch: answer("PATCH"),
    del: answer("DELETE"),
  } as unknown as Client;
};

const weekly = {
  cadence: "weekly" as const,
  weekday: "Friday",
  time: "16:00",
  timeZone: "UTC",
  dayOfMonth: null,
  lastDay: false,
};

test("a weekly body carries the weekday and no month fields", () => {
  assert.deepEqual(scheduleBody(weekly), {
    cadence: "weekly",
    weekday: "Friday",
    time: "16:00",
    timeZone: "UTC",
  });
});

test("a monthly body carries the day or last day, and no weekday", () => {
  assert.deepEqual(
    scheduleBody({ ...weekly, cadence: "monthly", weekday: "", dayOfMonth: 5 }),
    {
      cadence: "monthly",
      time: "16:00",
      timeZone: "UTC",
      dayOfMonth: 5,
      lastDay: false,
    },
  );
  assert.deepEqual(
    scheduleBody({
      ...weekly,
      cadence: "quarterly",
      weekday: "",
      dayOfMonth: null,
      lastDay: true,
    }),
    {
      cadence: "quarterly",
      time: "16:00",
      timeZone: "UTC",
      dayOfMonth: null,
      lastDay: true,
    },
  );
});

test("a daily body is only the time and the zone", () => {
  assert.deepEqual(
    scheduleBody({ ...weekly, cadence: "daily", weekday: "Monday" }),
    {
      cadence: "daily",
      time: "16:00",
      timeZone: "UTC",
    },
  );
});

test("saving the schedule puts the body to the Workspace's schedule path", async () => {
  const calls: Call[] = [];
  const settings = createSettings(
    clientFor(
      {
        "PUT /workspaces/3/schedule": {
          ok: true,
          data: { appliesFrom: "2026-12-07T00:00:00.000Z" },
        },
      },
      calls,
    ),
  );
  const result = await settings.saveSchedule("3", weekly);
  assert.equal(result.ok, true);
  assert.deepEqual(calls[0], {
    method: "PUT",
    path: "/workspaces/3/schedule",
    body: scheduleBody(weekly),
  });
});

test("a refused save passes the server message through word for word", async () => {
  const settings = createSettings(
    clientFor({
      "PUT /workspaces/3/schedule": { ok: false, message: "Choose a weekday." },
    }),
  );
  assert.deepEqual(await settings.saveSchedule("3", weekly), {
    ok: false,
    message: "Choose a weekday.",
  });
});

test("category switches are read from the profile and saved through it", async () => {
  const calls: Call[] = [];
  const settings = createSettings(
    clientFor(
      {
        "GET /user/profile": {
          ok: true,
          data: { user: { preferences: { categories: { decisions: false } } } },
        },
        "PUT /user/profile": {
          ok: true,
          data: {
            user: {
              preferences: { categories: { decisions: false, tasks: false } },
            },
          },
        },
      },
      calls,
    ),
  );
  const read = await settings.categories();
  assert.deepEqual(read, { ok: true, data: { decisions: false } });
  const saved = await settings.saveCategories({ tasks: false });
  assert.deepEqual(saved, {
    ok: true,
    data: { decisions: false, tasks: false },
  });
  assert.deepEqual(calls[1].body, {
    preferences: { categories: { tasks: false } },
  });
});

test("a profile with no categories yet reads as an empty set", async () => {
  const settings = createSettings(
    clientFor({
      "GET /user/profile": { ok: true, data: { user: { preferences: {} } } },
    }),
  );
  assert.deepEqual(await settings.categories(), { ok: true, data: {} });
});
