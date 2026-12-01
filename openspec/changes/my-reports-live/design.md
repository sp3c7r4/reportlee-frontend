# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Use `reportsApi.myReports(workspaceId)` | Exists and is tested |
| D2 | "Your Head of Space" shows only to a non-Head author | It is wrong for the Head |

## Backend

No backend change.

## Data

No backend change, no migration.

## Frontend

- States: loading block, ready, empty, failed with Try again.
- Calls: `GET /reports?workspaceId`.
- Types: none change.

## Rejected

- Merging with `loadReports(localStorage)`: a second source of truth.

## Order of work

Screen, then panel copy.

## Acceptance checks

- AC1 Staff with 1 submitted report sees All (1).
- AC2 A Head does not see "Your Head of Space" on their own report.
