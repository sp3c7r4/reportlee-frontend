# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Limiter keyed `email + ip`, Redis counter with TTL, 5 failures per 15 minutes | Redis already holds sessions |
| D2 | Throttle runs before the password check and counts only failures | Stops brute force without locking out a good user |
| D3 | With no password, the development dashboard answers loopback connections only and fails closed | Keeps the documented dev convenience without leaving jobs and recipient emails open to the network. Behind a reverse proxy the address is the proxy, which is why production never mounts it without a password |
| D4 | The token storage redesign is NOT built | Auth change; needs approval and a cookie design across origins |

## Backend

- `POST /auth/login` (password type only): a `LoginThrottle` over the Redis counter. Five failures per email and address in 15 minutes, then 429 `{ error: { message, code: "LOGIN_THROTTLED" } }` with `Retry-After: 900`. The check runs before the password compare, only a wrong password counts, and a right one clears the count. Other statuses and the OTP login are unchanged. The error handler now sets `Retry-After` for any coded 429 that carries one.
- `GET /queue`: see D3. No other route changes.

## Data

No migration. Redis keys `login:fail:<email>:<address>`, expiring with the window.

No migration.

## Frontend

The login form already shows the message of a failed call beside the form, so the 429 text is shown there. No code change.

## Not built here: token storage (F-06)

Design, for approval. Today `src/lib/tokens.ts` keeps the access and refresh token in `localStorage`, which any script on the origin can read.

- Refresh token: an HttpOnly, Secure, SameSite cookie set by the backend on login, verify-email and refresh, with the path limited to `/api/v1/auth`. The browser sends it; script cannot read it.
- Access token: memory only, lost on reload and recovered through `POST /auth/refresh`.
- Needs: the web app and the API on the same site (or SameSite=None with CORS credentials and an exact origin list), a CSRF answer for the refresh route, and a change to `src/lib/api.ts`, `src/lib/tokens.ts` and `src/lib/auth.ts`, all in the list that needs approval. Logout-all and the 45 second refresh grace map would need the cookie rotation written down first.
- Decision needed: which production domains the two apps will share.

## Not built here: the committed test key (F-36)

`backend/.env.test` is tracked and the audit found the same JWT private key in it and in `.env.development`. Fixing it means editing an `.env` file, which this project forbids reading, and the permission layer refused the attempt. Owner steps: generate a fresh test-only key pair, put it in `.env.test` only, rotate the key in any environment that ever used the old one, and compare the two files by hash (yes or no) rather than by value.

## Rejected

- In-memory limiter: lost on restart and wrong across instances.
- Building cookie tokens in this change: unreviewed auth redesign.

## Order of work

Limiter tests then code, queue guard, env key hygiene, token design note.

## Acceptance checks

- AC1 The sixth bad login returns 429 with Retry-After.
- AC2 `/queue` returns 401 anonymous.
- AC3 (owner) No private key block is shared between `.env.test` and another environment.
- AC4 A good login after the window works.
