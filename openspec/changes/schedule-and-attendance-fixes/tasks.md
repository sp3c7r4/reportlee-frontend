## 1. Backend

- [x] 1.1 BE Migration, model and audit action
- [x] 1.2 BE `PATCH /attendance/:id` (AC4, AC5)

## 2. Frontend

- [x] 2.1 FE Weekday dropdown (AC1)
- [x] 2.2 FE No date input for staff (AC2)
- [x] 2.3 FE Record action buttons (AC3)
- [x] 2.4 FE Admin correction form and history (AC4)

## 3. Check

- [x] 3.1 Gate 3, browser pass, fresh-context review

## Validation (2026-12-25, local only)

- Backend: `npm test` 654/654 (576s, test database `app_test` on localhost, created for this run). `tsc` clean.
  `npm run build` passes. `check:circular` reports one cycle in the user model, not touched by this change.
- The 5 correction tests were written before the code but were not seen failing: the test database was missing then.
- Frontend: `npm test` 383/383, `tsc` clean, `npm run build` passes (39s). The dash search on touched files found none.
- Migration `0012_attendance_corrections.sql` applied to the local dev database only.
- Browser (Chrome, local, fake rows): Admin saw the buttons, got "Change the check in or the check out time." and
  "Check out must not be before check in.", saved a correction and saw the note with the old times. Weekday dropdown
  listed Monday to Sunday, saved Friday, kept it after reload, then restored Monday. Staff at 390px: date is text, no
  date input. Head at 390px: date picker, no "Correct times". The page does not scroll sideways; the review table
  still scrolls inside its card, as before.
- Not checked: "View photo" was not clicked, because the local API points at the production media bucket. A real
  phone and a real check-in upload were not tested.
- `openspec validate schedule-and-attendance-fixes --strict`: "Change 'schedule-and-attendance-fixes' is valid".

## Review (fresh context, round 1, 2026-12-25)

Changes requested. Fixed: the dropdown showed Monday when no day was set, staff stayed on yesterday after midnight, a
crash against an older backend, missing tests (read-only, future time, clock change), per-field errors, model index.
Backlog: overlapping shifts, no mark in the export. After the fixes: attendance suite 37/37, web tests 384/384, `tsc`
clean. The full backend suite and the browser pass were not repeated.
