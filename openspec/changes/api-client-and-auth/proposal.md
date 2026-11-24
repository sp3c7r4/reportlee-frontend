## Why

The backend exists and answers every auth endpoint the frontend documents, but the frontend
has never called it. `SIMULATED_AUTH` is `true` and there is exactly one `fetch` in the whole
`src/` tree. A sign-in today establishes a `sessionStorage` entry with an email in it and
nothing else: no access token, no refresh token, no user, no workspace. Every other screen
reads `src/data/viewer.ts`, so nothing can be wired until a real session exists.

Two smaller facts make this urgent. `POST /auth/login` returns
`{ message, user, accessToken, refreshToken }` and the frontend throws all of it away, and
`GET /auth/me` wraps its payload twice (`data.data`) where every other endpoint puts the
payload straight in `data`, so the first screen that reads it would need a special case.

This change adds the two things every later change depends on: one HTTP client, and one
session. No feature screen changes here.

## What Changes

- Add `src/lib/api.ts`: one client. Base URL from `NEXT_PUBLIC_API_URL`, JSON in and out,
  `Authorization` from the token store, one retry through `/auth/refresh` on a 401,
  failures normalized to `{ ok: false, message, fieldErrors? }`.
- Add `src/lib/tokens.ts`: the token store. `localStorage`, per the decision in D1, with the
  XSS risk written down rather than implied.
- Cut `SIMULATED_AUTH` and `src/lib/auth-simulator.ts`. Every branch of `src/lib/auth.ts`
  becomes a real call, and each one returns the shape it already returns.
- `signIn`, `verifyCode` and `signUp` persist the tokens the API gives back. A failed call
  persists nothing.
- Add `src/lib/me.ts`: `GET /auth/me` and `GET /me/memberships`, and the types they map to,
  so the signed-in frame stops reading `src/data/viewer.ts`.
- Fix the double envelope on `GET /auth/me` in the backend. One line, no consumer today.
- Hide the Google and Facebook buttons. `POST /auth/{provider}/auth` does not exist in the
  backend and is not in this change.
- No new dependency.

## Capabilities

### New Capabilities

- `api-client`: the one HTTP path, the token store, refresh-once-on-401, and how a failure
  reaches a screen.
- `session`: signing in, signing up, the OTP flows, the password reset bearer, hydrating the
  session on reload, and signing out.

### Modified Capabilities

None. No screen's behaviour changes in this change.

## Impact

- New: `src/lib/api.ts`, `src/lib/tokens.ts`, `src/lib/me.ts`, `scripts/api.test.ts`,
  `scripts/tokens.test.ts`.
- Touched: `src/lib/auth.ts` (live only), `src/lib/session.ts` (the flow keeps its token, the
  session becomes real), `src/components/auth/oauth-buttons.tsx` (hidden),
  `backend/src/modules/auth/auth.controller.ts` (one nested envelope).
- Deleted: `src/lib/auth-simulator.ts`, `scripts/auth-flow.test.ts` cases that assert a
  simulated outcome.
- Untouched: every screen under `src/app/`. Wiring them is the next changes.
