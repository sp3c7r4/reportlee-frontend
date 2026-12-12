# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Background job on BullMQ, queue `export`, one worker | AGENTS: slow work never runs inline in a request. The email worker is the pattern to copy |
| D2 | State in Redis (`export:<id>`, TTL 7 days), no table | An export is a temporary file. A table would force a migration and a stop. The durable record is the audit log. Loss of Redis loses the status, not the file, and the lifecycle rule still deletes it |
| D3 | File in the media bucket at `<prefix>/exports/<workspaceId>/<id>.csv` or `.json` | Same bucket, same prefix handling as staging. Expires after 7 days by lifecycle rule, so deletion does not depend on our code |
| D4 | The worker builds the file in memory and writes it with one `PutObject` | Capped at 25 MB, so no multipart and no new dependency. Larger exports fail with a message to narrow the range |
| D5 | Download is a signed `GET` with `Content-Disposition: attachment`, five minutes | Same as report attachments. Never a public link |
| D6 | Admin only | The export contains emails and all Spaces. Heads can read their own Space on screen already. Open question Q1 |
| D7 | Cursor paging, 500 rows at a time, in the worker | Memory stays flat and the database is not held by one long query |
| D8 | Formula neutralisation on CSV | A report text such as `=HYPERLINK(...)` is untrusted input that becomes a command in a spreadsheet |
| D9 | One export at a time per Workspace and 5 per day | Protects the database and the queue. Counted in Redis |

## Backend

Guards on every route: `jwt.validateToken`, `requireCaller`, Zod before any database read, then an Admin check for the
Workspace in `:wsId`. A caller who is not a Member of it gets 404.

| Route | Body | Answers |
|---|---|---|
| `POST /workspaces/:wsId/exports` | `{ format: "csv" \| "json", from: "YYYY-MM-DD", to: "YYYY-MM-DD" }` | 202, 400, 401, 403, 404, 409, 429 |
| `GET /workspaces/:wsId/exports/:exportId` | none | 200, 401, 403, 404 |
| `GET /workspaces/:wsId/exports/:exportId/download` | none | 200, 401, 403, 404, 409 (not ready) |

202:

```json
{ "id": "ex_Zk3w9", "status": "queued", "format": "csv", "from": "2026-01-01", "to": "2026-12-31" }
```

200 (status):

```json
{ "id": "ex_Zk3w9", "status": "ready", "format": "csv", "rows": 412, "bytes": 183204,
  "createdAt": "2026-12-08T10:00:00.000Z", "expiresAt": "2026-12-15T10:00:00.000Z", "message": null }
```

200 (download): `{ "url": "https://...?X-Amz-...", "expiresAt": "..." }`.

Worker: loads Reports in the range (not draft, not deleted) joined to period, Space, author, decider. Strips HTML to text
through the same sanitizer the Report view uses. Writes the object, sets status `ready` with `rows` and `bytes`, queues an
in-app notification `export.ready`. On error it sets `failed` with a short message and removes any partial object. Audit
actions: `export.requested`, `export.downloaded`.

## Data

No table, column, enum or index change, and no migration. Redis keys: `export:<id>` (hash, TTL 7 days),
`export:active:<workspaceId>` (lock, TTL 30 minutes), `export:count:<workspaceId>:<yyyymmdd>` (counter, TTL 2 days).

## Frontend

- `src/lib/exports.ts`: `request(...)`, `status(id)`, `downloadUrl(id)`, plus pure `isActive(state)` and polling interval
  logic with tests.
- Settings, "Data and audit": two buttons open one dialog (format, from, to, defaults to the last 90 days). Below, a row per
  recent export in this session with its state. Polling every 3 seconds while queued or building, stopped on unmount.
- States: idle, requesting, queued, building, ready (Download), failed (message), forbidden (controls hidden).
- Copy: replace "Exports are not available yet" with what the feature does. No em dashes.
- Types: `ExportState` in `src/lib/exports.ts`. Mirror `export.ready` in `src/lib/notifications.ts`.

## Infra

`reportlee-infra/modules/storage`: lifecycle rule, prefix `exports/` (including the staging prefix), expire after 7 days.
Same Terraform change as the attachments rule. No new IAM: the API role already writes to the bucket.

## Rejected

- Building the file inside the request: times out on large Workspaces.
- Emailing the file: emails are not private storage, and SES attachments cap at 40 MB.
- A table of exports: needs a migration for a 7-day object.
- Exporting attachments' bytes: size and privacy. Names only.

## Order of work

Infra lifecycle (owner applies), backend queue, worker, routes and tests, then the Settings screen.

## Acceptance checks

- AC1 Admin requests a CSV: 202, then the state goes queued, building, ready, and Download saves a file with the right rows.
- AC2 Head, Staff and another Workspace's Admin are refused (403 or 404).
- AC3 A report body of `=HYPERLINK("http://x","y")` appears as text in the CSV, prefixed with a quote.
- AC4 A report with a comma, a quote and a line break stays one CSV row.
- AC5 Drafts, deleted Reports and Assistant data are absent.
- AC6 A second request while one is active is 409. The sixth request in a day is 429.
- AC7 A file over 25 MB leaves state `failed` with the narrow-the-range message and no object.
- AC8 The download link expires in five minutes, and the lifecycle rule removes the file after seven days.
- AC9 Audit shows `export.requested` and `export.downloaded` with the person.

## Open questions

- Q1 Should a Head export their own Space? Default: no.
- Q2 Is export a plan feature? Default: every plan. This product has no billing, so gating needs a product decision.
