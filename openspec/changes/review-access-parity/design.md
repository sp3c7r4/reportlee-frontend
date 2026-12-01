# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The Admin read is widened to the Workspace, and the list is left as it was | Decided by the owner on 2026-12-01. Admin is a monitoring role and the Home counts depend on the Workspace-wide list. A first attempt narrowed the list instead and broke Home's "not submitted" count |
| D2 | Only `assertRead` changes; `relation` (who may act) is untouched | Reading is not reviewing, so no review or edit authority is added |

## Backend

No new endpoint. `GET /reports/:id` guards unchanged (`jwt.validateToken`, `requireCaller`, Zod, ReportAccess).
No shape changes. `GET /reports/:id` answers 200 to an Admin for any submitted report in their Workspace; it answered 404 when the Space had a Head. Drafts stay 404 for everyone but the author.

## Data

No migration.

## Frontend

No frontend change. `/dashboard/reports/[id]` already renders a 200.

## Rejected

- Narrowing the Admin list to the old read rule: hides work from Admin and made Home list people who had submitted as missing.

## Order of work

Failing parity test, shared rule, green.

## Acceptance checks

- AC1 For Admin, Head and Staff, every listed id reads 200.
- AC2 A Head still gets 404 for another Space's report.
