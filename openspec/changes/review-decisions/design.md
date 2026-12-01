# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Guard: jwt, caller, Zod, the shared review scope rule, role Head or Admin | One scope rule |
| D2 | A decision is accepted only from `pending`; a repeat returns 409 | Prevents double decisions |
| D3 | Self-review is refused | Separation of duties; default taken |

## Backend

`POST /reports/:id/review` body `{ decision: "approved" | "changes_requested", comment?: string up to 2000 }`.
200 `Report`; 400, 401, 403, 404, 409.

## Data

No migration expected (existing review status and events). If an enum value is missing, stop for approval.

## Frontend

- States: deciding, decided, failed. Bulk approve loops the single route and reports per-row failures.
- Types: `ReviewDecision`.

## Rejected

- Optimistic UI before the 200.

## Order of work

Backend tests then route; client; screen; remove the banner.

## Acceptance checks

- AC1 Approve flips the status and the author sees it.
- AC2 An empty change request returns 400.
- AC3 Staff get 403; another Space gets 404.
- AC4 A second decision returns 409.
