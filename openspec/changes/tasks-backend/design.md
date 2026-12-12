# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | A task always belongs to a Report (`report_id` not null) | The product rule in `src/data/tasks.ts`: a task and the comment that asked for it share one conversation. No free-floating to-do list |
| D2 | Who may see or act is decided in one place, `TaskAccess`, built on `ReportAccess` | The same single choke point as comments. A rule only the UI enforces is a bug |
| D3 | Staff cannot create tasks | Product rule today: tasks are follow-ups from a review. Staff who want a note use comments. Open question Q1 if the product wants self-tasks |
| D4 | The assignee is the Report's author by default, and may be any Member inside the creator's scope | A Head's scope is their Space. An Admin's is the Workspace |
| D5 | `due_on` is a `date` in the Workspace timezone, required | The UI already requires it. A timestamp invites timezone bugs |
| D6 | Done needs a note, and may carry one file by key | Matches the completion dialog. The file is verified exactly like a Report attachment (see `report-attachments-s3`) |
| D7 | Soft delete through `RelationalRepository`, refused on Done | Repo default, and a finished task is evidence |
| D8 | Two new notification kinds: `task.assigned`, `task.completed`. Audit actions: `task.created`, `task.status`, `task.deleted` | Additive to the existing unions. The frontend mirrors them in `src/lib/notifications.ts` |
| D9 | The old local store is dropped, not migrated | Those tasks were never shared and cannot be matched to server Reports |

## Backend

Guards on every route: `jwt.validateToken`, `requireCaller`, Zod before any database read, then `TaskAccess`.

| Route | Who | Body or query | Answers |
|---|---|---|---|
| `POST /reports/:id/tasks` | Head of the Space, Admin | `{ title 1..140, assigneeMembershipId, dueAt "YYYY-MM-DD", priority }` | 201, 400, 401, 403 (Staff), 404 |
| `GET /tasks?workspaceId&view=mine\|by\|space\|all&status=todo\|doing\|done&limit&offset` | Any Member, `all` only Admin, `space` only Head or Admin | none | 200, 400, 401, 403 (`all` or `space` not allowed), 404 |
| `PATCH /tasks/:id` | assignee, assigner, Admin | `{ status?, completionNote?, completionFile?, priority?, dueAt? }` | 200, 400, 401, 404 |
| `DELETE /tasks/:id` | assigner, Admin | none | 200, 401, 404, 409 (Done) |

Only the assigner or an Admin may change `priority`, `dueAt` or reopen. The assignee may change `status` and the
completion fields.

Task JSON the frontend receives:

```json
{
  "id": "12",
  "reportId": "11",
  "title": "Add the figures behind the schedule change",
  "assigneeMembershipId": "7",
  "assigneeName": "Sam Qa",
  "assignedByMembershipId": "6",
  "assignedByName": "Hana Qa",
  "dueAt": "2026-12-15",
  "status": "todo",
  "priority": "high",
  "completionNote": null,
  "completionFile": null,
  "completedAt": null,
  "createdAt": "2026-12-08T10:21:38.000Z"
}
```

Names come from the server, as in comments. Errors use the envelope with field messages in `task.message.ts`.

## Data

Migration `0004_tasks.sql`, hand written, idempotent, statements split with `--> statement-breakpoint`. Note: this branch
shows 0000 to 0003 applied, while the deployed line also has a `0004`. Name the file after the highest number on the branch
it merges into, and never edit an applied file.

- Enums: `task_status` (`todo`, `doing`, `done`), `task_priority` (`low`, `medium`, `high`, `critical`).
- Table `tasks`: `id` bigserial PK, `workspace_id` FK, `report_id` FK, `title varchar(140)`, `assignee_membership_id` FK,
  `assigned_by_membership_id` FK, `due_on date`, `status task_status default 'todo'`, `priority task_priority default
  'medium'`, `completion_note varchar(1000) null`, `completion_file jsonb null`, `completed_at timestamptz null`,
  `created_at`, `updated_at`, `deleted_at`.
- Indexes: `(workspace_id, assignee_membership_id, status)`, `(workspace_id, assigned_by_membership_id)`, `(report_id)`.
- Model: `task.model.ts`, picked up by `drizzle.config.ts`.

## Frontend

- `src/lib/tasks.ts` keeps the pure functions (`moveTask`, `sortByPriority`, view filters) and gains the API client. The
  `SAMPLE_TASKS` import and the local store are removed.
- Screens: Tasks board (4 views by role), Overview "needs attention", Report page "Raise a task" (Head and Admin only).
- States: loading skeleton, empty ("Nothing here."), moving, failed (message, card returns), forbidden view hidden.
- Types: `Task` in `src/data/tasks.ts` and `src/lib/tasks.ts` gain the name fields. Update both.
- Notification list gets two new titles.

## Rejected

- Tasks without a Report: needs a product decision, see Q1.
- Moving the old device tasks to the server: cannot be matched to Reports (D9).
- Comments carrying the task: keeps one thread but makes status queries awkward.

## Order of work

Migration (owner applies to local only), model, repository, service and tests, routes, then frontend.

## Acceptance checks

- AC1 A Head raises a task and the assignee sees it after a reload on another browser.
- AC2 Staff posting a task gets 403. A Head of another Space gets 404.
- AC3 Done without a note is refused. With a note the assigner receives a notification.
- AC4 `view=all` is 403 for Head and Staff and 200 for Admin.
- AC5 Another Staff member gets 404 on a task id.
- AC6 Deleting a Done task is 409, and a To do task disappears and writes an audit line.
- AC7 The Tasks page no longer says "kept on this device".
- AC8 The migration is idempotent: running it twice changes nothing.

## Open questions

- Q1 May Staff create tasks for themselves? Default: no.
