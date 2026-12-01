# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | A decoy token for the unknown email, not an empty body | The frontend carries the token to the next step; an empty body would break the flow and differ in shape |
| D2 | An unknown email is counted by the same throttle | Otherwise the 429 itself would tell a known email from an unknown one |
| D3 | A suspended account still says it is suspended | Support depends on it. This does leak that the account exists, only for a suspended one. Recorded, not changed |

## Backend

`POST /auth/login` and `POST /auth/forgot-password`: guards and bodies unchanged. Statuses for an unknown email: password sign-in 401, code sign-in 200, forgot-password 200. A known account behaves as before.

## Data

No migration.

## Frontend

One sentence on the forgot-password screen. The verify screen already says "We sent a 6-digit code to ..."; for an unknown email the code never comes and the person gets "Invalid code" or an expired session, the usual trade of this design.

## Rejected

- A constant-time delay for the unknown path: the bcrypt compare is the real timing gap and is out of scope here; noted.
- Rate limiting only: it does not stop a single probe per email.

## Order of work

Tests, the service, live check, the sentence.

## Acceptance checks

- AC1 Unknown and wrong-password sign-ins answer the same.
- AC2 Forgot-password answers 200 for both.
- AC3 The decoy token opens nothing.
- AC4 Unknown emails are throttled the same.
