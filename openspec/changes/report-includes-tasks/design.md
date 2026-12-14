# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Snapshot at submit, stored on the report as `tasks_snapshot jsonb` (nullable) | "The report contains the task with its current state" means at the time of reporting. A frozen list stays true for the reviewer |
| D2 | Which tasks: assigned to the author, in this Workspace, and (status not Done, or `completed_at` inside the cycle) | Open work plus what was finished this cycle. Older Done tasks are history |
| D3 | The list is built in `ReportService.submit`, inside the same transaction as the status change | One choke point. A failed submit stores no snapshot |
| D4 | The form's list is a live read of `GET /tasks?view=mine`, labelled "included on submit" | Nothing is stored for a draft |
| D5 | Read access is the report's own `ReportAccess` | No new rule, nobody gains access to tasks they could not see |

## Backend

No new route. `POST /reports/:id/submit` now also writes the snapshot, `GET /reports/:id` returns it.

Report JSON gains, additive:

```json
"tasks": [
  { "id": "12", "title": "Add the figures", "status": "doing", "priority": "high",
    "dueAt": "2026-12-15", "assignedByName": "Hana Qa" }
]
```

Reports submitted before this change answer `"tasks": []`. Every response and error status of submit is unchanged.

## Data

Migration `0006_report_tasks_snapshot.sql`: `ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "tasks_snapshot" jsonb;`. No index.
Statement is idempotent. STOP for approval.

## Frontend

- `submit-report.tsx`: read only task list with the included note, empty and loading states.
- `report-view.tsx` and the review row: a Tasks section from `report.tasks`.
- Mirrored types: `Report.tasks` in `src/data/reports.ts` and `src/lib/reports.ts`, and the backend DTO, listed in one change.

## Rejected

- Live join at read time. A reviewer would see the state at the time of reading, not of reporting.
- Letting the author pick which tasks to include. QA asked for automatic.

## Order of work

Needs the tasks to exist. Then migration, backend submit and read path, then frontend.

## Acceptance checks

- AC1 Submit stores the open tasks and the ones completed in the cycle.
- AC2 A later status change leaves the submitted report as it was.
- AC3 A report with no tasks shows the empty message.
- AC4 A reviewer who may read the report sees the list, and one who may not gets 403 or 404 as today.
- AC5 Old reports still open and show an empty list.

## Open questions

- **Q2:** snapshot (default, D1) or live status on the report? Default taken: snapshot.
- **Q3:** should tasks the author assigned to others also appear in their own report? Default: no, only tasks held by the author.
