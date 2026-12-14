# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The flow table in `otp.ts` stays the only place a destination is decided. The signup destination becomes a function: saved invitation path, else `/onboarding` | Keeps the rule that the URL never names the destination (open redirect) |
| D2 | `takePendingInvitePath` is called by every place that ends a sign-in or sign-up: password, OTP, verify | Today only the password form does |
| D3 | The saved token carries a timestamp and expires after seven days | A stale token must not fire on a later, unrelated sign-in |
| D4 | Onboarding redirects to the dashboard when any Membership exists, except an Admin with unfinished setup | Today only an Admin membership changes the flow. D3 of `onboarding-writes-through` is kept for that Admin case |
| D5 | The page `/invite/<token>` is unchanged | It already previews, accepts and sets the last Workspace |

## Backend

No backend change. `POST /invitations/preview` and `POST /invitations/accept` are used as they are. Accept already flips the
row to `accepted`, so the Admin's pending list drops it with no server work (`invitation.repository.ts`, `acceptIfPending`).

## Data

No migration.

## Frontend

- `src/lib/invitations.ts`: store `{ token, savedAt }`, reject a token older than seven days, one read-and-clear function.
- `src/lib/otp.ts`: `destination` for `signup` and `login` flows resolved through that function.
- `verify-form.tsx`, `otp-login-form.tsx`, `login-form.tsx`: use the shared resolver. No new network call.
- `signup-form.tsx`: show a note when an invitation is saved. It cannot name the address: `POST /invitations/preview` needs a signed-in caller, and a person signing up is not signed in yet.
- `onboarding-flow.tsx`: redirect when a Membership exists, per D4.
- Mirrored types: none change.

## Rejected

- Accepting inside the verify step. The accept page already shows the preview and handles wrong-address errors.
- Putting the token in the sign-up URL. Tokens stay out of URLs and history (`invite-accept-page` D3).

## Order of work

Logic and tests in `invitations.ts`, then the flow table, then the forms, then onboarding, then a browser pass.

## Acceptance checks

- AC1 New account from a link lands on the invited Workspace dashboard with no onboarding screen.
- AC2 The invited Workspace appears in the switcher and is selected.
- AC3 The Admin's Members screen shows the new person in the roster and no pending row for them.
- AC4 OTP sign-in with a saved invitation goes to the invitation.
- AC5 A token older than seven days is ignored and cleared.
- AC6 A person with a Membership who opens `/onboarding` reaches the dashboard.
- AC7 The sign-up screen notes the invitation. An invitation for another address shows the server's message on the accept page, and the token is cleared.

## Open questions

- None blocking. Default taken: a seven-day token lifetime, matching a typical invitation expiry.
