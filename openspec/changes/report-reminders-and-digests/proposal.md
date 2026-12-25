## Why

People forget a Report until it is overdue, and Admins and staff only learn how a week went by opening the app.
Source: "Reportlee: Refined Feature List", items 1.1 and 1.2.

## What Changes

- Reminder emails to each person who has not submitted: the day before, on the due date, and when overdue.
- Admins can see which reminders were sent and to whom.
- A weekly digest email on a day and time the Admin chooses. Admins: submitted, missed, pending and attendance
  highlights. Heads: the same for their Space. Staff: their own Reports, upcoming deadlines and open tasks.
- A `reminders` switch in notification preferences. The existing `summaries` switch controls the digest.

## Capabilities

### New Capabilities
- `report-reminders`: when and to whom a reminder is emailed, and what Admins can see of it.
- `period-digests`: the weekly recap email for each role.

### Modified Capabilities

None.

## Impact

Backend: one migration, one reminder log route, two Workspace settings, two email templates, the hourly job.
Frontend: preference switches, digest day and time in Settings, a sent-reminders list. No new dependency.
Email volume through SES grows with headcount.
