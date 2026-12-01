# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Home waits for `reports !== null`, and sets it last | The reports are the last state to land; the draft flag is set just before so the first draw is complete |
| D2 | The password is cleared in an effect cleanup | The hidden page is kept by the framework; a cleanup runs when it is hidden |
| D3 | Staff are not sent to the roster call at all | The server refuses them; a request that is certain to fail is noise and a misleading screen |
| D4 | The slug hyphen (E-10) is not touched here | The code is in `workspace-step.tsx` and `src/lib/workspaces.ts`, which carry another open change by the owner; the rules say to stop on a second change in the same file. Backlog |

## Backend

No backend change.

## Data

No backend change, no migration.

## Frontend

- Screens: Home, sign-up, Members, Settings (Head), submit form, report page, 404.
- States: Home gains a real loading state before its data; Members gains a no-access state.
- Calls: none added; one removed (Staff roster).

## Rejected

- A spinner timeout on Home: it hides the real cause, the data order.
- Clearing the whole sign-up form on unmount: only the password is a secret.

## Order of work

Home, sign-up, Members, copy, overflow, 404, browser checks.

## Acceptance checks

- AC1 Home never shows "Submit your Report" for a Staff member who has submitted.
- AC2 The hidden sign-up password input is empty after leaving.
- AC3 Staff on Members see the no-access sentence.
- AC4 /no-such-page shows the branded 404 with two links.
