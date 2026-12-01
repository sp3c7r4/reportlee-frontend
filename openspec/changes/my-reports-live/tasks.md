# Tasks

- [x] 1.1 FE Replace `loadReports(localStorage)` with `reportsApi.myReports`; loading, empty and failed (Try again) states (AC1)
- [x] 1.2 FE Reviewer line from the viewer's seat (AC2)
- [x] 1.3 FE The "Draft, continue" cue reads `reportsApi.draft`; period label comes from the current period, other periods say "Earlier period"
- [x] 1.4 FE Browser pass as Staff (list) and as a Staff member with none (empty). Head's reviewer line not viewed in the browser
- [ ] 2.1 Self-review (read-only screens): see below

## Validation

- `npm test`: 274 of 274 pass (no new unit test: the change is screen wiring over `reportsApi.myReports`, already covered in scripts/reports.test.ts).
- `npx tsc --noEmit`: exit 0. `npx biome check` on report-view.tsx: clean.
- Browser: Ivy (no reports) sees "All (0) ... No reports yet." Sam (submitted) sees "All (1), Pending (1)" and the row "Week of 30 November, Pending, Submitted 1 Dec 2026, 16:07" linking to /dashboard/reports/3.
- Not exercised: the failed state, a past period label, the Head's "You" line.
- Found, not in scope (Backlog): Home still says "Submit your Report, Week of 30 November is open" for a Staff member who already submitted.

## Self-review

AC1 met (browser). AC2 met in code (`reviewerLine`), not seen in a browser. No comment or copy claims something the code does not do. The "Earlier period" label is a stopgap: the report DTO carries `periodId` only. A test would not catch a wrong label; the list test would still pass if `labels` were empty.
