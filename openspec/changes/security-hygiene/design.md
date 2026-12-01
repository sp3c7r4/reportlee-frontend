# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Limiter keyed `email + ip`, Redis counter with TTL, 5 failures per 15 minutes | Redis already holds sessions |
| D2 | Throttle runs before the password check and counts only failures | Stops brute force without locking out a good user |
| D3 | Queue dashboard always requires the basic-auth pair from config; missing config disables the mount | Safe default |
| D4 | The token storage redesign is NOT built | Auth change; needs approval and a cookie design across origins |

## Backend

- `POST /auth/login`: adds 429 `{ error }` with `Retry-After`. Other statuses unchanged.
- `GET /queue`: 401 without credentials.

## Data

No migration.

## Frontend

The login screen already renders a returned message; the 429 message is shown there. No other change.

## Rejected

- In-memory limiter: lost on restart and wrong across instances.
- Building cookie tokens in this change: unreviewed auth redesign.

## Order of work

Limiter tests then code, queue guard, env key hygiene, token design note.

## Acceptance checks

- AC1 The sixth bad login returns 429 with Retry-After.
- AC2 `/queue` returns 401 anonymous.
- AC3 No private key block is identical across `.env.test` and `.env.development` (compare hashes, print yes/no).
- AC4 A good login after the window works.
