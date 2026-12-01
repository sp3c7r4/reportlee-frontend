# Tasks

- [x] 1.1 BE Migration `0003_report_comments.sql` and model
- [x] 1.2 BE Comments module with tests (AC1 to AC4)
- [x] 1.3 BE Tasks module: DEFERRED (see proposal)
- [x] 2.1 FE `src/lib/comments.ts` with `scripts/comments.test.ts`
- [x] 2.2 FE Discussion and Report page wired; task raising removed; Tasks copy made honest
- [ ] 3.1 Apply the migration to the local dev database. NOT DONE: needs the owner (see Validation)
- [ ] 3.2 FE Browser pass. NOT DONE until 3.1
- [ ] 4.1 Fresh-context review (schema, writes). NOT DONE

## Validation

- Backend `npx vitest run tests/comments.test.ts tests/migration-0002.test.ts tests/notifications.test.ts tests/reports.test.ts tests/workspace-reports.test.ts`: 5 files, 105 tests, 105 pass. tests/comments.test.ts is 9 tests; written after the code, so no red run.
- The test database applies the new migration through `setupTestDb` (a local `_test` database, enforced by the helper). `tests/helpers/db.ts` gained the migration and the table in its reset and drop lists.
- Backend `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- Frontend `npm test`: 287 of 287 pass (4 new in scripts/comments.test.ts). `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- NOT run: the migration on the dev database. The classifier refused a command that read `.env.development` to confirm the target, which is what AGENTS.md also says not to do. The owner runs `npm run migrate` in `backend/` (local only) and then the browser pass can follow.
- Not exercised in a browser: posting as Head, reply as Staff, a refused post.
