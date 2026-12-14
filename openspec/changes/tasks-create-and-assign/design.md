# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Amends `tasks-backend` D1: `tasks.report_id` becomes nullable. A task with no Report is "personal" | Self tasks and Tasks-page tasks have no Report. Relaxing NOT NULL is backward compatible |
| D2 | Amends `tasks-backend` D3: Staff may create, only as a party to the task | QA rule. The server enforces "caller is assignee or assigner" in `TaskAccess` |
| D3 | Self assigned sets `assignedByMembershipId = assigneeMembershipId = caller` | One rule for the board's "assigned by me" and "mine" views |
| D4 | Two-person mode needs assigner != assignee, both active Members of the same Workspace | Matches the picker rule and stops a task between strangers |
| D5 | The existing `tasks` table (created by `0003_review.sql`) is reused, not recreated | It is already on staging and prod. Creating a second table would split the data |
| D6 | The Report-raised route from `tasks-backend` (`POST /reports/:id/tasks`) stays for Heads and Admins | Both paths write the same table |
| D7 | The mock roster and `assigneeProblem` read the real roster | `assigneeProblem` judged "left" and "deactivated" against fake people |

## Backend

New route, same guards as `tasks-backend`: `jwt.validateToken`, `requireCaller`, Zod before any read, then `TaskAccess`.

| Route | Who | Body | Answers |
|---|---|---|---|
| `POST /tasks` | any active Member of the Workspace, as a party | `{ workspaceId, title 1..140, mode "self" or "assigned", assignedByMembershipId?, assigneeMembershipId?, dueAt "YYYY-MM-DD", priority }` | 201, 400 (field messages), 401, 403 (not a party), 404 (Workspace) |

`mode: "self"` ignores both ids and uses the caller's Membership. `mode: "assigned"` requires both ids. Response is the task JSON
from `tasks-backend`, with `reportId: null`.

Audit: `task.created` with who created and in which mode. Notification `task.assigned` to the assignee when the creator is not the
assignee. All server side, never from the browser (the browser's `recordAudit` call on task moves is removed).

## Data

Hand written, idempotent, after the highest file on the branch (0004 today, so `0005`):

- `ALTER TABLE "tasks" ALTER COLUMN "report_id" DROP NOT NULL;`
- `ALTER TABLE "tasks" ADD COLUMN IF NOT EXISTS "deleted_at" timestamp;` (soft delete, `tasks-backend` D7)

No other column or enum change. STOP for approval before it runs anywhere.

## Frontend

- Screens: Tasks board (all views real), "New task" dialog with a mode switch and two pickers, empty, loading and error states.
- Calls: `POST /tasks`, `GET /tasks?workspaceId&view=`, `GET /workspaces/:id/members` for the pickers.
- Deleted: `SAMPLE_TASKS`, `TASKS_KEY`, `loadTasks`, `CO_LEAGUE_ROSTER` use in the board.
- Mirrored types: `Task.reportId: string | null` in `src/data/tasks.ts` and `src/lib/tasks.ts`, and the backend DTO.

## Rejected

- A separate "personal tasks" table. Two tables for one board means two lists to merge.
- Letting the UI alone enforce the pickers. The server checks the party rule and the same-person rule.

## Order of work

Migration (approval), backend (`tasks-backend` module plus `POST /tasks`), then frontend. Backend goes first and is additive.

## Acceptance checks

- AC1 Self assigned creates a task owned by the caller, with no pickers shown.
- AC2 "I assign" and "They assigned me" both create, and the right person is notified.
- AC3 A Member who is neither party gets 403 from the API.
- AC4 Assigned to never lists the person chosen as Assigned by.
- AC5 Everyone shows only real tasks. No sample data remains anywhere in the build.
- AC6 The same person as assigner and assignee, an outsider, or an inactive Member is refused with 400.

## Open questions

- **Q1 (blocks the build):** "Assigned by contains everyone aside the admin." Which reading?
  - A: aside every person with the Admin role. Then an Admin can only create Self tasks or be the assignee, and cannot assign anyone, which breaks `tasks-backend` (Admin may raise tasks).
  - B: aside the person using the form. Then "assigned by" is never me, so "I assign someone" has to be Self-to-other in another way.
  - C: Admins may be listed, and only the "Assigned to excludes the Assigned by person" rule applies. Default taken if not answered, because it breaks nothing.
