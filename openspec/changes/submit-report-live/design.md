# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Reuse `reportsApi.currentPeriod/draft/saveDraft/submit` | They exist, are tested, and have no caller |
| D2 | Save is debounced (1.5 s) and flushed before submit | One write per pause, and submit never races a pending save |
| D3 | The form shows only the Space template rows (no add, rename or remove); the server keeps ignoring unknown names (reports-live D13) | A backend rejection would reverse a tested decision (AC10, AC16 of reports-live). Default taken, listed in the report |
| D4 | The submit stub and `writeDraft` are deleted, not kept as fallback | A fallback is how the screen came to lie |

## Backend

No new endpoint. `PATCH /reports/draft` keeps its guards (`jwt.validateToken`, `requireCaller`, Zod, ReportAccess).
No backend change.

## Data

No migration, column, enum value or index.

## Frontend

- States: loading period, editing, saving, saved, failed, submitting, submitted, period closed.
- Calls: `GET /reporting-periods/current`, `GET /reports/draft`, `PATCH /reports/draft`, `POST /reports/:id/submit`.
- Errors: 400 field errors beside the field; 403, 404, 409 as a message under the form; network failure with Try again.
- Types: the client's `draft` is widened to `ReportDraft | null` (the API answers `data:null` for no draft).

## Rejected

- Keeping the localStorage draft as an offline cache: a second source of truth with no conflict rule.
- Rejecting unknown KPI names in the backend: reverses a tested decision.
- Accepting unknown KPI rows: changes the template contract with no product decision.

## Order of work

Backend KPI rule and tests, client null-draft fix and tests, screen wire-up, delete stubs.

## Acceptance checks

- AC1 Submit sends PATCH then POST and the Head's queue shows the row.
- AC2 A failed save keeps the text and shows the message.
- AC3 The header equals the API period.
- AC4 No Add KPI, rename or Remove control is rendered.
- AC5 No `reportlee.draft.*` localStorage write remains.
