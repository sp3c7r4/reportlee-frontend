## Why

Reviewers read every Report in full to find the problems. Today AI writes a summary for a whole period, not for one
Report. Source: "Reportlee: Refined Feature List", item 5.1.

## What Changes

- Each submitted Report gets a short AI summary: key points, issues raised, action items.
- It shows on the Report view. The author or an Admin can regenerate or edit it.
- Issues raised feed the Admin's weekly digest (needs `report-reminders-and-digests`).

## Capabilities

### New Capabilities
- `report-summaries`: creating, reading and changing the summary of one Report.

### Modified Capabilities

None.

## Impact

Backend: one migration, a queued job, three routes. Frontend: Report view. Uses the existing AI provider, no new
dependency. AI spend grows with every submission.
