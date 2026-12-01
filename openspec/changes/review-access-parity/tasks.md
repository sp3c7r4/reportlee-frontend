# Tasks

- [x] 1.1 BE Parity test over a seeded Workspace (AC1, AC2), red first: "user 1 report 1: expected 404 to be 200"
- [x] 1.2 BE Admin filter in `listForReview` matching `relation`
- [x] 1.3 BE Run the touched suites
- [ ] 2.1 Fresh-context review (permissions). NOT DONE

## Validation

- `npx vitest run tests/workspace-reports.test.ts tests/report-access.test.ts tests/reports.test.ts tests/role-guards.test.ts`: 4 files, 83 tests, 83 pass.
- Two existing assertions changed because the rule changed: the Admin list expectation, and one fixture that submitted as a Staff member of a Space with a Head.
- `npx tsc --noEmit`: exit 0. `npx biome check --write` on the three touched files: clean.
- `npm run check:circular`: the one pre-existing cycle (user.model, user-role.model), nothing new.
- Live: as Admin, GET /workspaces/3/reports used to list a row that GET /reports/3 answered 404 for. Re-check after the dev server restarts is in the next change's browser pass.
