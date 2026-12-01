# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `report_comments(id, report_id, author_membership_id, body, created_at, deleted_at)` | Soft delete per repo default |
| D2 | Tasks are deferred | The board, Home and the Report page share one local store; building the table without rewiring all three would add a second source of truth |
| D3 | Read and write rights reuse `ReportAccess` | One choke point |
| D4 | Body stored raw, rendered as text | Untrusted text rule; no HTML |

## Backend

- `GET /reports/:id/comments`, `POST /reports/:id/comments { body 1..2000 }`: jwt, caller, Zod, ReportAccess. 200 and 201, 400, 401, 404.
- All answers use the envelope.

## Data

One new table, `report_comments(id, report_id, author_membership_id, body varchar(2000), created_at, deleted_at)`, with an index on `(report_id, created_at)`, two foreign keys and a non-empty check. Migration `0003_report_comments.sql`, idempotent, additive, no existing table touched.

## Frontend

- States: loading, ready, empty, posting, failed.
- Calls: `GET` and `POST /reports/:id/comments`. Types: `CommentDto` in `src/lib/comments.ts`.

## Rejected

- Threaded replies: not asked for.

## Order of work

Migration, modules and tests, clients, screens.

## Acceptance checks

- AC1 A post persists across reload with the real author name.
- AC2 An outsider gets 404.
- AC3 The author cannot start a thread; a reviewer can, and the author replies.
- AC4 An Admin reads a thread but cannot write in it.
