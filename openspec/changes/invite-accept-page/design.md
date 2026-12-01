# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Page lives at `src/app/invite/[token]/page.tsx`, outside `dashboard/` | The invitee may not belong to any Workspace yet |
| D2 | Return-to uses the login redirect, same-origin paths only | Open-redirect safety |
| D3 | The token is read once, then `history.replaceState` drops it | Less leakage via history; the email link format is unchanged |
| D4 | Unverified OTP login reuses the signup verify-token issuer | No new token type |

## Backend

No new endpoint. `POST /auth/login` (`loginType:"otp"`) for an unverified account: 200 `{ message, token }` instead of 404, and queues the OTP job.
Verified accounts and unknown emails behave as before. Guards unchanged (Zod, metadata).
`POST /invitations/preview` and `/accept`: jwt, caller, Zod; unchanged.

## Data

No migration.

## Frontend

- States: loading, ready, accepting, accepted, failed.
- Calls: `POST /invitations/preview`, `POST /invitations/accept`.
- Types: `InvitationPreview { workspaceName, role, spaceName, email }` in `src/lib/members.ts`.

## Rejected

- Moving the token to a query param or body: no gain, breaks sent emails.

## Order of work

Backend OTP change and tests, client calls and tests, page.

## Acceptance checks

- AC1 `/invite/<valid>` shows the preview and Accept joins.
- AC2 An invalid token shows the message.
- AC3 Signed out round-trips through login.
- AC4 Unverified OTP login returns a verify token.
