import assert from "node:assert/strict";
import test from "node:test";
import {
  canRecord,
  canReview,
  correctionBody,
  createAttendanceApi,
  durationLabel,
  flagLabel,
  mapUrl,
  photoProblem,
  today,
  toLocalInput,
  toPlace,
  zonedToIso,
} from "../src/lib/attendance.ts";

test("only Staff and Heads record, only Heads and Admins review", () => {
  assert.deepEqual(
    (["staff", "head", "admin"] as const).map((r) => [
      canRecord(r),
      canReview(r),
    ]),
    [
      [true, false],
      [true, true],
      [false, true],
    ],
  );
});

test("durations read as people say them", () => {
  assert.equal(durationLabel(null), "Still open");
  assert.equal(durationLabel(45), "45 min");
  assert.equal(durationLabel(120), "2 h");
  assert.equal(durationLabel(510), "8 h 30 min");
});

test("flags have a label and an unknown one is not shown raw", () => {
  assert.equal(flagLabel("no_location"), "No location");
  assert.equal(flagLabel("out_weak_location"), "Weak location at check out");
  assert.equal(flagLabel("surprise"), "Check this record");
});

test("a photo is checked before any request", () => {
  assert.equal(photoProblem({ type: "image/jpeg", size: 1000 }), null);
  assert.ok(photoProblem({ type: "application/pdf", size: 1000 }));
  assert.ok(photoProblem({ type: "image/png", size: 6 * 1024 * 1024 }));
  assert.ok(photoProblem({ type: "image/png", size: 0 }));
});

test("a place is sent only when every number is real", () => {
  assert.equal(toPlace(null), null);
  assert.equal(
    toPlace({ latitude: Number.NaN, longitude: 1, accuracy: 1 }),
    null,
  );
  assert.deepEqual(toPlace({ latitude: 6.5, longitude: 3.3, accuracy: 12 }), {
    latitude: 6.5,
    longitude: 3.3,
    accuracy: 12,
  });
  assert.equal(
    mapUrl({ latitude: 6.5, longitude: 3.3, accuracy: 1 }),
    "https://www.google.com/maps?q=6.5,3.3",
  );
});

test("today follows the Workspace zone, not UTC", () => {
  const instant = new Date("2026-10-28T23:30:00Z");
  assert.equal(today(instant, "UTC"), "2026-10-28");
  assert.equal(today(instant, "Pacific/Auckland"), "2026-10-29");
});

test("the calls hit the right paths and bodies", async () => {
  const calls: Array<[string, string, unknown]> = [];
  const fake = {
    get: async (p: string) => {
      calls.push(["GET", p, null]);
      return { ok: true, data: {} };
    },
    post: async (p: string, b: unknown) => {
      calls.push(["POST", p, b]);
      return { ok: true, data: {} };
    },
  } as never;
  const a = createAttendanceApi(fake);
  await a.presign("7", { type: "image/jpeg", size: 10 });
  const here = { latitude: 6.5, longitude: 3.4, accuracy: 12 };
  await a.checkIn("7", "k", here);
  await a.checkOut("7", "k2", here);
  await a.review("7", "2026-10-28", "2026-10-28", "55");
  await a.photo("7", "3", "in");
  assert.deepEqual(calls, [
    [
      "POST",
      "/workspaces/7/attendance/photo/presign",
      { contentType: "image/jpeg", size: 10 },
    ],
    [
      "POST",
      "/workspaces/7/attendance/check-in",
      { photoKey: "k", location: here },
    ],
    [
      "POST",
      "/workspaces/7/attendance/check-out",
      { photoKey: "k2", location: here },
    ],
    [
      "GET",
      "/workspaces/7/attendance/?from=2026-10-28&to=2026-10-28&cursor=55",
      null,
    ],
    ["GET", "/workspaces/7/attendance/3/photo?side=in", null],
  ]);
});

test("a typed time is read in the Workspace zone, and reads back the same", () => {
  assert.equal(
    zonedToIso("2026-10-28T09:30", "Africa/Lagos"),
    "2026-10-28T08:30:00.000Z",
  );
  assert.equal(
    zonedToIso("2026-07-01T09:30", "America/New_York"),
    "2026-07-01T13:30:00.000Z",
  );
  assert.equal(
    toLocalInput("2026-10-28T08:30:00.000Z", "Africa/Lagos"),
    "2026-10-28T09:30",
  );
});

test("a correction sends only what changed, and nothing when nothing did", () => {
  const before = { checkInAt: "2026-10-28T08:30:45.000Z", checkOutAt: null };
  const same = { checkIn: "2026-10-28T09:30", checkOut: "" };
  assert.equal(correctionBody(before, same, "Africa/Lagos", "Reason"), null);
  assert.deepEqual(
    correctionBody(
      before,
      { checkIn: "2026-10-28T09:30", checkOut: "2026-10-28T17:00" },
      "Africa/Lagos",
      " Forgot ",
    ),
    { checkOutAt: "2026-10-28T16:00:00.000Z", reason: "Forgot" },
  );
});

test("a time just after a clock change takes the new offset", () => {
  assert.equal(
    zonedToIso("2026-03-08T03:30", "America/New_York"),
    "2026-03-08T07:30:00.000Z",
  );
});
