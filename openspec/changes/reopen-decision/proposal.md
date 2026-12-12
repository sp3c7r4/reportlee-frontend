## Why

A reviewer approves a Report and then notices a mistake or gets new information. Today nothing can be done: the Review
screen answers "Reopening is not available yet." and the Approved tab is a dead end. The database already has a `reopened`
Report event kind, so the model expected this. The cost of the gap is a Head asking an Admin to edit data by hand, or an
author resubmitting a duplicate.

## What changes

- A reviewer can reopen an **approved** Report. It returns to Pending, the author is told, and the reviewer must give a
  reason that appears in the Discussion thread and the Timeline.
- The Approved tab and the Report page gain a Reopen action for the reviewer who owns the Report.
- Rejected Reports are not reopened: a rejected Report is already open to its author for editing.

## Capabilities

### New Capabilities
- `reopen-decision`: taking back an approval so the Report is reviewed again.

### Modified Capabilities
- None.

## Impact

- **Backend:** `src/modules/report/report.service.ts` (new `reopen`), report routes, notification kind `report.reopened`,
  audit action `report.reopened`. The `reopened` event kind and the `pending` review status already exist.
- **No migration, no enum change.** The reason is stored as a comment, as "request changes" does today (confirm while
  building; if the reason must live on the event row, that is a migration and the change stops).
- **Frontend:** `src/lib/review.ts`, `src/components/review/review-queue.tsx` (remove the "not available yet" branch),
  `src/components/reports/report-view.tsx`, `src/lib/notifications.ts`.
- No new dependency. No money.
