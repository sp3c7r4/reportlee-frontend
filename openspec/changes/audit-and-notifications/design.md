# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `GET /workspaces/:wsId/audit` guarded by `jwt`, `requireCaller`, `requireMembership`, `requireWorkspaceRole(admin)` | Admin only, guard in the route |
| D2 | Notification calls sit in the services that already write the audit row | One choke point per event |
| D3 | A notification failure never fails the request | A missed notification must not undo a submit |
| D4 | The envelope fix renames the notification list's inner `data` to `items`; health routes gain the envelope and keep a top-level `message` | The frontend had no live caller of the list. Health keeps `message` so an uptime monitor reading it keeps working |
| D5 | Notification text holds no name, email or report content; the event is `metadata.kind`, its switch is `metadata.category`, its link is `metadata.href` | Untrusted text rule, and no migration: the DB enum has only `system` and `account`, so every row is `system` |

## Backend

- `GET /workspaces/:wsId/audit?limit&offset`: guards as D1; 200 `data: AuditLogDto[]` with `{id, action, actorName, targetType, targetId, createdAt}`; 400, 401, 403, 404.
- `GET /notifications`: `data` is now `{ items, total, page, limit }` (was `{ data, total, page, limit }`). No existing consumer. Rows: `{ id, type, title, message, metadata, read, createdAt }`.
- Writers (all after the transaction commits, none can fail the request): submit tells the Head of the author's Space, else the Admins; invite tells a person whose email already has an account; accept tells the inviter; a role or Space change tells the member (not the Admin who did it). The decision writer arrives with `review-decisions`.
- `GET /auth/health` returns the envelope.

## Data

No migration; reads `audit_logs`, writes `notifications` with `type = system` (see D5).

## Frontend

- States: loading, ready, empty, failed for audit, notifications and bell.
- Calls: `GET /workspaces/:id/audit`, `GET /notifications`, `/notifications/unread-count`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`.
- Types: `AuditEntry`, `NotificationDto`.

## Rejected

- Writing audit rows from the browser.
- Failing the request when a notification cannot be written.

## Order of work

Envelope, audit read, notification writers, frontend.

## Acceptance checks

- AC1 An Admin sees the server's audit rows; Staff gets 403.
- AC2 A submit creates a notification row for the reviewer.
- AC3 The bell badge equals unread-count.
- AC4 Responses carry timestamp, status, success and data.
