## Context

`summary.worker.service.ts` already registers an hourly BullMQ job scheduler. There is no reminder or digest code.
`periodFacts` in `modules/summary/summary.service.ts` already defines who is expected to report.

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Reuse the hourly BullMQ scheduler, not an OS cron | One tick across processes, already running |
| D2 | A `reminder_log` table with a unique key is both the dedupe and the Admin list | Admins must see what was sent, so it has to be stored |
| D3 | Expected people follow the `periodFacts` rule | One definition of "missing" |
| D4 | The digest is weekly, covering the 7 days before it is sent | The list asks for a fixed day and time each week. Reporting periods keep their own cadence |
| D5 | Emails go through `EmailQueueService` | Retries already configured |
| D6 | No Report section text in any email | Email leaves our access control |
| D7 | When "day before" and "due date" fall in the same hour, only the due date one is sent | No double email |

## Backend

Guards: `jwt.validateToken`, `requireCaller`, Zod, `requireMembership`, then role check in the service.

| Route | Body or query | Success | Errors |
|---|---|---|---|
| `GET /workspaces/:wsId/reminders` | `cursor?`, `limit?` | 200 `{ items: [{ id, personName, periodLabel, kind, sentAt }], nextCursor }` | 403 not Admin, 404 |
| `PATCH /workspaces/:id` (existing, Admin) | adds `digestWeekday`, `digestTime` | 200 | 400, 403 |
| `PUT /user/profile` (existing, own profile) | adds `preferences.categories.reminders` | 200 | 400 |

- `src/modules/report/reminder.service.ts`: `tick(now)` finds due periods and expected people with no submitted Report.
  Insert into the log first (`ON CONFLICT DO NOTHING`), then queue the email only for inserted rows.
- `digest.service.ts`: `tick(now)` sends when the Workspace weekday and hour match in its time zone, once per week.
- Templates `src/emails/report-reminder/` (link to `/dashboard/reports/new`) and `src/emails/weekly-digest/`.
- A send failure is logged by name only and never stops the tick.

## Data

Migration `0012_reminders_digest.sql` (next free number at build time). Additive.
- `reminder_log(id, workspace_id, period_id, membership_id, kind text, sent_at)`, unique `(period_id, membership_id, kind)`.
- `workspaces.digest_weekday` (default `Monday`), `workspaces.digest_time` (default `08:00`), `workspaces.digest_sent_on date`.
- `digest_log(workspace_id, membership_id, week_start)` primary key, so a restart cannot send twice.
Reads `reporting_periods`, `memberships`, `reports`, `tasks`, `attendance_records`.

"Attendance highlights": days with check-ins, people who checked in, people with no check-in, shifts with no check-out.
The product has no working-day calendar, so it does not claim "absent" or "late".

## Frontend

- `notifications-screen.tsx`, `lib/settings.ts`: rows "Report reminders" and "Weekly digest".
- `settings-screen.tsx` (Admin): digest day dropdown and time; "Reminders sent" list with empty, loading and error states.
- Mirrored types: preferences, Workspace settings, reminder row.

## Rejected

Redis-only dedupe (no history for Admins); an OS cron; Admin-editable reminder intervals (not asked).

## Order

Migration, backend, frontend. All additive.

## Open questions

- Should the digest be off until an Admin turns it on? Default here: on.
- "Pending" is read as: not submitted and not yet due. "Missed": not submitted and past due.

## Acceptance

- AC1 One "day before" and one "due date" reminder per missing person, none for submitted, none repeated.
- AC2 One overdue reminder.
- AC3 `reminders` off sends nothing.
- AC4 Admin sees the sent list; Head and staff get 403.
- AC5 Admin, Head and staff digests carry only their scope; staff sees no other name.
- AC6 No section text in any email.
- AC7 The digest follows the chosen day and time in the Workspace time zone, once a week.
