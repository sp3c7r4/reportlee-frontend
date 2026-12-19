> **Status 2026-12-19: superseded.** Personal and assigned tasks, the board on the server and the report snapshot were built
> through `tasks-create-and-assign` and `report-includes-tasks` (backend `feat/tasks-exports`, not yet deployed). Follow-ups
> raised from a Report comment, and "Done needs a note and may carry a file", are NOT built. If you still want them, keep this
> change but cut it down to those two items. Otherwise archive it.

## Why

The Tasks board says "Your follow-ups. They are kept on this device and are not shared with anyone else yet." A Head who
raises a follow-up on a Report cannot actually assign it: the task lives in the Head's browser, the assignee never sees it,
and the Overview and Report page read the same local store. `comments-and-tasks-backend` shipped comments and recorded
tasks as "DEFERRED". This change builds them.

## What changes

- New table `tasks`, a `task` module and routes to create, list, update and delete a follow-up.
- A Head or Admin raises a task from a Report. The assignee sees it on their board, moves it through To do, Doing and Done
  (Done needs a short note and may carry one file), and the assigner is told.
- The board, the Overview "needs attention" list and the Report page all read the server. The device-only store and the
  sample tasks are deleted.
- Notifications for "assigned to you" and "completed", and audit lines for create, status change and delete.

## Capabilities

### New Capabilities
- `tasks`: assigning, tracking and completing follow-ups that come out of a Report.

### Modified Capabilities
- None. `comments` is unchanged.

## Impact

- **Migration needed: STOP for approval.** `0004_tasks.sql` (additive: one new table, two enums, indexes). The base
  branches disagree on the next number, see the Data section.
- **Backend:** new `src/modules/task/*`, `src/routes/router.ts`, `notification-events.ts` (two new kinds), audit actions.
- **Frontend:** `src/lib/tasks.ts` (rewritten against the API), `src/data/tasks.ts` (sample data removed),
  `src/components/tasks/*`, the Report page "Raise a task" control (restored), Overview.
- **Depends on `report-attachments-s3`** for the completion file (purpose `task-completion`). Without it the file field is
  hidden and the rest ships.
- No new dependency. No money.
