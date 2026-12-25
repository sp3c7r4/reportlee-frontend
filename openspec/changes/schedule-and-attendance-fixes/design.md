## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Native `<select>`, same style as Cadence | Already on the screen |
| D2 | Staff get no date picker. Heads and Admins keep it to look back | Looking back changes nothing on a record |
| D3 | `buttonVariants` on map anchors, `Button` for photos | They stay real links |
| D4 | Corrections change times only, never photo or location | Those are evidence |
| D5 | The old values are kept in `attendance_corrections` and an audit log row is written in the same transaction | Who changed it and why |
| D6 | One weekday per schedule | Multi-select changes how periods are calculated, see Open questions |

## Backend

`PATCH /workspaces/:wsId/attendance/:id`. Guards: `jwt.validateToken`, `requireCaller`, Zod, `requireMembership`,
Admin check in `AttendanceService`, and not a read-only Workspace.
Body (strict): `{ checkInAt?: ISO, checkOutAt?: ISO, reason: string 5..500 }`, at least one time.
200 record with `corrections: [{ byName, reason, at, before }]`. 400 (future time, check-out before check-in, no reason),
403 (not Admin), 404 (other Workspace). Check-in routes are unchanged and still take no date.

## Data

Migration `0012_attendance_corrections.sql` (next free number). `attendance_corrections(id, workspace_id, record_id,
actor_membership_id, reason, before jsonb, after jsonb, created_at)`, append only. New audit action `attendance.corrected`.

## Frontend

- `settings-screen.tsx`: weekday `<input>` becomes `<select>` over the seven names the server accepts.
- `attendance-screen.tsx`: date field only when `canReview(role)`, staff see today's date as text; "View photo" and
  "Open in Google Maps" buttons under Check in and Check out; Admin "Correct" form with error and saving states; a
  "Corrected" mark with the reason.

## Rejected

Editing the record's date directly (the times already carry it); deleting records.

## Order

Migration, backend, frontend. All additive.

## Open questions

- Should Heads and Admins still be able to look at past days? Default: yes.
- The list suggests several due days in one week. Is that needed? Default: no.

## Acceptance

- AC1 Weekday is a dropdown and saves.
- AC2 Staff have no date input; Head and Admin can look back.
- AC3 Buttons shown only when there is a photo or place; maps open in a new tab; no sideways scroll on a phone.
- AC4 Admin correction saves the new time, keeps the old one, the reason and the actor.
- AC5 Head and staff get 403; missing reason or a future time gets 400.
