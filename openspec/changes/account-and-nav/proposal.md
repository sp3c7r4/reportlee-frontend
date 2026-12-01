# Account and navigation

## Why

E2E review E-04, E-05, E-06. The Head's "My Space" link was a 404 (audit F-10, never in a fix change). "Export reports" said it exported CSV and JSON and sent nothing. The account menu showed "Notification preferences" as "Soon" although the page works.

## What changes

- New `/dashboard/space`: sends a person to their own Space page, taking the id from their Membership; a person with no Space is told so.
- The account menu item "Notification preferences" opens `/dashboard/account/notifications`. "Profile" stays "Soon": there is no page.
- Settings: both export buttons are disabled and say "Not available yet"; the copy no longer says exports are logged.

## Capabilities

- New: `navigation`

## Impact

- FE only: `src/app/dashboard/space/page.tsx`, `src/components/people/my-space.tsx`, `sidebar-footer.tsx`, `settings-screen.tsx`.
- Read-only navigation plus the removal of a false claim. Self-review.
