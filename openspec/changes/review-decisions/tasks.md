# Tasks

- [x] 1.1 BE Tests then route and service (AC1 to AC4), 13 tests. Written with the code, not red first; a mutation check (author guard disabled) failed two of them
- [x] 2.1 FE `reportsApi.review` with tests (red first: "reports.review is not a function")
- [x] 2.2 FE Queue wiring, banner removed, Reopen removed
- [x] 3.1 FE Browser pass as Head
- [ ] 4.1 Fresh-context review (permissions, writes). NOT DONE

## Validation

- Backend `npx vitest run tests/review-decisions.test.ts tests/reports.test.ts tests/report-access.test.ts tests/workspace-reports.test.ts tests/notifications.test.ts tests/comments.test.ts`: 6 files, 115 tests, 115 pass.
- Mutation check: with the author guard commented out, "does not let the author decide on their own report" and "lets an Admin decide on a report a Head wrote, and not the Head on their own" failed; restored, 13 of 13.
- Backend `npx tsc --noEmit`: exit 0. Frontend `npx tsc --noEmit`: exit 0. Frontend `npm test`: 289 of 289 pass (2 new). `biome check --write` on the touched files: clean.
- No migration: the review status and event kinds already held the values.
- Browser, local stack, as Head on Sam's report:
  - Request changes with an empty reason: dialog shows "Give a reason. The author reads it as the reason for the change." and nothing is sent.
  - With a reason: POST /reports/3/review [200], notice "Changes requested. The author has been told.", tabs moved to Pending (1) and Rejected (1), the dialog closed.
  - Through the API as the author: reviewStatus "rejected", the reason is in the thread under the Head's name, and a "report.decided" notification is unread.
  - Not exercised in a browser: Approve and bulk approve (backend covered for approve), an Admin deciding, a 409 shown in the dialog, 390px.
