# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The Admin list is narrowed to the read rule, not the read widened to the list | `ReportAccess.relation` is the tested rule (reports-live A7, A9, AC12 to AC20) and decides who may review. Widening it would change review authority. Default taken, listed in the report |
| D2 | The Admin filter lives in the review-list SQL and uses the report's own Space, as `relation` does | One scope, expressed once per path |

## Backend

No new endpoint. `GET /reports/:id` guards unchanged (`jwt.validateToken`, `requireCaller`, Zod, ReportAccess).
No shape changes. `GET /workspaces/:wsId/reports` returns fewer rows to an Admin: a Staff report from a Space that has a Head no longer appears.

## Data

No migration.

## Frontend

No frontend change. `/dashboard/reports/[id]` already renders a 200.

## Rejected

- Widening the Admin read to the whole Workspace: reverses a tested rule and gives Admin review authority.

## Order of work

Failing parity test, shared rule, green.

## Acceptance checks

- AC1 For Admin, Head and Staff, every listed id reads 200.
- AC2 A Head still gets 404 for another Space's report.
