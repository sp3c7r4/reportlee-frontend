# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | My Space redirects to the existing Space page | That page already has the Space's Reports, members and KPI template and the server's own guard; a second copy would drift |
| D2 | The id is read from `membership.spaceId` | Never from a query or path: the project rule on roles |
| D3 | Exports are disabled, not built | Building an export is its own change (files, data scope, audit). Removing the lie is what this change owes |
| D4 | Profile stays "Soon" | No profile page exists; the API route is there for a later change |

## Backend

No backend change.

## Data

No backend change, no migration.

## Frontend

- Screens: `/dashboard/space` (new), the account menu, Settings.
- States: My Space shows "Opening your Space." then redirects, or the no-Space message.
- Calls: none new.

## Rejected

- Rendering the Space screen inside `/dashboard/space`: duplicates a route and its breadcrumbs.
- Keeping the export buttons and a toast: the toast was the lie.

## Order of work

Route and component, menu item, Settings, browser check as a Head.

## Acceptance checks

- AC1 The Head's My Space lands on their Space.
- AC2 Notification preferences opens its page.
- AC3 The export buttons are disabled and no export message exists.
