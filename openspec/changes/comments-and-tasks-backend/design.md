# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `report_comments(id, report_id, author_membership_id, body, created_at, deleted_at)` | Soft delete per repo default |
| D2 | `tasks(id, workspace_id, report_id nullable, assignee_membership_id, title, status, due_at, created_by_membership_id, created_at, deleted_at)` | Matches the board's fields |
| D3 | Read and write rights reuse `ReportAccess` | One choke point |
| D4 | Body stored raw, rendered as text | Untrusted text rule; no HTML |

## Backend

- `GET /reports/:id/comments`, `POST /reports/:id/comments { body 1..2000 }`: jwt, caller, Zod, ReportAccess. 200 and 201, 400, 401, 404.
- `GET /workspaces/:wsId/tasks`, `POST /workspaces/:wsId/tasks`, `PATCH /workspaces/:wsId/tasks/:id { status }`: jwt, caller, M, Zod; writes need the assignee, or a Head or Admin; others get 404.
- All answers use the envelope.

## Data

Two new tables. Indexes on `report_comments(report_id)` and `tasks(workspace_id, assignee_membership_id)`.
Migration `0004_comments_tasks.sql` (the number is checked at build time), idempotent.

## Frontend

- States: loading, ready, empty, posting, failed.
- Calls as above. Types: `CommentDto`, `TaskDto`.

## Rejected

- Threaded replies: not asked for.

## Order of work

Migration, modules and tests, clients, screens.

## Acceptance checks

- AC1 A post persists across reload with the real author name.
- AC2 An outsider gets 404.
- AC3 Staff sees only their tasks.
