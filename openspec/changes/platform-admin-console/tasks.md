# Tasks

- [x] 1.1 BE Migration `0007_platform_audit.sql` and the model; apply to local only (AC8)
- [x] 1.2 BE `src/modules/platform/` audit service with the action union, and a no-secrets test (AC8)
- [x] 1.3 BE `POST /admin/auth/login`, `/verify`, `/refresh`, `/logout` with throttle, challenge token, OTP mail (AC1, AC2, AC6)
- [x] 1.4 BE `requirePlatformAdmin` guard with the live role read and the idle clock; apply at the `/admin` router; a test that enumerates routes (AC3, AC4)
- [x] 1.5 BE Operators: list, grant, revoke with the transaction and lock (AC4, AC5)
- [x] 1.6 BE `GET /admin/audit` with cursor paging
- [x] 1.7 BE `scripts/grant-platform-admin.ts` with the production refusal (AC10)
- [x] 1.8 BE Tests on the real test Postgres: guard, wrong role, uniform answers, bad body, race on last operator
- [x] 2.1 FE `src/lib/admin/client.ts` with its own token store, plus `scripts/admin-client.test.ts`
- [x] 2.2 FE `/admin/login` two steps, states, notices (AC1, AC2, AC6)
- [x] 2.3 FE `(admin)` layout, redirect before render, frame and sidebar (AC3)
- [x] 2.4 FE Operators and Audit screens with loading, empty and error states
- [x] 2.5 FE Headers, `robots.txt`, and `scripts/admin-isolation.test.ts` (AC7, AC9)
- [x] 3.1 Browser pass: operator, Workspace Admin, Staff, signed out; console and network clean
- [x] 4.1 Fresh-context review, three lanes (auth, permissions, schema; one lane runs commands)
- [ ] 5.1 Staging: apply `0007` and run the script for the first operator (needs approval)

## Validation

Run 2026-12-20. Backend `feat/platform-admin`, frontend `feat/platform-admin`. Nothing pushed, staging untouched.

| Step | Result |
|---|---|
| Backend `npx tsc --noEmit` | clean |
| Backend `npm run check:circular` | only the known `user.model.ts > user-role.model.ts` cycle |
| Backend `npx vitest run tests/platform.test.ts tests/blog.test.ts tests/auth-enumeration.test.ts` | pass (48 in total) |
| Backend full `npm test` | 46 files, 574 of 574 (about 3 minutes) |
| Backend `npm run build` | Build complete |
| Frontend `npx tsc --noEmit`, `npm test`, `npm run build` | clean, 360 of 360, passes |
| `openspec validate --all --strict` | 53 of 53 |
| Browser (Chrome, local stack) | sign-in with code, wrong code, create and edit and publish and unpublish, scheduled label, stale version banner, operators add and remove, audit lines with address, sign out, public list and post and 404 and RSS and sitemap and robots, hostile body shown as text, 390px editor and post |

Review: round 1 in three fresh contexts (spec, security, commands), round 2 on the fix diff. Fixed: operator session bound to the token (`op` claim and a session id), atomic code tries and challenge take, email-wide throttles that only a correct password can spend, public blog limit per address, CDN origin check that fails closed, strict cover keys with a signed length, verified-account grant, audit address on `/admin`, real 404 for unknown posts.

Known gaps, not fixed here:
- `PATCH /user/:id/role` still lets an existing platform admin grant `admin` without the code step or an audit line, and replaces the target's other roles. Existing contract tests treat it as the way to promote admins, so changing it needs a decision. Backlog.
- One operator session per person: a second sign-in ends the first.
- Cover upload not exercised end to end: the local API points at a production bucket, so only the key rules are tested.
- CSP is Report-Only; the sanitiser is the only layer for post bodies. Operator tokens share the origin with `/blog`.
- `connect-src` does not list the storage bucket, so cover uploads may log Report-Only warnings.

