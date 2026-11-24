# Tasks

Every ticket is FE unless it says BE. One testable step each, in order.

## 1. Tokens (FE)

- [x] 1.1 `src/lib/tokens.ts`: `TOKENS_KEY`, `readTokens(storage)`, `writeTokens(storage, pair)`,
  `clearTokens(storage)`. Returns `null` on a missing key, a parse failure and a blocked
  storage; a partial pair is not a pair.
- [x] 1.2 `scripts/tokens.test.ts`: round trip, missing key, corrupt JSON, storage that throws,
  clearing twice.

## 2. Client (FE)

- [x] 2.1 `src/lib/api.ts`: `api.get/post/patch/del`. Base from `NEXT_PUBLIC_API_URL`, JSON
  headers, bearer from the token store, envelope unwrapped, `{ ok, data } | { ok: false }`.
- [x] 2.2 Field-map failures become `fieldErrors` and a `message` taken from the first value.
  Non-JSON and network failures become a message, not an exception.
- [x] 2.3 401 handling: one shared `POST /auth/refresh`, retry the original call once, clear
  the store on failure, call the registered unauthorized handler.
- [x] 2.4 `scripts/api.test.ts`: bearer present and absent, envelope unwrapped, field map,
  HTML 500, network failure, one 401 retry, three concurrent 401s make one refresh, a dead
  refresh clears the store, a second 401 gives up.

## 3. Me (FE)

- [x] 3.1 `src/lib/me.ts`: `fetchMe()`, `fetchMemberships()`, and the `Me`, `Membership`,
  `Workspace` types. `Membership` and `Workspace` match the backend DTOs field for field;
  `Me` is the subset the frame renders.
- [x] 3.2 `scripts/me.test.ts`: a 200 maps to the types; a missing membership list is an empty
  array, not undefined; a stale `lastWorkspaceId` falls back to the first membership.

## 4. Backend envelope (BE)

- [x] 4.1 `auth.controller.ts` `me()`: return `data` to `sendSuccessResponse`, not
  `{ message, data }`. Nothing else changes.
- [x] 4.2 `npx vitest run` in `backend/`: still green.
- [x] 4.3 Live call against the running API: `data` holds the user keys directly (`id`,
  `firstName`, `roles`), no `data.data`.

## 5. Auth on live calls (FE)

- [x] 5.1 `src/lib/auth.ts`: delete every `SIMULATED_AUTH` branch. `signIn` writes the token
  pair and returns the greeting. `signUp` and `requestSignInCode` return the verification
  token for the flow state.
- [x] 5.2 `verifyCode` returns one of: session established, reset token held, failure. A reset
  never writes to the token store.
- [x] 5.3 `resendCode` and `setNewPassword` carry the flow token as the bearer. The resend no
  longer needs `requestedAt`: the cooldown is the screen's, and the server owns the rest.
- [x] 5.4 Delete `src/lib/auth-simulator.ts`, `SIMULATED_AUTH`, and `writeSession` /
  `readSession` / `clearSession` from `src/lib/session.ts`.
- [x] 5.5 `scripts/auth-live.test.ts` covers the live functions with an injected client: sign in
  stores two tokens, a failure stores none, a reset stores none, a missing flow token never
  reaches the network.

## 6. OAuth and the sign-out route (FE)

- [x] 6.1 `oauth-buttons.tsx` deleted and its three imports removed. No dead route left.
- [x] 6.2 The drawer carries the account menu. At a narrow width the drawer is the whole
  navigation, so without it a phone had no way to sign out. Found in the browser pass.

## 7. Validation

- [x] 7.1 `npm test`: green, count up.
- [x] 7.2 `npx tsc --noEmit`: clean. `npx biome check <touched files>`: no new diagnostic.
- [x] 7.3 `rg -n "fetch\(" src` shows only `src/lib/api.ts`. `rg -n "SIMULATED_AUTH" src`
  shows nothing.
- [x] 7.4 Browser pass, backend up, every auth screen: sign in, wrong password, code sign-in,
  sign up, forgot and reset password, reload, sign out.
- [x] 7.5 Console and network audit: one expected console error (the 401 of a wrong password,
  which the browser logs for any failed request), one pre-existing Next.js warning about
  `scroll-behavior`, no token in any console line, no request to a host other than the API.
- [x] 7.6 `## Validation` below.

## Not in this change

- Wiring any feature screen to the API. The frame still draws its sample person. That is
  `workspace-and-people`, then `reports-live`, then `schedule-and-settings`.
- Building the missing backend modules: review, search, audit reads, analytics, tasks,
  discussion, AI drafting, super-admin console.

# Validation

Run on 2025-11-24, Windows, Node 24.20.0. Backend on `localhost:5000` (Postgres 5434,
Redis 6380), frontend dev server on `localhost:3002` (port 3000 was taken by a WSL relay).

## 1. Frontend unit tests

```
$ npm test
ℹ tests 223
ℹ pass 223
ℹ fail 0
```

190 before this change, 223 after: +33 across `tokens`, `api`, `me` and `auth-live`.

## 2. Type check

```
$ npx tsc --noEmit
(no output)
```

## 3. Lint on the touched files

```
$ npx biome check src/lib/auth.ts src/lib/api.ts src/lib/tokens.ts src/lib/me.ts \
    src/lib/session.ts src/components/auth src/components/dashboard/drawer.tsx \
    src/components/dashboard/sidebar-footer.tsx src/components/dashboard/shell.tsx \
    scripts/api.test.ts scripts/tokens.test.ts scripts/me.test.ts scripts/auth-live.test.ts
Checked 22 files in 66ms. No fixes applied.
```

Before: 19 errors, all formatting, fixed with `npx biome format --write <those files>` as the
gate requires. The repo-wide backlog (128 errors) is untouched.

## 4. Greps

```
$ rg -n "fetch\(" src | grep -v "src/lib/api.ts"
(no output)
$ rg -n "SIMULATED_AUTH" src scripts
(no output)
$ rg -n "[\u2014\u2013]" <touched files>
(no output)
```

## 5. Backend

```
$ npx vitest run            # in backend/, against the real test Postgres
Test Files  30 passed (30)
     Tests  396 passed (396)
```

Live shape of the fixed endpoint, after the one-line change:

```
GET /auth/me            -> 200, data keys: id,firstName,lastName,email,avatarUrl,bio,title,
                           phone,phoneVerified,emailVerified,emailVerifiedAt,lastLoginAt,
                           passwordChangedAt,onboarded,preferences,suspendedAt,
                           lastWorkspaceId,deletedAt,createdAt,updatedAt,roles
nested data.data?       -> no
GET /me/memberships     -> 200, data keys: user,memberships,workspaces,lastWorkspaceId
```

## 6. Browser pass

Chrome DevTools over the running app. Every request below is to `localhost:5000/api/v1`.

| Check | Action | Result |
|---|---|---|
| AC4 wrong password | `e2e.admin.249034@example.com` + `WrongPass999!` | `POST /auth/login` 401, alert reads "Invalid email or password", `localStorage` empty, still on `/login` |
| AC3 sign in | same account, right password | `POST /auth/login` 200, lands on `/dashboard`, `reportlee.auth.tokens` holds both tokens |
| AC5 code sign-in | `/login/otp`, code `190538` from the queue | `POST /auth/login` 200 then `POST /auth/verify-email` 200, auto-submits on the sixth digit, lands on `/dashboard` |
| AC10 sign up | `zara.ui.4242@example.com` | `POST /auth/signup` 200, code `108834`, `POST /auth/verify-email` 200, lands on `/onboarding`, flow cleared, pair stored |
| AC10 reset | forgot password for the same account | `POST /auth/forgot-password` 200, code `303136`, `POST /auth/verify-email` 200, lands on `/reset-password` with the reset token in the flow and no pair written |
| AC10 new password | set `NewPass2026!` | `POST /auth/reset-password` 200, lands on `/login`; signing in with the new password answers 200 |
| AC6 reload | reload `/dashboard` with a valid pair | stays on `/dashboard`, no request to the API (the frame is still on sample data until `workspace-and-people`) |
| AC9 sign out | account menu in the drawer, Sign out | `POST /auth/logout` 200, `localStorage` empty, flow empty, lands on `/login` |
| AC8 no session | the same reload with storage cleared | the frame redirects to `/login`, no error page |
| AC12 stale copy | code screen | the "Demo build: any six digits pass" hint is gone |

Recorded network trail for the whole session:

```
POST /auth/login            401   wrong password
POST /auth/login            200   password sign-in
POST /auth/login            200   code requested
POST /auth/verify-email     200   code accepted
POST /auth/signup           200
POST /auth/verify-email     200
POST /auth/forgot-password  200
POST /auth/verify-email     200   reset code accepted
POST /auth/reset-password   200
POST /auth/login            200   new password
POST /auth/logout           200
```

Console: one error, the 401 above (the browser logs every failed request), and one warning,
`Detected scroll-behavior: smooth on the <html> element`, which is Next.js advice about a style
that predates this change. No token appears in any console line or URL.

## 7. Not proved in the browser, and why

AC7 (one refresh, then retry) is covered by `scripts/api.test.ts`, including three concurrent
401s sharing one refresh. It cannot be reproduced from the UI yet: nothing but the auth screens
calls the API, so no screen can be made to send an expired token. The first change that calls a
guarded route will exercise it in the browser.

## 8. Open, recorded in the backlog

- The frame still draws the sample person ("Good morning, Amara") after a real sign-in. That is
  `workspace-and-people`, which replaces `src/data/viewer.ts` with `src/lib/me.ts`.
- Next.js warns about `scroll-behavior: smooth` on `<html>`.

## 9. Review round 1, and what it changed

Two fresh-context reviewers (spec conformance, test honesty) read the tree and both returned
CHANGES REQUESTED. Everything below is fixed and re-run.

| Finding | Fix |
|---|---|
| BLOCKER: a retry that also 401s returned without clearing the pair, so a dead session stayed in storage | The clear and the handler now run for any 401 on a store-authorised call. `api.test.ts` asserts the pair is gone and the handler fired once |
| MAJOR: a 401 on a call carrying a flow token cleared a live session | A call authorised by an explicit token no longer refreshes or clears anything. New test seeds a pair and proves it survives |
| MAJOR: a 401 on a public path (wrong password) refreshed and could clear a healthy pair | Public paths are skipped in the 401 branch. New test proves no refresh call and no clear |
| MAJOR: the "send a new code" action on a reset flow requested a sign-in code, which signed the person in and then stranded them on the set-password screen | The reset flow sends the person back to `/forgot-password` instead |
| MAJOR: `verifyCode` answered success on a 200 with no token at all | It is now a failure |
| MAJOR: the session spec claimed role-derived navigation and greeting display that no code does | The spec says `/dashboard`, and role and frame wiring move to `workspace-and-people` |
| MAJOR: the session spec required `memberships` to drive the frame and `PUT /me/last-workspace`, neither of which is in this change | Replaced with a requirement that nothing stored may name a role, and an explicit deferral |
| MINOR: `setUnauthorizedHandler` was never registered | The frame registers it once, so a dead refresh sends the person to sign in |
| MINOR: a stale flow still showed as live on the code screen | Only a live flow sets `requestedAt`, so the expired state and its "send a new code" copy are reachable |
| MINOR: contract table said `forgot-password` returns `{ message }` | It returns `{ message, accessToken }`; the reset depends on it |
| MINOR: `Me` was claimed to match the DTO field for field | It is the subset the frame renders |
| MINOR: stale copy in `otp.ts`, `otp-login-form.tsx`, `session.ts`, `shell.tsx` | Reworded to what the code does |
| Tests: `hasSession`, the reset leaving a pair intact, the `me` defaults, the two-Workspace pick, the `fieldErrors` pass-through and every public path were all uncovered | Added, 223 to 232 |

## 10. Validation after the fixes

```
$ npm test
ℹ tests 232
ℹ pass 232
ℹ fail 0

$ npx tsc --noEmit
(no output)

$ npx biome check <the same 23 files>
Checked 23 files in 105ms. No fixes applied.
```

The browser pass in section 6 was the pre-fix build. The two behaviour changes a person can see
are the reset flow (now returns to `/forgot-password` for a new code) and a dead session sending
the person to sign in instead of sitting on the frame. Both were re-walked after the fix in
section 11.

## 11. Re-walked in the browser after the fixes

| Check | Action | Result |
|---|---|---|
| Reset flow, stale code | `/verify?flow=reset&email=…` with no flow state in the tab | Shows "Send a new code", which is the expired state, not a live code screen |
| Reset flow, send a new code | clicked it | Lands on `/forgot-password`; no `POST /auth/login` was made, so nobody is signed in by a reset |
| Sign in after the fixes | `zara.ui.4242@example.com` + `NewPass2026!` | `POST /auth/login` 200, lands on `/dashboard`, console has 0 errors |

Everything else in section 6 still stands: the code paths those checks exercise did not change.

## 12. Review round 2

One fresh-context reviewer, PASS with three minors. All three fixed.

| Finding | Fix |
|---|---|
| The `api-client` spec still said every 401 refreshes, contradicting the exemptions the fixes added | The requirement now names both exemptions and adds the scenarios for them |
| On an expired reset the button said "Send a new code" but only navigated | It says "Start the reset again" |
| The reset branch had no automated guard: deleting it left `npm test` green | The decision moved to `expiredAction()` in `src/lib/otp.ts`, asserted in `scripts/auth-flow.test.ts` |

```
$ npm test
ℹ tests 233
ℹ pass 233
ℹ fail 0

$ npx tsc --noEmit
(no output)

$ npx biome check <16 touched files>
Checked 16 files. No fixes applied.
```
