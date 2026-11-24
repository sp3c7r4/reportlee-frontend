# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The frontend types for a Report stay in `src/data/reports.ts`; only its records go | The backend's `ReportDto` was written to mirror them field for field, so a second copy in `src/lib` would be a third definition to keep in step |
| D2 | `src/lib/reports.ts` returns the API shapes unchanged, and the screens map nothing of their own | `homeFor` in `src/lib/home.ts` and the review queue already take rows and derive what they draw. A second shape module was planned (a `report-shape.ts`), then dropped: it would have duplicated one that exists |
| D3 | The review list is a **new** backend route, not a client-side filter of `GET /reports` | `GET /reports` is caller-scoped by design (`listOwn`). Filtering it in the browser would return nothing to review and would put the role rule in the UI, which the project forbids |
| D4 | `GET /workspaces/:wsId/reports` scopes by role in the service, next to `ReportAccess` | One choke point per rule. A Head's list is their Space, an Admin's is the Workspace, Staff get nothing |
| D5 | The route answers `{ id, authorMembershipId, authorName, space, spaceId, periodId, periodLabel, submissionStatus, reviewStatus, submittedAt }` | Exactly what Review, Home and the Space page draw; nothing else is fetched and then thrown away |
| D6 | The open period comes from `GET /reporting-periods/current`, with the Workspace from the frame | `SAMPLE_PERIOD` invented a deadline; the server owns the calendar, the late window and the label |
| D7 | Saving is debounced into an explicit Save, not a keystroke | A write per keystroke would spam the server and still lose the last one on navigation; the screen already has a Save control |
| D8 | A write is followed by a re-read of what it changed | Same rule as `members-and-spaces`: the server decides, the screen re-asks |

## Backend

**`GET /api/v1/workspaces/:wsId/reports`** (new, additive)

- Guards, in order: `jwtService.validateToken`, `requireCaller`, Zod params, `requireMembership`
  (404 for a non-member or a missing Workspace), then the role scope in the service.
- Query: `periodId?`, `status?` (`submitted` | `pending` | `approved` | `rejected`), `limit`
  (default 50, max 100), `offset` (default 0).
- Scope: Admin sees every row in the Workspace; Head sees rows whose author's `space_id` equals
  theirs; Staff get `[]`. The filter is SQL, not a post-filter in JavaScript.
- 200 → `{ timestamp, status, success, data: ReviewReportDto[] }`; 401 for a missing or dead
  token; 404 for a non-member; 400 for a bad query.
- Errors use `REPORT_MESSAGES`; the service throws, the controller does not string-build.

No change to any existing endpoint or response.

## Data

No migration. No new column, enum value or index. The query reads `reports`, `memberships` and
`reporting_periods`, which exist today.

## Frontend

- Screens and states: Review, Home and the Space page each render **loading** (a reserved block),
  **ready** (rows, or the sentence for an empty list) and **failed** (the call's message plus
  `Try again`). The submit form adds **saving** and **submitted**; the report page adds **missing**
  for a 404.
- Calls: `GET /reporting-periods/current`, `GET /reports/draft`, `PATCH /reports/draft`,
  `POST /reports/:id/submit`, `GET /reports`, `GET /reports/:id`, `GET /workspaces/:wsId/reports`,
  and `GET /workspaces/:wsId/members` for the tag list.
- Types that change: `src/data/reports.ts` loses its records; `RosterMemberDto` and
  `SpaceSummaryDto` are reused from `src/lib/members.ts`; nothing else.

## Rejected

- **Filtering `GET /reports` in the browser.** It returns the caller's own rows, so Review would
  always be empty, and it moves a role rule into the UI.
- **A new `report-summary` table.** The list is a join over rows that already exist.
- **Reusing `SAMPLE_PERIOD` until a later change.** The deadline is the one field a person is
  judged by; leaving it invented keeps the screen lying.

## Order of work

1. Backend route and scope, with tests.
2. `src/lib/reports.ts` plus its tests against a fake client.
3. `src/lib/report-shape.ts` plus its mappers' tests.
4. Submit form, then the report page, then Review, then Home and the Space page.
5. Delete the records from `src/data/reports.ts` and repoint the last importers.
6. Validation.

## Acceptance checks

- **AC1** `GET /workspaces/:wsId/reports` answers Admin (all), Head (their Space), Staff (`[]`),
  non-member (404), with a test per case against the test database.
- **AC2** A saved draft round-trips: save, re-read, and the sections, KPIs, tags and location match.
- **AC3** Submitting moves the status to `submitted`/`late` in the browser and the Home count moves
  with it on reload.
- **AC4** Submitting the same period twice is refused with a message and the first Report survives.
- **AC5** Review, Home and the Space page draw no sample row: `rg "from \"@/data/reports\""`
  finds only type imports, and no `SAMPLE_` constant exists.
- **AC6** Each list shows loading, then rows or the empty sentence; with the API stopped it shows
  the message and `Try again`.
- **AC7** `npm test`, `npx tsc --noEmit` and `npx biome check` over the touched files pass, and
  `openspec validate reports-live --strict` is valid.
