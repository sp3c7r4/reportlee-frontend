# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Remove rather than gate | Gating needs a platform role that does not exist; a client-side gate is not access control |
| D2 | Delete the sample data with it | Nothing else reads it (checked at build time) |

## Backend

No backend change.

## Data

No backend change, no migration.

## Frontend

Delete `src/app/super-admin/` and `src/components/console/`; remove any link to them. States: none.
Types: samples used only by the console are deleted if unreferenced.

## Rejected

- A cookie or role-string check in the page: the project rule says that is not access control.

## Order of work

Grep for references, delete, build.

## Acceptance checks

- AC1 `/super-admin` and `/super-admin/workspaces` return 404 in every state.
- AC2 `tsc` passes with nothing referencing the deleted files.
