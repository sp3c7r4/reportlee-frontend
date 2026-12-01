# End-to-end polish

## Why

E2E review E-08, E-09, E-11, E-12, E-13, E-14 and E-15: a flash of wrong content on Home, the sign-up password staying in the page, an empty Members screen with a pointless Try again for Staff, copy that used the wrong name or the old plan wording, long words overflowing on phones, and the bare 404 page.

## What changes

- Home draws nothing until the reports have arrived. Before, it computed from empty data and for a moment told every person to submit and listed everyone as not submitted.
- Sign-up clears its password when the page is left, so the framework's hidden copy of the page holds none.
- Members for a Staff member says it belongs to Admins and Heads, and does not call the API.
- Settings for a Head says "Ask your Workspace Admin" (it used the Head's own name).
- The submit form's disabled AI button says "Not on this plan." like the other screens.
- Report text wraps long unbroken words on any width.
- A branded 404 page with a way home and a way to the dashboard.

## Capabilities

- Modified: `polish`

## Impact

- FE only: `home-screen.tsx`, `signup-form.tsx`, `people-screens.tsx`, `settings-screen.tsx`, `drafting.ts`, `report-view.tsx`, `src/app/not-found.tsx`, `scripts/drafting.test.ts`.
- One existing assertion changed on purpose: `scripts/drafting.test.ts` expected the reason to match /Team/ and now expects /not on this plan/i, the same wording change F-23 made for Settings.
- Self-review (read-only screens and copy).
