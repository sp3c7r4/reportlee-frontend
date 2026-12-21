# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | One row per shift (`attendance_records`) with in and out columns, not one row per event | A shift is the unit people review. One open row per Membership is one partial unique index |
| D2 | The server stamps every time | A phone clock is editable. The client sends no time |
| D3 | A missing or weak location is a flag, not a block | A phone indoors or with location off must still be able to check in. Management reads the flag |
| D4 | The photo goes straight to the bucket by signed URL, folder `attendance`, images only, 5 MB | Same path as report attachments. The API never holds the bytes |
| D5 | The photo key must come from the caller's own presign | The presign prefix holds the caller's user id. The server checks the prefix, so one member cannot attach another's file |
| D6 | The camera is requested with `capture`, but the spec does not promise a live photo | A browser cannot prove a photo was taken now. The EXIF age flag in `field-reports-and-summaries` is the later, honest check (Q2) |
| D7 | No geofence in v1 | A site needs coordinates and a radius per Space, and a rule for refusing or flagging. Q1 |
| D8 | Photos are read through 5 minute signed links, and each view by someone else is audited | A face photo and a place are personal data |
| D9 | Export reuses the exports worker with a new `attendance` kind | One export path, one set of limits and neutralising rules |

## Backend

All routes mounted at `/workspaces/:wsId/attendance`. Guards: `jwt.validateToken`, `requireCaller`, Zod, `requireMembership`, then
the role check in `AttendanceService`.

| Route | Body or query | Success | Errors |
|---|---|---|---|
| `POST /check-in` | `{ spaceId, photoKey, location?: { latitude, longitude, accuracy } }` | 201 `AttendanceRecord` | 400 (field errors, bad photo key), 403, 404, 409 (open record) |
| `POST /check-out` | `{ photoKey, location? }` | 200 `AttendanceRecord` | 400, 403, 404, 409 (nothing open) |
| `GET /me?from=&to=&cursor=` | | 200 `{ items, nextCursor }` | 400, 403 |
| `GET /?spaceId=&from=&to=&cursor=&limit=` | | 200 `{ items: [AttendanceRow], nextCursor }` | 400, 403 (Staff), 404 |
| `GET /:id/photo?side=in\|out` | | 200 `{ url, expiresInSeconds: 300 }` | 403, 404 |
| `POST /exports` | existing exports route with `kind: "attendance"`, `from`, `to`, `format` | 202 | 400, 403 `NOT_ADMIN` |

Upload: `POST /upload/presigned` gains `folder: "attendance"` (images only, 5 MB).

`AttendanceRecord`: `{ id, spaceId, spaceName, checkInAt, checkOutAt, durationMinutes, flags: ("no_location"|"weak_location")[],
inLocation, outLocation, open }`. `AttendanceRow` adds `{ membershipId, personName }`. Photo keys are never in a response.

## Data

Migration `0009_attendance.sql` (hand-written, idempotent), after `0008`:

```sql
CREATE TABLE IF NOT EXISTS attendance_records (
  id bigserial PRIMARY KEY,
  workspace_id bigint NOT NULL REFERENCES workspaces(id),
  membership_id bigint NOT NULL REFERENCES memberships(id),
  space_id bigint NOT NULL REFERENCES spaces(id),
  check_in_at timestamptz NOT NULL DEFAULT now(),
  check_in_photo_key text NOT NULL,
  check_in_lat double precision, check_in_lng double precision, check_in_accuracy double precision,
  check_out_at timestamptz,
  check_out_photo_key text,
  check_out_lat double precision, check_out_lng double precision, check_out_accuracy double precision,
  flags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS attendance_one_open ON attendance_records (membership_id) WHERE check_out_at IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS attendance_space_day ON attendance_records (workspace_id, space_id, check_in_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS attendance_member_day ON attendance_records (membership_id, check_in_at DESC);
```

Additive. No existing table changes. The exports `kind` check (a Zod enum, not a database enum) gains `attendance`.

## Frontend

- `src/lib/attendance.ts`: plain functions, `checkIn`, `checkOut`, `listMine`, `listReview`, `photoLink`, never throw, and one pure
  `flagLabel` and `durationLabel`. Test in `scripts/attendance.test.ts`.
- Home: a check-in card for Staff and Heads. States: not checked in, checking (camera then location), checked in with a timer,
  refused (no camera, no location with a clear "Check in without location" action), offline.
- `/dashboard/attendance`: Staff see their own days. Heads and Admins see a day picker, a Space filter and the table, a photo
  drawer, and (Admin) an Export button.
- Copy: no em dash, no "weekly". Privacy page gains a line on photo, location and who can see them.

## Rejected

- Trusting the phone time: editable.
- Blocking check-in without GPS: staff indoors would be stuck and would clock in by phone call instead.
- Storing photos in the database: size and backup cost.
- A separate attendance export system: duplicates limits and neutralising.

## Open questions

- Q1: Per-Space site coordinates and a radius, and whether outside the radius flags or blocks. Default: none, flags only later.
- Q2: Reject or flag photos whose EXIF time is older than 10 minutes. Default: flag, in `field-reports-and-summaries`.
- Q3: Retention for attendance photos. Default: kept until the Workspace is deleted. A purge job is Backlog.
- Q4: Which plans get attendance. Default: every plan.

## Order of work

Migration `0009`, then backend (service, routes, presign folder, export kind), then frontend. Backward compatible: new table, new
routes, one new allowed value.

## Acceptance checks

- AC1: Check-in with photo and location returns 201 and a server time; the client cannot set the time.
- AC2: No location gives 201 with `no_location`; accuracy over 100 gives `weak_location`.
- AC3: A second check-in with one open returns 409; two parallel check-ins create exactly one row.
- AC4: Check-out closes only the caller's own open record; with none open it returns 409.
- AC5: A photo key from another user's folder returns 400.
- AC6: Staff get 403 on the review list; a Head sees only their Spaces; an Admin sees all; an outsider gets 404.
- AC7: A photo link to a non-owner is 5 minutes and writes `attendance.photo_viewed`.
- AC8: An attendance export is Admin only, has no photo links, and neutralises formula cells.
- AC9: A removed or suspended member cannot check in.
