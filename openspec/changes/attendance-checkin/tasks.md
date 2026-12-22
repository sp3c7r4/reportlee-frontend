# Tasks

- [ ] 1.1 BE Migration `0009_attendance.sql` and model; apply to local only
- [ ] 1.2 BE `attendance` presign folder, key-prefix check (AC5)
- [ ] 1.3 BE Check-in and check-out service with the one-open index and flags (AC1 to AC4, AC9)
- [ ] 1.4 BE Review list, role scope, signed photo link, audit entry (AC6, AC7)
- [ ] 1.5 BE `attendance` export kind in schema and worker (AC8)
- [ ] 1.6 BE Tests on the real test Postgres: guards, wrong role, other member's data, parallel check-in, bad body
- [ ] 2.1 FE `src/lib/attendance.ts` with `scripts/attendance.test.ts`
- [ ] 2.2 FE Home check-in card with every state
- [ ] 2.3 FE `/dashboard/attendance` staff and review views, photo drawer, export button
- [ ] 2.4 FE Privacy page wording
- [ ] 3.1 Fresh-context review (auth, permissions, schema, upload, personal data)
- [ ] 4.1 Browser pass at 390 and 1280 as Staff, Head, Admin, with location denied and camera denied
- [ ] 5.1 Staging: apply `0009` after approval

## Validation

Not run. This is a spec.

## Change after the browser pass (2026-12-22, from the owner)

- The photo is taken with a live camera (`getUserMedia`, front camera) the moment a person starts, not chosen from files or the gallery.
- Location is required. The browser asks for it first; if it is refused, nothing else opens and there is no "continue without location". The server now returns 400 when `location` is missing or null. A weak reading (over 100 m) is still saved and flagged. The flags `no_location` and `out_no_location` can only appear on records made before this change.
- Spec drift to fix in `design.md`: the Space comes from the Membership (not the body), the presign route is `/photo/presign`, and location is no longer optional.
