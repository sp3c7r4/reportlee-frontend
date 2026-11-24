# Tasks

## 1. Backend: the review list

- [x] 1.1 BE Add `ReviewReportDto` and its mapper to `report.dto.ts`
- [x] 1.2 BE Add the scoped query to `report.repository.ts` (Admin all, Head own Space, Staff none)
- [x] 1.3 BE Add `listForReview` to `report.service.ts`, scoping by role and reusing `ReportAccess`
- [x] 1.4 BE Add the controller method and `GET /workspaces/:wsId/reports`, guards in order
- [x] 1.5 BE Add the query schema and the messages to `report.schema.ts` / `report.message.ts`
- [x] 1.6 BE Tests: Admin all, Head their Space, Staff empty, non-member 404, bad query 400

## 2. Frontend: the client

- [x] 2.1 FE `src/lib/reports.ts` gained `createReports` and a `reportsApi` singleton on top of the
      storage helpers that were already there: currentPeriod, draft, saveDraft, submit, myReports,
      one and reviewList
- [x] 2.2 FE `scripts/reports.test.ts`: 9 tests over a recording fake client — path per call, the
      save body carrying the period and every section, the paging query, a null list becoming an
      empty one, a failure passed through word for word, and one Report by id.

## 3. Frontend: the screen shapes

- [x] 3.1 FE Dropped. `homeFor` in `src/lib/home.ts` already takes the reports, roster, period,
      tasks and viewer and returns the attention list, the decisions and the counts, so a second
      shape module would be a duplicate of one that exists. Home is wired by feeding `homeFor`
      the API's rows (4.4), not by adding a mapper.
- [x] 3.2 FE Dropped with 3.1: `src/lib/home.ts` has its own tests.

## 4. Frontend: the screens

- [ ] 4.1 FE `submit-report.tsx` loads the current period and the draft, saves, submits, and shows
      saving, field errors, the server message and the submitted state
- [x] 4.2 FE `report-view.tsx` reads `GET /reports/:id` with loading, missing, failed and ready. A
      404-shaped answer is "missing"; any other failure is "failed" with the call's words and a
      retry, because a network blink must not tell a person their Report was deleted. The local
      "seen" clock write is gone: the server's `firstSeenAt` and `windowStartedAt` are used.
      **Not proved in the browser:** the Workspace has no submitted Report, and an Admin cannot
      author one (`403 ADMIN_CANNOT_AUTHOR`), so the ready state is covered by the API contract and
      the missing state was walked instead (id 9, correct). A staff account is needed for that pass.
- [ ] 4.2a FE The period label on a past Report shows its id: `periodLabel` is sample-bound. The
      fix is an additive `periodLabel` on the report DTO, which is a backend change of its own.
- [x] 4.3 FE `review-queue.tsx` reads `GET /workspaces/:wsId/reports` with the roster and the open
      period, and draws loading, failed (the call's words) and ready. `queueFor`, `missingFor` and
      `canDecide` now take `ReviewRow`, the six fields a queue row needs, so a reviewer's screen no
      longer downloads a colleague's whole Report to draw a name. **Decisions are not wired:** the
      buttons answer with a notice that decisions arrive with `review-decisions`, instead of
      writing to localStorage and telling the author they were notified.
- [x] 4.4 FE `home-screen.tsx` reads `GET /reporting-periods/current`, the review list and the
      caller's own reports, merges them by id (own rows win, so their decision history survives) and
      feeds `homeFor` with the real roster; `SAMPLE_PERIOD`, `SAMPLE_NOW` and `SAMPLE_REPORTS` are
      gone from the screen, and `HomeReport` in `src/lib/home.ts` accepts a review row (which has no
      `events`) or a full Report
- [x] 4.5 FE the Space page's Reports tab and its four figures read the review list. A Head is
      already scoped by the server; an Admin's answer covers every Space, so the Space name filters
      what arrives. `reportsInSpace` and `spaceStats` now take `SpaceReport`, the five fields the
      figures need, and the row label comes from the API's `periodLabel` instead of the sample
      lookup. Walked in the browser: Engineering shows "0 of 1 submitted, 0 pending, 0 approved,
      1 missing" and "Nobody in this Space has submitted a Report yet."
- [ ] 4.6 FE delete `SAMPLE_NOW`, `SAMPLE_PERIOD`, `COLLEAGUES` and the sample reports from
      `src/data/reports.ts`; leave the types

## 5. Validation

- [ ] 5.1 `npm test`, `npx tsc --noEmit`, `npx biome check` on the touched files
- [ ] 5.2 `npx tsc --noEmit` and `npx vitest run` in the backend, plus `npm run build`
- [ ] 5.3 `npx openspec validate reports-live --strict`
- [ ] 5.4 Browser: write and submit a report, reload, open it, review it as an Admin, and the
      API-down state on each list
- [ ] 5.5 A `## Validation` section at the end of this file with the output pasted
