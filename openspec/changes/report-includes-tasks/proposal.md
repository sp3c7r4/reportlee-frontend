## Why

While a person reports, the tasks they were given are somewhere else. A report should carry them: when someone submits a
report for a cycle, the tasks they held in that cycle, with their state at that moment, are part of the report. QA, 2026-12-14.

## What changes

- The report form shows the author's tasks for the cycle, read only, with the note that they will be included.
- On submit, the server freezes those tasks into the report: title, status, priority, due date and who assigned it.
- The Report page and the review screen show a Tasks section with that frozen list.
- A task whose status changes after submission does not change the submitted report.

## Capabilities

### New Capabilities
- `report-tasks`: which tasks a submitted report carries, and how they are captured.

### Modified Capabilities
- None.

## Impact

- **Depends on `tasks-create-and-assign` and `tasks-backend`** (the tasks must exist on the server first).
- **STOP for approval: migration** `0006_report_tasks_snapshot.sql`, one nullable `jsonb` column on `reports`. Additive.
- **Changes an existing response shape:** the Report JSON gains `tasks` (an array, empty for reports submitted before this
  change). Additive, so the frontend can ship after the backend. Needs approval under the rules.
- Backend: `report.service.ts` (submit), report DTO and read path. Frontend: `src/lib/reports.ts`, `submit-report.tsx`,
  `report-view.tsx`, the review row.
- Fresh-context review required (data writes, reports).
- No new dependency.
