# Audit and notifications

## Why

Audit F-05, F-11, F-25, F-38. The audit log screen reads the browser and claims "append-only"; notifications
and the bell show invented rows; nothing ever creates a notification; two backend responses break the envelope.

## What changes

- New `GET /workspaces/:wsId/audit` (Admin) and the Settings audit screen reads it.
- `NotificationService.create` is called on submit, invite, accept, role change and decision.
- The notifications screen and the bell read `GET /notifications` and `/unread-count`.
- `/auth/health` and `GET /notifications` follow the envelope.

## Capabilities

- New: `audit`. New: `notifications`

## Impact

- BE: audit read, notification callers, envelope. FE: three screens. No migration (tables exist). Fresh-context review.
