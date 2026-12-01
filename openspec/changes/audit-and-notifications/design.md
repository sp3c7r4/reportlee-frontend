# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `GET /workspaces/:wsId/audit` guarded by `jwt`, `requireCaller`, `requireMembership`, `requireWorkspaceRole(admin)` | Admin only, guard in the route |
| D2 | Notification calls sit in the services that already write the audit row | One choke point per event |
| D3 | A notification failure never fails the request | A missed notification must not undo a submit |
| D4 | The envelope fix moves paging into `data: { items, total, page, limit }`; the frontend client is written against it | The frontend has no live caller today |

## Backend

- `GET /workspaces/:wsId/audit?limit&offset`: guards as D1; 200 `data: AuditLogDto[]` with `{id, action, actorName, targetType, targetId, createdAt}`; 400, 401, 403, 404.
- `GET /notifications`: response shape changes (see D4). No existing consumer. Flagged in the report.
- `GET /auth/health` returns the envelope.

## Data

No migration; reads `audit_logs`, writes `notifications`.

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
