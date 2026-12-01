# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The guard is in the service, not the route | The service is the single place that writes the hash; a second route that calls it inherits the rule |
| D2 | 403 for both an ordinary session and the pre-code session | Both are real people who may not do this; neither is told anything about the account |
| D3 | The reset session is deleted on use, in addition to the revoke-all sweep | The sweep runs without being awaited; deleting first closes the replay window |

## Backend

`POST /auth/reset-password` body `{ password }` (min 8). Guards in order: `jwt.validateToken`, Zod body, then the service rule above. 200 `{ message }`; 400 field error; 401 missing, dead or spent token; 403 `{ error: { message: "Enter the code we emailed you before choosing a new password." } }`.

## Data

No migration. The reset session already lives in Redis with `action: forgot_password`.

## Frontend

No change: the verify step already hands the verified token to the reset step.

## Rejected

- A new route for signed-in password changes: `PUT /user/password` exists.
- Checking only `!authData.id`: a normal session has an id.

## Order of work

Failing tests, the guard, live check of the whole flow.

## Acceptance checks

- AC1 An ordinary session gets 403 and the hash is unchanged.
- AC2 The pre-code session gets 403.
- AC3 The verified session changes the password once.
- AC4 Live: forgot, code, verify, reset, replay (401), login.
