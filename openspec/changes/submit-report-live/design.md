# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Reuse `reportsApi.currentPeriod/draft/saveDraft/submit` | They exist, are tested, and have no caller |
| D2 | Save is debounced (1.5 s) and flushed before submit | One write per pause, and submit never races a pending save |
| D3 | Reject unknown KPI names rather than accept new rows | The template belongs to the Space. Product question, default taken, listed in the report |
| D4 | The submit stub and `writeDraft` are deleted, not kept as fallback | A fallback is how the screen came to lie |

## Backend

No new endpoint. `PATCH /reports/draft` keeps its guards (`jwt.validateToken`, `requireCaller`, Zod, ReportAccess).
New error: 400 `{ error: { "kpis.<n>.name": "Not in this Space's template" } }` via `REPORT_MESSAGES`.
The 200 shape is unchanged.

## Data

No migration, column, enum value or index.

## Frontend

- States: loading period, editing, saving, saved, failed, submitting, submitted, period closed.
- Calls: `GET /reporting-periods/current`, `GET /reports/draft`, `PATCH /reports/draft`, `POST /reports/:id/submit`.
- Errors: 400 field errors beside the field; 403, 404, 409 as a message under the form; network failure with Try again.
- Types: the client's `draft` is widened to `ReportDraft | null` (the API answers `data:null` for no draft).

## Rejected

- Keeping the localStorage draft as an offline cache: a second source of truth with no conflict rule.
- Accepting unknown KPI rows: changes the template contract with no product decision.

## Order of work

Backend KPI rule and tests, client null-draft fix and tests, screen wire-up, delete stubs.

## Acceptance checks

- AC1 Submit sends PATCH then POST and the Head's queue shows the row.
- AC2 A failed save keeps the text and shows the message.
- AC3 The header equals the API period.
- AC4 An unknown KPI name returns 400 with a field error.
- AC5 No `reportlee.draft.*` localStorage write remains.
