## Why

Field and site teams need to prove they were on site. A client asked specifically for checking in and out with a photo and a GPS
reading, and for management to see who was where, each day. Reportlee has Spaces, Memberships, signed uploads and an exports
worker, but no record of presence.

## What changes

- Staff check in and check out from their phone. Each action takes a camera photo and a GPS reading. The server stamps the time.
- Heads of a Space see that Space's attendance for a day. Workspace Admins see every Space. Each row shows photo, time, place and
  any flag (no location, weak location).
- Admins export attendance as CSV through the existing exports worker.

## Capabilities

### New Capabilities

- `attendance`: what a staff member can do (check in, check out, see their own day) and what the server records and refuses.
- `attendance-review`: what Heads and Admins see, the flags, photo access and the export.

### Modified Capabilities

None.

## Impact

- BE: new `src/modules/attendance/`, migration `0009_attendance.sql`, an `attendance` folder in the upload presign allowlist, a new
  `attendance` kind in the exports body schema and worker.
- FE: check-in card on Home, `/dashboard/attendance` (staff day, review list), `src/lib/attendance.ts`, privacy page wording.
- Adds a table, personal data (face photo, location) and a new permission surface: needs your approval and a fresh-context review.
  No new dependency.
- Production is not touched until you say "go prod".
