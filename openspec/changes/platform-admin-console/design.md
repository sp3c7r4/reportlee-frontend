# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | One user table. Platform admin is `user_roles.role = 'admin'` | The enum value, the partial unique index (`uq_user_role_single_working` allows an `admin` row beside a working role) and `requireAdmin` already exist. A second user store would double every auth bug |
| D2 | Dedicated endpoints `/admin/auth/*`, not the public `/auth/login` | The public login answers differently by account state and sends codes to anyone. The operator login must refuse non-admins with the same 401 as a wrong password, and must always require the second step |
| D3 | Mandatory email code after the password | An operator can publish to the public site and grant platform power. A password alone is too little. Reuses the OTP mail job and `LoginThrottle` |
| D4 | The guard reads the role from the database on every request | Revocation must bite at once. The token only proves who the person is |
| D5 | Separate token pair and storage key (`reportlee.admin.tokens`), 30 min idle, 8 h hard cap | Signing out of the dashboard must not end an operator session, and the reverse. Idle is tracked in Redis (`admin:idle:<userId>:<sid>`) |
| D6 | New table `platform_audit_logs`, not `audit_logs` | `audit_logs.workspace_id` is NOT NULL and its actor is a Membership. Platform actions have neither |
| D7 | First admin by script, never by UI | A UI path to the first admin is a privilege-escalation path. The script is run by the owner on the target database |
| D8 | Same Next app and same API now, extractable later | `src/app/(admin)/admin/` is a route group with an import-boundary test, so it can move to `console.reportlee.app` without a rewrite |
| D9 | Granting never creates accounts | The person must already have verified their email through the public flow. Avoids invites with platform power |

## Backend

### `POST /admin/auth/login`
- Guards: none (public), Zod body, `LoginThrottle` by email and IP.
- Body: `{ "email": "string", "password": "string" }`.
- 200: `{ "challengeToken": "string", "expiresInSeconds": 600 }`. The code is mailed only when the account exists, holds the
  platform role and the password is right. In every other case the SAME 200 is returned with a token that opens nothing, and
  the attempt is audited. (Same pattern as `auth-enumeration`.)
- Errors: 400 (shape), 429 (throttled, with `retryAfterSeconds`).

> The password step never says whether the account, the password or the role was the problem. The failure shows at the code
> step. Same pattern as `auth-enumeration`. **Open question Q2** can switch this to a plain 401.

### `POST /admin/auth/verify`
- Body: `{ "challengeToken": "string", "code": "6 digits" }`.
- 200: `{ "accessToken", "refreshToken", "expiresAt", "operator": { "id", "name", "email" } }`.
- Errors: 401 (`INVALID_CODE`, `EXPIRED`), 429.

### `POST /admin/auth/refresh`, `POST /admin/auth/logout`
- Refresh stops at 8 h from sign-in. Logout ends the session and audits.

### `GET /admin/operators`, `POST /admin/operators`, `DELETE /admin/operators/:userId`
- Guard `requirePlatformAdmin`.
- `POST` body `{ "email" }`, 200 `{ operator }`, 404 unknown email. `DELETE` 200, 409 `LAST_OPERATOR`.
- The revoke runs in one transaction with `SELECT ... FOR UPDATE` on the `admin` rows, counting rows after the lock.

### `GET /admin/audit?cursor=&limit=`
- Guard `requirePlatformAdmin`. 200 `{ items: [{ id, action, actorName, target, ip, createdAt }], nextCursor }`.

### Guard `requirePlatformAdmin`
`jwt.validateToken`, then a read of `user_roles` for the caller, then a Redis idle check that also refreshes the idle clock.
403 on a non-operator with an audit line `admin.denied`. Applied once at the top of the `/admin` router, and a test lists every
route under `/admin` and fails if one lacks it.

## Data

Migration `0007_platform_audit.sql` (hand-written, idempotent):

```sql
CREATE TABLE IF NOT EXISTS platform_audit_logs (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_user_id integer REFERENCES users(id) ON DELETE SET NULL,
  attempted_email_hash text,
  action text NOT NULL,
  target_type text,
  target_id text,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS platform_audit_created_idx ON platform_audit_logs (created_at DESC);
```

Actions (union in code): `admin.signin`, `admin.signin_failed`, `admin.signout`, `admin.denied`, `operator.granted`,
`operator.revoked`, plus the blog actions from `blog-cms`. No enum column: a text column with a code union avoids an
`ADD VALUE` migration for each new action. Additive and backward compatible.

No change to `user_roles` or `users`.

## Frontend

- `src/app/(admin)/admin/login/page.tsx`: two steps (email and password, then code), field errors beside the field, a banner
  for throttling with the wait time, "You were signed out" notice.
- `src/app/(admin)/admin/layout.tsx`: reads the operator session; no session means redirect to `/admin/login` before any
  content. Frame with sidebar (Blog, Operators, Audit, Workspaces "Next"), operator name, Sign out.
- `src/lib/admin/client.ts`: its own API client instance and token store (`reportlee.admin.tokens`). It never touches the
  dashboard's tokens.
- `src/lib/admin/operators.ts`, `src/lib/admin/audit.ts`: calls returning `{ ok: true, data } | { ok: false, message }`.
- Screens: `/admin/operators` (list, grant dialog, revoke with confirm, last-operator message), `/admin/audit` (table, paging).
- States for each: loading, empty, error with retry.
- `next.config.ts` headers: `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store` for `/admin/:path*`. `robots.txt`
  disallows `/admin`.
- Mirrored types: `Operator`, `PlatformAuditLine`.
- Test `scripts/admin-isolation.test.ts`: walks `src/app/(admin)` and `src/components/admin` and fails on an import from
  `src/components/dashboard`.

## Rejected

- Reusing `/auth/login` with a role check afterwards: leaks account state and skips the mandatory second step.
- A role claim in the JWT as the only check: revocation would lag until expiry.
- Granting the role from a Workspace screen: platform power must not be reachable from a Workspace.
- A hidden URL as protection: `/admin/login` is public by design. The protection is the guard, the code step and throttling.
- Passkeys or an authenticator app: better, but a new dependency and more scope. Listed as a later change.

## Order of work

1. Migration `0007`, `platform` module, guard, script, tests (backend only, local).
2. Frontend client, login, frame, operators, audit.
3. Browser pass as an operator, a Workspace Admin, a Staff member and signed out.
4. Fresh-context review (auth, permissions, schema).
5. Staging only after your approval. Production only after "go prod".

## Acceptance checks

- AC1 Correct email, password and code opens `/admin`. A wrong code does not, and is counted.
- AC2 A Workspace Admin and a Staff member with correct credentials never receive a code and get the same answer as a wrong password.
- AC3 Every `/admin` route returns 401 without a token and 403 for a non-operator. A test enumerates the router.
- AC4 Revoking an operator makes their next request 403.
- AC5 The last operator cannot be revoked; two simultaneous mutual revokes leave one.
- AC6 Idle 30 minutes ends the session. 8 hours ends it regardless.
- AC7 `/admin` answers with `noindex` and `no-store`. `robots.txt` disallows it.
- AC8 No audit line holds a password, code or token.
- AC9 The isolation test fails when an admin file imports a dashboard file.
- AC10 The script refuses production without `--confirm-production`, and an unknown email changes nothing.
- AC11 Production database is untouched by this change until "go prod".

## Open questions

- Q1 Is an email code acceptable as the second step for now, with an authenticator app as a later change? Default: yes.
- Q2 Uniform 200 with a dead challenge at the password step (default), or 401? The first reveals nothing; the second is simpler.
- Q3 Idle 30 minutes and hard cap 8 hours: keep? Default: yes.
- Q4 Same domain now (`app.reportlee.app/admin`) or a separate host (`console.reportlee.app`) from day one? Default: same
  domain now, with the isolation test so the move is cheap.
- Q5 Which email address is the first operator on staging and production? The script takes it as an argument; I will not guess.
