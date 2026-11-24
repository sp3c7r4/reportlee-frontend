# Design

## Decisions

| # | Decision | Why | Alternative rejected |
|---|---|---|---|
| D1 | Tokens live in `localStorage` under `reportlee.auth.tokens` | Your call, and it survives a reload and a second tab with no route handler and no cookie banner | httpOnly cookie set by a Next route handler: safer against XSS, but needs a proxy route, a CSRF story and a same-site decision before a single screen is wired |
| D2 | The XSS risk of D1 is written down, and one mitigation already holds: report HTML is sanitized server-side (`report-content-sanitizer`, 2 messages) and no screen uses `dangerouslySetInnerHTML` on unescaped input | A stored token is readable by any script that runs. Saying so once is worth more than a comment per module | Pretending local storage is fine |
| D3 | One client in `src/lib/api.ts`; `fetch` appears in that file and nowhere else | Every later change then costs a function, not a fetch, a header, an envelope and a retry | A client per feature |
| D4 | The refresh attempt is shared between concurrent 401s through a module-level promise | Three parallel calls must not mean three refreshes, and each refresh rotates the token, so the second and third would fail | Refresh per call |
| D5 | The client exposes `api.get`, `api.post`, `api.patch`, `api.del`, each returning `{ ok, data } \| { ok: false, message, fieldErrors }` | Screens already render `{ ok, message }`, so this keeps the pattern they were built against | Throwing on every non-2xx and catching per screen |
| D6 | A field map from the API becomes `fieldErrors` plus a `message` taken from its first value | The backend keys validation failures by field (`{ email: "Invalid email address" }`); a screen showing only `message` must still say something true | Picking one field by name per screen |
| D7 | `GET /auth/me` is fixed in the backend rather than unwrapped in the client | It is the only double-wrapped endpoint, nothing consumes it yet, and the fix is one line; a client special case would outlive the bug | Teach the client about one endpoint |
| D8 | `SIMULATED_AUTH` and `auth-simulator.ts` are deleted, not flipped | A flag that can be flipped back is a second code path with its own tests and its own bugs. The backend is real now | `false` with the simulator kept "just in case" |
| D9 | The token store is injected into the client, so tests run with a fake storage | The refresh, the retry and the clear-on-failure paths are the interesting ones and none of them need a browser | Mock the module |
| D10 | OAuth buttons are hidden | `POST /auth/{provider}/auth` does not exist. A button that opens a 404 is worse than no button | Building OAuth here |
| D11 | The flow token (sign-up, code sign-in, reset) stays in `sessionStorage`, separate from the token store | It belongs to one tab and one flow, and it is dead once verified. Keeping it apart means a half-finished sign-up cannot look like a session | One store for both |

## Backend

One endpoint changes. No new endpoint, no new guard.

### `GET /api/v1/auth/me`

- Guards: `jwt.validateToken`. Unchanged.
- Request: no body.
- Response 200, before: `data: { message: "Authenticated user fetched successfully.", data: { ...user, roles } }`
- Response 200, after: `data: { id, firstName, lastName, email, avatarUrl, bio, title, phone, phoneVerified, emailVerified, emailVerifiedAt, lastLoginAt, passwordChangedAt, onboarded, preferences, suspendedAt, lastWorkspaceId, deletedAt, createdAt, updatedAt, roles: string[] }`
- Errors: 401 `{ error: { message } }` when the bearer is missing, invalid or expired; 404 when the user row is gone.
- Change: `auth.controller.ts` `me()` passes `data` to `sendSuccessResponse` instead of `{ message, data }`.

The rest of the contract this change calls, already implemented and verified end to end:

| Call | Body | Returns |
|---|---|---|
| `POST /auth/signup` | `{ firstName, lastName, email, password }` | `{ token }` (30 min verification token) |
| `POST /auth/verify-email` | `{ otp: "123456" }`, bearer = verification token | `{ user, accessToken, refreshToken }`, or `{ accessToken }` for a reset |
| `POST /auth/login` | `{ email, loginType: "otp" }` | `{ token }` |
| `POST /auth/login` | `{ email, password, loginType: "password" }` | `{ message, user, accessToken, refreshToken }` |
| `POST /auth/resend-otp` | `{}`, bearer = verification token | `{ message }` |
| `POST /auth/forgot-password` | `{ email }` | `{ message, accessToken }` (the reset verification token) |
| `POST /auth/reset-password` | `{ password }`, bearer = reset token | `{ message }` |
| `POST /auth/refresh` | `{ refreshToken }` | `{ accessToken, refreshToken }` |
| `POST /auth/logout` | `{ refreshToken }`, bearer = access token | `{ message }` |
| `GET /me/memberships` | none | `{ user, memberships: [{ id, workspaceId, role, spaceId, ... }], workspaces: [...], lastWorkspaceId }` |

## Data

No database change. No migration. No column, enum value or index touched.

## Frontend

New modules:

- `src/lib/tokens.ts`: `readTokens`, `writeTokens`, `clearTokens`, and the storage key. Pure,
  no React, storage injected so a test can pass a fake.
- `src/lib/api.ts`: `api.get/post/patch/del`, `refreshOnce`, `setUnauthorizedHandler`.
- `src/lib/me.ts`: `fetchMe`, `fetchMemberships`, and the `Me` and `Membership` types mapped
  from the backend DTOs (`src/modules/me/me.service.ts`, `workspace.dto.ts`).

Changed:

- `src/lib/auth.ts`: the simulated branches removed. `signIn` writes the tokens and returns the
  greeting. `verifyCode` handles three outcomes: session tokens (sign-up, code sign-in), a
  reset token, or a failure. `signUp` and `requestSignInCode` keep the verification token in
  the flow state instead of returning it to the screen.
- `src/lib/session.ts`: `writeSession`/`readSession`/`clearSession` removed. The flow state
  stays and gains nothing new.
- `src/components/auth/oauth-buttons.tsx`: deleted. The three screens that rendered it drop
  the import. `POST /auth/{provider}/auth` does not exist, so the buttons had nowhere to go.
- `src/components/dashboard/drawer.tsx`: the account menu (and therefore sign out) moves into
  the drawer. At a narrow width the drawer is the whole navigation, and without it a phone had
  no way to sign out.
- `src/components/dashboard/shell.tsx` and `sidebar-footer.tsx`: the frame asks
  `hasSession()` instead of reading an email, and sign out calls the API.

Screens: no feature screen changes in this change. Four components change by a line each:
both auth forms drop the fake session write, the footer signs out through the API, and the
shell asks the token store whether anyone is signed in. States each call must still handle,
unchanged from today: field error next to the field, message otherwise, disabled button while
pending.

The `Me` type in `src/lib/me.ts` carries the subset the frame renders, not every column
`GET /auth/me` returns. It grows as screens need more.

Types mirrored: `Me`, `Membership`, `Workspace` (from `workspace.dto.ts`), `AuthUser` (the
`user` block of a sign-in). `src/data/viewer.ts` keeps its sample shapes until the frame change
reads these instead.

## Rejected alternatives

- **A Next route handler that proxies every call** (`/api/proxy`): hides the API host from the
  browser and could hold the refresh token in a cookie, but doubles the request count, needs a
  CSRF decision, and puts a second server in the request path before anything works.
- **Flipping `SIMULATED_AUTH` to `false` and keeping the simulator**: two code paths, two sets
  of behaviours, and the simulator's tests stop meaning anything.
- **Redux, TanStack Query, SWR**: every screen here reads its own data and holds it in
  `useState`. A cache is a dependency and a mental model for a problem this app does not have
  yet.

## Order of work

1. `src/lib/tokens.ts` and its test.
2. `src/lib/api.ts` and its test: header, envelope, field map, 401 retry, shared refresh,
   network failure.
3. `src/lib/me.ts` and its test.
4. Backend: the `GET /auth/me` envelope fix, then the live 200 shape through the running API.
5. `src/lib/auth.ts` on live calls only, then delete `auth-simulator.ts` and repoint
   `scripts/auth-flow.test.ts`.
6. `oauth-buttons.tsx` hidden.
7. Browser pass on every auth screen with the backend up, as one new and one existing account.

## Acceptance checks

- **AC1** `npm test` passes, including new tests for the token store, the client and the flows.
  The count goes up, not down.
- **AC2** `npx tsc --noEmit` is clean and `npx biome check` reports no new diagnostic.
- **AC3** Signing in with a real account stores two tokens and returns a greeting from the
  API's `user.firstName`. Console clean, one `POST /auth/login` 200, no error line carrying a
  token. The frame still draws the sample person until `workspace-and-people`.
- **AC4** Wrong password shows the server's message next to the form and stores nothing.
- **AC5** A code sign-in completes: request code, read the six digits, verify, land on the
  destination from the flow table.
- **AC6** A reload keeps the session: the frame does not bounce to sign-in. `me.fetchMe` and
  `me.fetchMemberships` are covered by tests, not by the frame, until `workspace-and-people`.
- **AC7** With the access token removed from storage but the refresh token kept, one call
  triggers exactly one `POST /auth/refresh` and then succeeds. A 401 on a call that carries a
  flow token, or on a public path, ends no session. Proved by test, because no screen calls the
  API until `workspace-and-people`.
- **AC8** With both tokens removed, the frame sends the person to sign in and shows no error
  page.
- **AC9** Sign out calls `POST /auth/logout`, clears storage, and returns to sign in. Reachable
  at both widths: the drawer carries the account menu on a phone.
- **AC10** A reset: forgot password, verify the code, set a new password, sign in with it.
- **AC11** No `fetch(` outside `src/lib/api.ts`, and no `SIMULATED_AUTH` anywhere.
- **AC12** No screen or comment claims a simulated behaviour that no longer exists. The demo
  hint on the code screen is removed and no OAuth button is left behind.
