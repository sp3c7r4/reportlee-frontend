# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Admin reads any report in their Workspace | The queue already gives Admin the whole Workspace; narrowing the list would hide work. Default taken, listed in the report |
| D2 | One function `canReview(caller, report)` used by both paths | Single choke point |

## Backend

No new endpoint. `GET /reports/:id` guards unchanged (`jwt.validateToken`, `requireCaller`, Zod, ReportAccess).
200 and 404 shapes unchanged; Admin now gets 200 where it got 404.

## Data

No migration.

## Frontend

No frontend change. `/dashboard/reports/[id]` already renders a 200.

## Rejected

- Narrowing the Admin list to match the read rule: removes a visible capability.

## Order of work

Failing parity test, shared rule, green.

## Acceptance checks

- AC1 For Admin, Head and Staff, every listed id reads 200.
- AC2 A Head still gets 404 for another Space's report.
