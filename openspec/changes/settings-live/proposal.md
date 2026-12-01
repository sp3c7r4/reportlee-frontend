# Settings live

## Why

Audit F-03, F-22, F-24. "Save schedule" says Saved and sends nothing; the "takes effect" date is in the past;
notification preference switches do not persist.

## What changes

- Save schedule calls `PUT /workspaces/:id/schedule` and shows the server's date.
- The notification screen reads and writes its switches through the existing `GET` and `PUT /user/profile`.
- Backend: `PUT /user/profile` accepts `preferences.categories` (four booleans), merges two levels, and reads the validated body.

## Capabilities

- New: `settings`

## Impact

- FE: settings screen, notification preferences screen, `src/lib/settings.ts`.
- BE: `user.schema.ts`, `user.service.ts`, `user.controller.ts`, `preferences.ts`. Additive. No migration: `users.preferences` is an existing jsonb column.
- Fresh-context review (writes).
