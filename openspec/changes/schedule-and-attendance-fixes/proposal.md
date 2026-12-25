## Why

The weekday is free text, so a typo is refused only on save. A wrong check-in cannot be fixed. The photo and map
actions read as plain links. Source: "Reportlee: Refined Feature List", items 2.1, 3.1 and 3.2.

## What Changes

- "Day of the week" becomes a Monday to Sunday dropdown.
- The attendance date comes from the server and nobody types it. Staff see it read-only, for today.
- Admins can correct a check-in or check-out time with a reason. Every correction is kept.
- "View photo" and "Open in Google Maps" become buttons, hidden when there is nothing to open.

## Capabilities

### New Capabilities
- `schedule-day-choice`: picking the reporting weekday.
- `attendance-day-view`: which day each role sees, and the record actions.
- `attendance-corrections`: how an Admin fixes a record.

### Modified Capabilities

None.

## Impact

Backend: one migration and one route. Frontend: Settings and Attendance screens. No new dependency.
