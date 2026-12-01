# Tasks

- [x] 1.1 BE Migration `0003_report_comments.sql` and model
- [x] 1.2 BE Comments module with tests (AC1 to AC4)
- [x] 1.3 BE Tasks module: DEFERRED (see proposal)
- [x] 2.1 FE `src/lib/comments.ts` with `scripts/comments.test.ts`
- [x] 2.2 FE Discussion and Report page wired; task raising removed; Tasks copy made honest
- [x] 3.1 Migration 0003 applied to the local dev database by the owner (`npm run migrate`: 0003 applied, 3 skipped)
- [x] 3.2 FE Browser pass as Head (author reply and a refused post not exercised in the browser)
- [ ] 4.1 Fresh-context review (schema, writes). NOT DONE

## Validation

- Backend `npx vitest run tests/comments.test.ts tests/migration-0002.test.ts tests/notifications.test.ts tests/reports.test.ts tests/workspace-reports.test.ts`: 5 files, 105 tests, 105 pass. tests/comments.test.ts is 9 tests; written after the code, so no red run.
- The test database applies the new migration through `setupTestDb` (a local `_test` database, enforced by the helper). `tests/helpers/db.ts` gained the migration and the table in its reset and drop lists.
- Backend `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- Frontend `npm test`: 287 of 287 pass (4 new in scripts/comments.test.ts). `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- Migration: run by the owner on the local dev database. Output: "0003_report_comments.sql applied, 3 skipped". Before it, GET /reports/3/comments answered 500; after it, 200.
- Browser, local stack, as Head (qa-head@example.com) on Sam's report:
  - Discussion showed "No discussion yet." and "Start a thread". Typed a comment and pressed Post comment: POST /reports/3/comments [201], and the thread showed "Hana Qa, 2026-12-01" with the text (the author name comes from the server, not "Former member").
  - Reload: the comment is still there. The panel also read "Reviewed by: You" for the Head.
  - Not exercised in a browser: the author's reply, a refused post (covered by backend tests), 390px.
