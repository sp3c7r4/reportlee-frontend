# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Guard: jwt, caller, Zod, the shared review scope rule, role Head or Admin | One scope rule |
| D2 | A decision is accepted only from `pending`; a repeat returns 409 | Prevents double decisions |
| D3 | Self-review is refused (403). An Admin who may read a report but is not its reviewer (a Space that has a Head) is refused with 403 NOT_REVIEWER, not 404 | Separation of duties, and reading is not reviewing (review-access-parity D2). Default taken, listed in the report |
| D4 | The reason is stored as a comment on the report | The thread already shows who said what; a second reason column would need a migration. No `kind` column, so a reason reads as the reviewer's opening comment |
| D5 | Reopen is not built | There is no rule for it in any spec; the Reopen button is removed and decided rows show "Decided" |

## Backend

`POST /reports/:id/review` body `{ decision: "approved" | "changes_requested", comment?: string up to 2000 }`.

- Guards, in order: `jwt.validateToken`, `requireCaller`, Zod params and body, then `ReportAccess.assertDecide` on the locked row.
- 200 `Report` (with the new `reviewStatus`). 400 `{ comment }` when a change request has no reason, or an unknown decision. 401. 403 `CANNOT_REVIEW_OWN`, `NOT_REVIEWER`, `WORKSPACE_READ_ONLY`. 404 for a draft, a missing report, a stranger, a colleague, or a Head of another Space. 409 `ALREADY_DECIDED`.
- One transaction: `reviewStatus`, a `seen` event when the report had not been seen, the `approved` or `rejected` event, the reason as a comment, and an audit row `report.decided`. The author is notified after commit and a failed notice never undoes the decision.
- An approved report cannot be edited; a rejected one returns to pending when the author edits (existing rules, covered by tests).

## Data

No migration expected (existing review status and events). If an enum value is missing, stop for approval.

## Frontend

- States: deciding, decided, failed. Bulk approve loops the single route and reports per-row failures.
- Types: `ReviewDecision`.

## Rejected

- Optimistic UI before the 200.
- A Reopen action: no rule exists for it.

## Order of work

Backend tests then route; client; screen; remove the banner.

## Acceptance checks

- AC1 Approve flips the status and the author sees it.
- AC2 An empty change request returns 400.
- AC3 Staff get 403; another Space gets 404.
- AC4 A second decision returns 409.
