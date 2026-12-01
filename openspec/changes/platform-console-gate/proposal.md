# Platform console gate

## Why

Audit F-16. `/super-admin` renders "Platform console, Reportlee staff only" with sample workspaces to anyone,
signed out included. No platform role exists in `UserRole`.

## What changes

- The `/super-admin` routes are removed from the app until a platform role exists. They answer the standard 404.
- The sample data and links to it are deleted.

## Capabilities

- New: `platform-console`

## Impact

- FE only: delete `src/app/super-admin/`, `src/components/console/`. Permissions-adjacent: fresh-context review.
- A real platform role is a product and auth decision; recorded in the ROADMAP Backlog, not built.
