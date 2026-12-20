# Tasks

Depends on `platform-admin-console` tasks 1.1 to 1.4.

- [x] 1.1 BE Migration `0008_blog_posts.sql` and the model; apply to local only
- [x] 1.2 BE Sanitizer for post bodies with its allowlist and a test table of hostile inputs (AC4)
- [x] 1.3 BE Admin service: create, update with `version`, slug rules and lock, publish, schedule, unpublish, archive, audit (AC5, AC6, AC10)
- [x] 1.4 BE Cover signed upload with the type and size allowlist (AC9)
- [x] 1.5 BE Public routes, cache header, rate limit, exact response shape (AC1, AC2, AC7, AC12)
- [x] 1.6 BE Tests on the real test Postgres: guard, wrong role, hidden states, race on `version`, bad body
- [x] 2.1 FE `src/lib/blog.ts` and `src/lib/admin/blog.ts` with `scripts/blog.test.ts` (shapes, never-throw, slug helper)
- [x] 2.2 FE Admin list, editor, preview with all states (AC6, AC9)
- [x] 2.3 FE Public list and post pages, metadata, JSON-LD, empty and failure states (AC11, AC13)
- [x] 2.4 FE RSS route, sitemap, CDN host in `next.config.ts` and the CSP (AC8, AC11)
- [x] 3.1 Browser pass: operator, Workspace Admin, signed-out visitor, hostile body, 200% zoom, console and network clean
- [x] 4.1 Fresh-context review (untrusted rich text, file upload, schema)
- [ ] 5.1 Staging: apply `0008` after approval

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

