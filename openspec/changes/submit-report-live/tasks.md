# Tasks

- [x] 1.1 FE Test then add `reportsApi.send` (save, then submit the saved id) and a nullable `draft` (AC1, AC2)
- [x] 2.1 FE Load period, template and draft in `submit-report.tsx`; remove `SAMPLE_PERIOD` and `SAMPLE_NOW` (AC3)
- [x] 2.2 FE Debounced server save and honest save label (AC2, AC5)
- [x] 2.3 FE Submit through `send`; delete the `submitReport` stub (AC1)
- [x] 2.4 FE Closed-period gate from the server period
- [x] 2.5 FE KPI card shows template rows only (AC4)
- [ ] 3.1 FE Browser pass as Staff and Head, including a failed save. NOT DONE: no signed-in session and no known test password (see Validation)
- [ ] 4.1 Fresh-context review (data writes). NOT DONE

## Validation

- `npm test`: 269 tests, 269 pass, 0 fail (4 new in scripts/reports.test.ts, red first: "reports.send is not a function").
- `npx tsc --noEmit`: exit 0.
- `npx biome check` on submit-report.tsx, src/lib/reports.ts, scripts/reports.test.ts: 0 errors, 0 warnings.
- `npm run build`: exit 0, 34 s.
- Em dash scan on touched source files: no hits.
- Browser: `/dashboard/reports/new` redirects to `/login` (signed out). The pass was not run.
- Known gaps: report edit mode still saves to localStorage (PATCH /reports/:id not wired); Home still reads the old local draft key, so its "draft in progress" cue never shows.
