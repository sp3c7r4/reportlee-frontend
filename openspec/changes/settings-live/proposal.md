# Settings live

## Why

Audit F-03, F-22, F-24. "Save schedule" says Saved and sends nothing; the "takes effect" date is in the past;
notification preference switches do not persist.

## What changes

- Save schedule calls `PUT /workspaces/:id/schedule` and shows the server's `effectiveFrom`.
- New `GET` and `PATCH /user/preferences` backed by a nullable `users.preferences` jsonb column.
- The account notifications page reads and writes it.

## Capabilities

- New: `settings`

## Impact

- FE: settings screen, account notifications page. BE: new route, one nullable column, one migration.
- Needs your approval for the migration (autopilot takes the default and lists it). Fresh-context review.
