# Tasks

## 1. Close what is already half done

- [ ] 1.1 BE Add `periodLabel` to `ReportDraftDto` and `ReportDto`, joined from the period
- [ ] 1.2 FE Use it on the Report page and the Space page, and delete `periodLabel()` from
      `src/data/reports.ts`
- [ ] 1.3 FE `submit-report.tsx`: the open period, the draft, save and submit through the API,
      with saving, field errors, the server's message and the submitted state
- [ ] 1.4 FE The Head pass on Members: no email column, the invite fixed to their Space
- [ ] 1.5 FE Click the writes with a spare seat: role change, Move Space, deactivate, create and
      archive a Space
- [ ] 1.6 FE The API-down state on the Members and Spaces lists

## 2. Decisions

- [ ] 2.1 BE Migration `00XX_report_comments.sql` (this one carries the decision reasons too)
- [ ] 2.2 BE `CommentDto`, the repository read and write, the service that records the event and
      the comment in one transaction
- [ ] 2.3 BE `POST /reports/:id/decisions` with its guards and the empty-reason field error
- [ ] 2.4 BE Tests: approve, reject without a reason (400), reopen, staff (403), own Report (403),
      another Space (404)
- [ ] 2.5 FE `src/lib/decisions.ts` plus `scripts/decisions.test.ts`
- [ ] 2.6 FE The Review buttons decide, then re-read; the queue stops saying decisions are unwired

## 3. Comments and tasks

- [ ] 3.1 BE `GET` and `POST /reports/:id/comments`, scoped by `ReportAccess`
- [ ] 3.2 BE Migration `00XX_tasks.sql`, the module, and `GET`/`POST`/`PATCH` on
      `/workspaces/:wsId/tasks`
- [ ] 3.3 BE Tests: a comment stored with its author, a comment on an unreadable Report (404), a
      task created, completed, reopened, and a task in another Workspace (404)
- [ ] 3.4 FE `src/lib/collaboration.ts` plus its tests
- [ ] 3.5 FE `report-discussion.tsx` and `task-board.tsx` read and write the API; `src/data/tasks.ts`
      keeps its types only

## 4. Search and notifications

- [ ] 4.1 BE `GET /workspaces/:wsId/search`, capped at 20 per kind, scoped by role
- [ ] 4.2 BE Tests: an Admin finds a colleague and their Reports; a Staff member's search never
      returns another person's Report text
- [ ] 4.3 FE `src/lib/discovery.ts` plus its tests, then the search overlay
- [ ] 4.4 FE The bell and the Notifications screen read the four existing routes;
      `src/data/notifications.ts` keeps its types only

## 5. Insights, settings and the console

- [ ] 5.1 BE `GET /workspaces/:wsId/insights`, the four figures plus `bySpace`
- [ ] 5.2 BE Tests: the figures match the rows, an empty period is empty, a period before the
      Workspace existed is empty
- [ ] 5.3 FE `src/lib/insights.ts` plus its tests, then Analytics with its empty sentence
- [ ] 5.4 FE Workspace settings write through `PATCH /workspaces/:wsId` and the schedule route
- [ ] 5.5 BE `GET /platform/workspaces` guarded by the platform admin flag, with tests for 403
- [ ] 5.6 FE The console reads it; `src/data/viewer.ts` loses `WORKSPACES`

## 6. Remove the last sample records

- [ ] 6.1 FE Delete every record from `src/data/reports.ts` and `src/data/members.ts`; rewrite the
      test fixtures that imported them to build their own rows
- [ ] 6.2 FE `rg "SAMPLE_" src` is empty and every `@/data` import is a type import

## 7. Validation

- [ ] 7.1 `npm test`, `npx tsc --noEmit`, `npx biome check` on the touched files
- [ ] 7.2 Backend `tsc`, `npx vitest run` for the touched suites, then the full suite once
- [ ] 7.3 `npm run build` from a clean tree
- [ ] 7.4 `npx openspec validate finish-every-screen --strict`
- [ ] 7.5 Browser: every repointed screen as Admin, Head and Staff, including one failed call and
      one empty list per screen
- [ ] 7.6 A `## Validation` section at the end of this file with the output pasted
