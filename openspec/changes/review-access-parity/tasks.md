# Tasks

- [x] 1.1 BE Parity test over a seeded Workspace (AC1, AC2), red first: "user 1 report 1: expected 404 to be 200"
- [x] 1.2 BE `assertRead` lets an Admin read any submitted report in the Workspace (first tried: narrowing the list, reverted)
- [x] 1.3 BE Run the touched suites
- [ ] 2.1 Fresh-context review (permissions). NOT DONE

## Validation

- `npx vitest run tests/workspace-reports.test.ts tests/report-access.test.ts tests/reports.test.ts`: 3 files, 80 tests, 80 pass. `tests/role-guards.test.ts` added: 84 across 4 files.
- One existing assertion changed on purpose: reports.test.ts "lets an Admin read a Head's report, and a Staff report only when the Space has no Head" became "... with or without a Head in the Space" (the rule changed, the owner chose it). Added: an Admin still cannot PATCH or DELETE a report they did not write.
- `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- Live, local stack: as Admin, GET /workspaces/3/reports lists 1 row and GET /reports/3 answers 200 (it answered 404 before). Home as Admin shows "1 waiting for a decision" and "Hana Qa, Ivy Qa" as not submitted (it listed Sam too while the list was narrowed).
