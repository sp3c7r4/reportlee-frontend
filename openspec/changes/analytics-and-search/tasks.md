# Tasks

- [x] 1.1 BE Search route with tests (AC2): 14 tests, written with the code; a mutation check (Staff scope widened) failed two of them
- [x] 2.1 FE `createSearchApi` with `scripts/search-api.test.ts` (red first: no export `createSearchApi`), the panel reads `?q=` (AC1)
- [x] 2.2 FE My record from the API (AC3); honest team analytics state (AC4)
- [x] 3.1 FE Browser pass as Head (search) and Staff (My record)
- [ ] 4.1 Self-review (read-only screens): below

## Validation

- Backend `npx vitest run tests/search.test.ts tests/reports.test.ts tests/workspace-reports.test.ts`: 3 files, 88 tests, 88 pass. `npx tsc --noEmit`: exit 0.
- Frontend `npm test`: see the final run. 4 new tests in scripts/search-api.test.ts. `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- Browser, local stack:
  - Head: /dashboard/search?q=backlog loaded with the term in the box and listed "Sam Qa, Week of 30 November" linking to /dashboard/reports/3.
  - Staff: /dashboard/my-record shows On-time rate 100% ("1 of 1 expected Reports arrived"), Late 0, Missing 0, Average time to decision 1.7 h. It used to say Missing 1 for a Staff member who had submitted.
  - Not exercised: the Head or Admin analytics page in a browser, a failed search, the Ctrl K overlay, 390px.

## Self-review

AC1, AC2 (backend tests), AC3 (browser) met. AC4 is in code only. No comment or copy claims something the code does not do: the search help text still says scope follows the role, which the server does. A test would still pass if the overlay showed more than five rows, since the overlay cap has no test.
