# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Reopen only from `approved` | A `rejected` Report is already editable by its author. Reopening it would put it in two places at once |
| D2 | Reopen uses the same reviewer check as `decide` | `ReportAccess` already answers "is this the reviewer" and returns `NOT_REVIEWER`. One rule, one place |
| D3 | The reason is a comment, not an event column | `report_events` has no reason column, and "request changes" already stores its reason in the thread. Reusing it avoids a migration. If the build shows the reason must be on the event, stop and ask |
| D4 | Result is `review_status = pending`, `submission_status` unchanged | The Report keeps its submitted time and its place in the period |
| D5 | The edit window is not reopened | Reopen puts the Report in the reviewer's queue. If the reviewer wants edits they request changes next |
| D6 | One transaction, row locked | Two reviewers cannot both reopen. The loser gets 409. `withTransaction` and `SELECT ... FOR UPDATE` on the report row |
| D7 | Notification kind `report.reopened`, audit action `report.reopened` | Additive to the existing unions. Mirrored on the frontend |

## Backend

### `POST /reports/:id/reopen`

- Guards: `jwt.validateToken`, `requireCaller`, Zod params and body, then the reviewer check in `ReportAccess`.
- Body: `{ "reason": "string, trimmed, 1..500" }`.
- 200:

```json
{
  "id": "11",
  "reviewStatus": "pending",
  "submissionStatus": "submitted",
  "events": [{ "kind": "reopened", "actorName": "Hana Qa", "createdAt": "2026-12-08T10:30:00.000Z" }]
}
```

- Errors: 400 (`reason`), 401, 403 (`NOT_REVIEWER`, own Report), 404 (no access, draft), 409 (`NOT_APPROVED`, or lost the race).
- Effects in one transaction: update status, insert the `reopened` event, insert the comment, write the audit line, queue
  the author notification after commit.

## Data

No table, column, enum value or index change. Uses `report_review_status` (`pending`), `report_event_kind` (`reopened`) and
`report_comments`. No migration. Backward compatible: a client that never calls the route sees no change.

## Frontend

- `src/lib/review.ts`: `reopen(reportId, reason)` returning `{ ok: true } | { ok: false, message }`. The "not available
  yet" branch is removed.
- Screens: Approved tab (Reopen button and a reason dialog, same dialog as Request changes), Report page (waiting-for-review
  note and Timeline entry).
- States: dialog idle, sending, field error ("Give a reason."), server error with the reason kept.
- Types: `ReportEventKind` already includes `reopened` on the backend. Mirror it in `src/lib/reports.ts` if missing.

## Rejected

- Reopening rejected Reports: see D1.
- A time limit on reopening: not asked for. Revisit if reviewers abuse it, because the audit trail records every reopen.
- Reopening by the author: the author must never undo a decision.

## Order of work

Backend service and route with tests, then the client and screens. No migration.

## Acceptance checks

- AC1 A Head reopens an approved Report: it is Pending, the reason is in the thread, the author has a notification.
- AC2 An empty reason gives 400 and changes nothing.
- AC3 An Admin gets 403 when the Space has a Head and 200 when it has none.
- AC4 The author, a Staff colleague and another Space's Head are refused (403 or 404 as specified).
- AC5 Pending and Rejected Reports give 409.
- AC6 Two simultaneous requests produce one 200, one 409 and one `reopened` event.
- AC7 The Approved tab shows Reopen only on rows the person owns.

## Open questions

- Q1 Should an Admin be able to reopen in a Space with a Head? Default: no, same as approving.
