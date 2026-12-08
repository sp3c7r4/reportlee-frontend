# Reportlee full-stack audit — 2026-12-01

Scope: `backend/` (Hono + Drizzle + Postgres, port 5010) and `frontend/` (Next 16, port 3002), both on
`main` with uncommitted working-tree changes. Local dev only. No production, no real addresses.

Both repos were **dirty** at audit time (`backend`: 8 modified files; `frontend`: 7 modified + 4 untracked).
Everything below is measured against the working tree, not HEAD, except where it says HEAD.

---

## 1. Verdict

**Not shippable.** The read path is largely real; the write path is the problem.

Top 3 blockers:

1. **Submitting a report writes nothing.** The screen says "Submitted. Your reviewer sees it in Review." and
   no request is sent (F-01, F-02).
2. **Three more write surfaces claim success without a server write**: schedule save (F-03), discussion
   comment (F-04), and the "append-only" audit log that records them (F-05).
3. **An Admin cannot open a report from the review queue** (`GET /reports/:id` returns 404 for the Admin
   while the queue lists the row), and the invitation email link 404s (F-07, F-08).

Health by area:

| Area | Grade | One line |
|---|---|---|
| Backend | Amber | Guards, validation, soft delete and audit writes are honestly built; 410 tests green. Missing modules: review, comments, search, audit reads, analytics, tasks, upload callers. |
| Frontend (read) | Green | Frame, dashboard, review queue, members, spaces all read the API correctly. |
| Frontend (write) | Red | Four write surfaces are local-only and all four render as if saved. |
| Integration | Amber | 26 of 60 backend routes are called; the rest are backend-only or shadowed by localStorage. |
| Security | Amber | 401/403/404 discipline is correct on the API; token storage and the open console are the gaps. |

---

## 2. Environment and commands

All commands run locally. Nothing was committed, nothing pushed.

### Phase 0 edits (the only code changes made)

**`backend/docker-compose.dev.yml`** — added the `test` profile service:

```yaml
  # ------------------------------------------------------------------
  # Test database: same image and credentials as `database`, on 5434, on
  # tmpfs so every boot starts from an empty schema and a restart wipes it.
  # Behind the `test` profile so a plain `up` never starts it:
  #   npm run test:db:up
  # ------------------------------------------------------------------
  database-test:
    container_name: reportlee-test
    image: postgres:18-alpine
    profiles: ["test"]
    ports:
      - "5434:5432"
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_DB=reportlee_test
      - POSTGRES_PASSWORD=postgres
    tmpfs:
      - /var/lib/postgresql
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "postgres", "-d", "reportlee_test"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s
```

`backend/package.json` — one script added: `"test:db:up": "docker compose -f docker-compose.dev.yml --profile test up -d database-test"`.
Existing ports (5435/6381) and `name: reportlee` untouched.

**`backend/src/services/mail.service.ts`** — reverted to HEAD, then only the dev preview block re-applied:

```diff
@@ -1,9 +1,11 @@
 import { existsSync } from "node:fs";
-import { readFile } from "node:fs/promises";
+import { readFile, writeFile } from "node:fs/promises";
+import { tmpdir } from "node:os";
 import path from "node:path";
 import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
 import Handlebars from "handlebars";
 import nodemailer from "nodemailer";
+import open from "open";
 import { config } from "@/config";
@@ -158,8 +160,23 @@ export class EmailService {
 		try {
-			await this.transporter.sendMail(params);
-			this.log.info(`Email sent (template ${options.template})`);
+			/* @info - In development there is no mailbox: write the rendered template to a
+			 * temp file and open it, so the OTP in it can be read. Sending resumes outside
+			 * development, where the transport is the one MAIL_PROVIDER names. */
+			if (config.env === "development") {
+				const preview = path.join(tmpdir(),
+					`email-preview-${options.template}-${Date.now()}.html`);
+				await writeFile(preview, html);
+				await open(preview, {});
+				this.log.info(`Email preview written to ${preview} (template ${options.template})`);
+			} else {
+				await this.transporter.sendMail(params);
+				this.log.info(`Email sent (template ${options.template})`);
+			}
 		} catch (e) {
```

What this restores relative to the working copy: `smtp` as a mail provider, `config.mail.fromName` (instead of
the hardcoded "Hive"), `redactEmails` on transport errors, `replyTo`/`attachments` passthrough and **the
`throw e` on send failure** (the dirty version swallowed it, so BullMQ marked failed sends complete).

### Commands and results

| # | Command | Result |
|---|---|---|
| 1 | `npm run test:db:up` (backend) | `Container reportlee-test Created/Started`; `reportlee-test 0.0.0.0:5434->5432/tcp` |
| 2 | `docker exec reportlee-test psql -U postgres -d reportlee_test -c "create database app_test"` | `CREATE DATABASE` — see note below |
| 3 | `npm run migrate:rebuild` (backend, `NODE_ENV=development`, `POSTGRES_URI` host `localhost:5435`) | schema dropped, `✓ 0000_clear_rage.sql ✓ 0001_workspaces_people.sql ✓ 0002_reports.sql`, `⚡3 applied, 0 skipped` |
| 4 | `npm run seed:dev` (backend) | `✓ admin dev-admin@example.com`, `✓ member dev-member@example.com`; counts after: users 2, workspaces 0 |
| 5 | `NODE_ENV=test npm run migrate` (backend) | `✓ 0000 ✓ 0001 ✓ 0002`, `⚡3 applied, 0 skipped` (on `localhost:5434/app_test`) |
| 6 | `npm run start:dev` (backend) | up on `:5010`, Redis PONG, Postgres connected |
| 7 | `npx next dev -p 3002` (frontend) | Ready in 1527 ms |

Notes:

- `.env.test` points at `localhost:5434/app_test`, not `reportlee_test` as the compose service creates. I
  created `app_test` inside the same container so `npm test` can connect. Recorded as a config inconsistency
  (F-21 family).
- **Port 3000 is not Reportlee** — it serves a different product ("Genie"). Reportlee was run on **3002**,
  which is in the backend `ORIGINS` list. Anything on 3000 points at the wrong app.
- An earlier backend dev server was already listening on 5010 from a previous session; it was stopped
  (PIDs 22640, 43800) so the running code matches the working tree.
- I echoed part of `.env.development`/`.env.test` into my own tool output while listing key names. Both files
  are local dev fixtures and the same key is committed in `.env.test` (F-36). No value is repeated here.
  Rotate it if it is ever reused outside dev.

---

## 3. Static checks

| Repo | Command | Pass/Fail | Counts | New vs pre-existing |
|---|---|---|---|---|
| backend | `npx tsc --noEmit` | PASS | 0 errors | — |
| backend | `npx biome check .` | FAIL | **285 errors, 1 warning**, 281 files checked | PRE-EXISTING (documented backlog; the file I touched reports the same CRLF format error at HEAD) |
| backend | `npm run check:circular` | FAIL | **1 cycle**: `modules/user/user.model.ts > modules/user/user-role.model.ts` | PRE-EXISTING |
| backend | `npx vitest run` | PASS | **410 tests / 32 files**, 231.21 s (setup 136.29 s, tests 70.60 s) | — |
| frontend | `npx tsc --noEmit` | PASS | 0 errors | — |
| frontend | `npx biome check .` | FAIL | **253 errors, 187 warnings, 415 infos** | PRE-EXISTING (documented backlog; no file I touched) |
| frontend | `npm test` | PASS | **265 tests / 265 pass**, 14.9 s | — |
| frontend | `npm run build` | PASS | 30 routes listed, `EXIT=0` | Note: `AGENTS.md` says this fails on `/(auth)/forgot-password`; it does not today (F-32) |

No NEW diagnostic was introduced by the Phase 0 edits. `biome check src/services/mail.service.ts` reports one
format error (CRLF line endings) and the HEAD copy of the same file fails the identical check.

---

## 4. API map

Base `/api/v1`. Guards are listed in the order they run. `M` = `requireMembership` (404 for a stranger),
`R(roles)` = `requireWorkspaceRole`, `Z` = Zod.

### 4.1 Backend routes (60)

| # | Method + path | Guards | Success | Errors | Side effects |
|---|---|---|---|---|---|
| 1 | GET `/auth/health` | — | 200 `{success,message}` | — | none — breaks the envelope (F-25) |
| 2 | POST `/auth/signup` | Z | 200 `{message,token}` | 400, 409 | user+role row, OTP email job |
| 3 | POST `/auth/login` | Z, metadata | 200 `{message,user,accessToken,refreshToken}` | 400/401/404 | session registry (Redis), last login |
| 4 | POST `/auth/refresh` | Z | 200 tokens | 401 | rotates refresh id, 45 s grace map |
| 5 | POST `/auth/forgot-password` | Z | 200 `{accessToken?}` | 200 always | reset email job |
| 6 | GET `/auth/me` | jwt | 200 user | 401 | — |
| 7 | POST `/auth/verify-email` | jwt, Z | 200 `{user,accessToken,refreshToken}` | 400/401 | verifies email, session |
| 8 | POST `/auth/resend-otp` | jwt | 200 | 401/429? | OTP email job |
| 9 | POST `/auth/reset-password` | jwt, Z | 200 | 400/401 | password change, session revoke |
| 10 | POST `/auth/logout` | jwt, Z | 200 | 401 | refresh id deleted |
| 11 | POST `/auth/logout-all` | jwt, Z | 200 | 401 | all refresh ids deleted |
| 12 | POST `/auth/roles` | jwt, Z | 200 | 400/401 | user_roles |
| 13 | GET `/user/profile` | jwt | 200 | 401 | — |
| 14 | GET `/user/sessions` | jwt | 200 `{sessions[]}` | 401 | — |
| 15 | DELETE `/user/sessions/:refreshId` | jwt | 200 | 401/404 | Redis delete |
| 16 | PUT `/user/profile` | jwt, Z | 200 | 400/401 | users update |
| 17 | PUT `/user/avatar` | jwt, multipart 5 MB jpeg/png | 200 | 400/413 | S3 put + users update |
| 18 | PUT `/user/password` | jwt, Z | 200 | 400/401 | hash, sessions revoke |
| 19 | POST `/user/onboard` | jwt, formData, optional avatar | 200 | 400 | users.onboarded |
| 20 | DELETE `/user/account` | jwt | 200 | 401 | soft delete |
| 21 | PATCH `/user/:id/role` | jwt, `requireAdmin`, Z | 200 | 401/403/404 | user_roles |
| 22 | GET `/notifications` | jwt | 200 `{data,total,page,limit}` | 401 | — (nested envelope, F-25 family) |
| 23 | GET `/notifications/unread-count` | jwt | 200 `{count}` | 401 | — |
| 24 | PATCH `/notifications/:id/read` | jwt | 200 | 401/404 | read_at |
| 25 | POST `/notifications/read-all` | jwt | 200 | 401 | read_at |
| 26 | POST `/upload/presigned` | jwt, Z | 200 | 400 (allowlist), 401 | S3 presign |
| 27 | POST `/upload/` | jwt | 200 | 400/413/401 | S3 put |
| 28 | GET `/upload/files/:key/download` | jwt | 200 | 401/404 | presign |
| 29 | DELETE `/upload/files/:key` | jwt | 200 | 401/404 | S3 delete |
| 30 | GET `/me/memberships` | jwt, caller | 200 `{user,memberships,workspaces,lastWorkspaceId}` | 401 | — |
| 31 | PUT `/me/last-workspace` | jwt, caller, Z | 200 | 400/401/404 | users.last_workspace_id |
| 32 | GET `/workspaces/slug-available` | jwt, caller, Z | 200 `{available}` | 400/401 | — |
| 33 | POST `/workspaces` | jwt, caller, Z | 201 `{workspace,membership}` | 400/409 | workspace + admin membership + schedule row |
| 34 | GET `/workspaces/:wsId` | jwt, M | 200 workspace | 401/404 | — |
| 35 | PATCH `/workspaces/:wsId` | jwt, M, R(admin), Z | 200 | 400/401/403/404 | workspaces update |
| 36 | GET `/workspaces/:wsId/spaces` | jwt, M | 200 `Space[]` | 401/404 | — |
| 37 | POST `/workspaces/:wsId/spaces` | jwt, M, R(admin), Z | 201 | 400/401/403/404/409/422 | spaces insert, audit? |
| 38 | PATCH `/workspaces/:wsId/spaces/:spaceId` | jwt, M, Z, R(admin,head), Z | 200 | 400/401/403/404/409 | spaces update (head: own space, kpiTemplate only) |
| 39 | GET `/workspaces/:wsId/reports` | jwt, M, Z query | 200 `ReviewReportDto[]` (staff → `[]`) | 400/401/404 | — |
| 40 | GET `/workspaces/:wsId/members` | jwt, M | 200 roster (email only for Admin) | 401/404 | — |
| 41 | PATCH `/workspaces/:wsId/members/:membershipId` | jwt, M, Z, R(admin), Z | 200 | 400/401/403/404/409 | role/space/active, audit row |
| 42 | GET `/workspaces/:wsId/invitations` | jwt, M, Z, R(admin,head) | 200 | 401/403/404 | — |
| 43 | POST `/workspaces/:wsId/invitations` | jwt, M, Z, R(admin,head), Z (≤5) | 201 (+`inviteUrl`) | 400/401/403/404/422 | invitations insert, invitation email job, audit row |
| 44 | DELETE `/workspaces/:wsId/invitations/:invitationId` | jwt, M, Z, R(admin,head) | 200 | 401/403/404 | revoke |
| 45 | POST `/invitations/preview` | jwt, caller, Z | 200 `{workspaceName,role,spaceName,email}` | 400/401/404 | — |
| 46 | POST `/invitations/accept` | jwt, caller, Z | 200 `{membership,workspace}` | 400/401/404/409 | membership insert, audit row, idempotent for the same user |
| 47 | GET `/workspaces/:wsId/schedule` | jwt, M | 200 `{cadence,weekday,time,timeZone,dayOfMonth,lastDay,effectiveFrom,pending}` | 401/404 | — |
| 48 | PUT `/workspaces/:wsId/schedule` | jwt, M, R(admin), Z | 200 | 400/401/403/404 | schedule row |
| 49 | GET `/reporting-periods/current` | jwt, caller, Z query | 200 `{id,label,startsAt,endsAt,dueAt}` | 400/401/404 | — |
| 50 | GET `/reporting-periods/open` | jwt, caller, Z query | 200 `[]`/periods | 400/401/404 | — |
| 51 | GET `/reports` | jwt, caller, Z query | 200 own `Report[]` | 400/401/404 | — |
| 52 | GET `/reports/draft` | jwt, caller, Z | 200 draft \| `null` | 400/401/403 (admin) | — |
| 53 | PATCH `/reports/draft` | jwt, caller, Z | 200 draft | 400/401/403/404 | upsert draft, audit row |
| 54 | GET `/reports/:id` | jwt, caller, Z, ReportAccess | 200 `Report` | 400/401/404 | — |
| 55 | PATCH `/reports/:id` | jwt, caller, Z, ReportAccess | 200 `Report` | 400/401/404/409 | revisions + events, audit row |
| 56 | DELETE `/reports/:id` | jwt, caller, Z, ReportAccess | 200 | 401/404/409 | soft delete, audit row |
| 57 | POST `/reports/:id/submit` | jwt, caller, Z, ReportAccess | 200 `Report` | 400/401/404/409 | submitted_at, event, audit row |
| 58 | POST `/assistant/draft` | jwt, caller, Z | 200 | 400/401/403 plan gate | model call |
| 59 | POST `/assistant/ask` | jwt, caller, Z | 200 | 400/401/403 | model call |
| 60 | POST `/assistant/chat` | jwt, caller, Z | 200 stream | 400/401/403 | model call |

### 4.2 Frontend calls (31 wrappers defined, 26 with a live caller)

| Frontend | Method + path | Screen / component |
|---|---|---|
| `src/lib/api.ts:130` | POST `/auth/refresh` | every 401, once |
| `src/lib/auth.ts:114` | POST `/auth/login` (`loginType:"otp"`) | `/login/otp` |
| `src/lib/auth.ts:190` | POST `/auth/login` (`loginType:"password"`) | `/login` |
| `src/lib/auth.ts:130` | POST `/auth/verify-email` | `/verify` |
| `src/lib/auth.ts:167` | POST `/auth/resend-otp` | `/verify` |
| `src/lib/auth.ts:181` | POST `/auth/reset-password` | `/reset-password` |
| `src/lib/auth.ts:213` | POST `/auth/signup` | `/signup` |
| `src/lib/auth.ts:226` | POST `/auth/forgot-password` | `/forgot-password` |
| `src/lib/auth.ts:240` | POST `/auth/logout` | sign out (`shell.tsx`) |
| `src/lib/me.ts:69` | GET `/auth/me` | dashboard frame |
| `src/lib/me.ts:72` | GET `/me/memberships` | dashboard frame |
| `src/lib/me.ts:89` | PUT `/me/last-workspace` | workspace switcher |
| `src/lib/workspaces.ts:37` | GET `/workspaces/slug-available` | onboarding step 1 |
| `src/lib/workspaces.ts:33` | POST `/workspaces` | onboarding step 1 |
| `src/lib/members.ts:77` | GET `/workspaces/:id/members` | Members, Spaces, Review, home, setup banner |
| `src/lib/members.ts:86` | GET `/workspaces/:id/invitations` | Members |
| `src/lib/members.ts:94` | POST `/workspaces/:id/invitations` | Members, onboarding step 3 |
| `src/lib/members.ts:100` | DELETE `/workspaces/:id/invitations/:id` | Members (Revoke) |
| `src/lib/members.ts:109` | PATCH `/workspaces/:id/members/:id` | Members (role / space / deactivate) |
| `src/lib/members.ts:115` | GET `/workspaces/:id/spaces` | Spaces, Space page, home, setup banner |
| `src/lib/members.ts:123` | POST `/workspaces/:id/spaces` | Spaces, onboarding step 2 |
| `src/lib/members.ts:129` | PATCH `/workspaces/:id/spaces/:id` | Spaces (rename/archive/head) |
| `src/lib/reports.ts:472` | GET `/reporting-periods/current` | home, review, report detail, assistant |
| `src/lib/reports.ts:493` | GET `/reports?workspaceId` | home (`myReports`) |
| `src/lib/reports.ts:497` | GET `/reports/:id` | report detail |
| `src/lib/reports.ts:506` | GET `/workspaces/:id/reports` | home, review queue, space page |
| `src/lib/assistant.ts:147,150` | POST `/assistant/draft`, `/assistant/ask` | assistant (never reached: plan gate) |
| `src/lib/assistant.ts:174` | POST `/assistant/chat` (raw fetch, stream) | assistant |

Defined but **called by nobody** (5): `GET /reports/draft` (`reports.ts:477`), `PATCH /reports/draft`
(`reports.ts:480`), `POST /reports/:id/submit` (`reports.ts:484`), `POST /assistant/draft` and
`POST /assistant/ask` (`assistant.ts:147,150`). The first three are exactly the calls the submit screen
should be making (F-01).

### 4.3 Buckets

**LINKED (shape matches, live caller)** — 24
`auth` login, refresh, verify-email, resend-otp, reset-password, signup, forgot-password, logout, me;
`me/memberships`, `me/last-workspace`; `workspaces` POST, `workspaces/slug-available`; members GET/PATCH;
invitations POST/DELETE; spaces GET/POST/PATCH; `reporting-periods/current`; `reports?workspaceId`;
`workspaces/:id/reports`; `member PATCH`; `assistant/chat`.

**LINKED BUT MISMATCHED** — 2 (live), 1 latent
1. `GET /reports/:id` — reachable for staff/head, 404 for Admin while the queue lists the row (F-07).
2. `GET /workspaces/:id/invitations` — API returns `expired: boolean`, the client type declares
   `expiresAt?: string`; the UI hardcodes "7 day window" (F-21).
3. Latent: `GET /reports/draft` answers `data:null` while the client type is `ReportDraft`. No caller today.

**BACKEND ONLY (no live frontend caller)** — 34
`auth/logout-all`, `auth/roles`, `user/*` (9: profile GET/PUT, sessions GET/DELETE, avatar, password, onboard,
account, `:id/role`), `notifications/*` (4), `upload/*` (4), `schedule GET/PUT` (2), `reporting-periods/open`,
`reports/draft GET/PATCH`, `reports/:id PATCH/DELETE/submit`, `assistant/draft`, `assistant/ask`.

**FRONTEND ONLY (route/page does not exist)** — 3
`/dashboard/space` (Head nav, F-10), `/search` API (F-13), `/invite/:token` page (F-08).

Counts tie out: 24 linked + 2 mismatched + 34 backend-only = 60 backend routes.

**FAKED (screen reads samples/localStorage instead of the API)** — 16 screens, section 8.

### 4.4 Live probing of LINKED routes

Every LINKED route was called live with curl (as Admin, Head, Staff and anonymous — see the role and
security matrices for which role each route was exercised with) and the recorded status and body
shape are in `.audit/walk.json`, `.audit/walk2.json`, `.audit/sec.json`, `.audit/limits.json`. Shapes returned
by the API match the frontend DTOs for: session frame (`/auth/me`, `/me/memberships`), members, spaces,
reporting period, report list, review rows, report detail. The three anomalies are the five mismatches above.

---

## 5. Findings log

### P0 — data loss, security hole, or the UI lies about a write

| ID | Area | Title | Where | Steps | Expected | Actual | Evidence | Fix | Effort |
|---|---|---|---|---|---|---|---|---|---|
| F-01 | Frontend/Integration | Submitting a report sends nothing, yet claims the reviewer sees it | `src/components/reports/submit-report.tsx:550`, `src/lib/reports.ts:379` (`submitReport`, `await new Promise(...350ms)`) | Log in as Staff → `/dashboard/reports/new` → type 80 chars → Submit report | `PATCH /reports/draft` then `POST /reports/:id/submit`; row in `reports`; row in the reviewer queue | Zero write requests. Toast "Submitted. Your reviewer sees it in Review." Dashboard notice "Submitted · Week of 19 October". `reports` table row count unchanged (1). Head's queue still shows 1 report. | Chrome DevTools network list for the submit (only GETs); `select count(*) from reports` → 1; head `/dashboard/review` → "Pending (1)" | Wire the existing unused client calls; on failure show the error and keep the draft | L |
| F-02 | Frontend | Draft autosave says "Saved just now" with no server write | `src/components/reports/submit-report.tsx:613-616` (`saveLabel`), draft written by `writeDraft`/`saveReport` to localStorage | Type in the submit form, watch the save state | "Saving" then "Saved", with a row in the DB | "Saved just now"; only `localStorage["reportlee.draft.*"]` changes; nothing reaches the API | Network list has no draft request; localStorage read via the page | Same change as F-01 (F-01 and F-02 are one wire-up) | L |
| F-03 | Frontend/Integration | "Save schedule" says Saved, changes nothing on the server | `src/components/settings/settings-screen.tsx:239-241` | Settings → change cadence or time → Save schedule | `PUT /workspaces/:wsId/schedule`; reload shows the new value | Toast "Saved. It takes effect from the next Reporting period." No request. Reload shows the API value again (Monday 17:00). Audit count goes 0 → "1 audit entry on this device". | Network list: only GETs; `GET /workspaces/1/schedule` unchanged (`{cadence:"weekly",weekday:"Monday",time:"17:00"}`) | Call `PUT /workspaces/:id/schedule`; keep the "next period" copy only if the server agrees | M |
| F-04 | Frontend/Integration | A discussion comment appears posted, is never sent, and no schema exists | `src/components/reports/report-discussion.tsx`, `src/lib/discussion.ts` (no `client.*` calls) | Report page as Head → type a comment → Post comment | `POST /reports/:id/comments`; row in a comments table | Rendered immediately as "Former member · 2026-12-01 …". No request. No `comments` table in the schema. No warning, unlike the honest review banner. | Network list for the page (9 requests, none a write); `information_schema.tables like '%comment%'` → empty | Add the comments module, or hide the composer behind the same honesty banner the review queue uses | L |
| F-05 | Frontend | The audit log claims "append-only" while reading the browser | `src/components/settings/settings-screen.tsx:372-378` (`readAudit(window.localStorage, …)`), `src/lib/audit.ts` | Settings → Save schedule → Audit log | Server audit rows | Screen prints "Audit Workspace · append-only. Nothing here can be edited or deleted." then lists `schedule.change` — an event the server never saw — and hides the 26 real `audit_logs` rows (`report.submitted`, `member.joined`, `invitation.sent`, …). | `select * from audit_logs` → 26 rows; the screen shows 1; the string comes from localStorage (editable in DevTools) | Add `GET /workspaces/:id/audit` and read it; keep the copy only then | M |
| F-06 | Security | Access and refresh tokens are persisted in `localStorage` | `src/lib/tokens.ts:22-27`, `src/lib/api.ts:223` | Sign in, inspect storage | Tokens in memory only (the documented rule) | `accessToken` + `refreshToken` in `localStorage` for every session; any script on the origin can read them | `localStorage` keys `reportlee.*` after login; no `Set-Cookie` on `POST /auth/login` | Move the refresh token to an HttpOnly cookie, or accept and document the change | M |

### P1 — core flow broken

| ID | Area | Title | Where | Steps | Expected | Actual | Evidence | Fix | Effort |
|---|---|---|---|---|---|---|---|---|---|
| F-07 | Backend | Admin cannot open a report the queue lists | `src/modules/report/report-access.ts:83-93` (`relation`), `report.service.ts:333-349` (`listForReview`) | Admin → Review → the row is listed → open it | 200 with the report | `GET /reports/1` → **404** `{"message":"Not found."}` for Admin; same call as Head → 200. Cause: list scope is the whole workspace for Admin, read scope needs "no Head, or author is a Head". | curl as admin 404, as head 200; `/dashboard/reports/1` renders "That Report could not be found" | Make `relation()` and `listForReview()` use one scope rule | S |
| F-08 | Integration | The invitation email links to a 404 | `backend` invitation email (`FRONTEND_URL/invite/<token>`), frontend has no `src/app/invite/` route | Create an invitation → open the link in the email | Accept screen | `404: This page could not be found` | `/invite/Vld6…` → 404; `ls src/app` has no `invite` route | Add `/invite/[token]` (preview → accept) | M |
| F-09 | Frontend | My reports never queries the API | `src/components/reports/report-view.tsx:553-560` (`loadReports(window.localStorage, …)`) | Staff with a submitted report opens `/dashboard/reports` | Their 1 report | "No reports yet", tabs "All (0) Pending (0) …". Zero report requests. | Network list (2 auth GETs only); `GET /reports?workspaceId=1` → 1 row | Use `reportsApi.myReports` | M |
| F-10 | Frontend | The Head's "My Space" nav item 404s | `src/lib/nav.ts` → `/dashboard/space`; no `src/app/dashboard/space/page.tsx` | Head → sidebar → My Space | Space page | Next 404 page | `/dashboard/space` → "404: This page could not be found." | Add the route or point at `/dashboard/spaces/[id]` | S |
| F-11 | Frontend | Notifications and the bell show invented events | `src/components/dashboard/notification-bell.tsx:5,20`, `src/components/notifications/notifications-screen.tsx:8` (`SAMPLE_NOTIFICATIONS`) | Open `/dashboard/notifications` | The caller's notifications | 4 fabricated entries ("A Report was rejected", "approved", 22–24 Oct) and badge "3 unread". `GET /notifications` → 0 rows. | API `{data:[],total:0}`; screen text | Read `GET /notifications` + `/unread-count` | M |
| F-12 | Frontend | "My record" marks a submitting Staff member as missing | `src/components/analytics/analytics-screen.tsx` with `SAMPLE_PERIOD`/`SAMPLE_REPORTS` | Staff who has submitted → `/dashboard/my-record` | On-time, 1 of 1 | "Week of 19 October · 0 of 1 Reports · MISSING 1" | API `GET /reports?workspaceId=1` → 1 submitted row; screen says missing | Add the analytics module or hide the screen | L |
| F-13 | Frontend | Search ignores `?q=` and searches samples; no backend route | `src/components/search/search-panel.tsx:9-10`, `src/lib/search.ts` (no `client.*`) | `/dashboard/search?q=audit` and Enter | Hits from the caller's reports | "Nothing searched yet" on load with `q` in the URL; typing "audit" returns "A colleague, week of the 19" from `SAMPLE_REPORTS` | Network: no search request; URL keeps `?q=audit` | Add `GET /search` and read the query | L |
| F-14 | Frontend | The submit form is bound to a frozen sample period | `src/components/reports/submit-report.tsx:294,298,332,373,510,673` (`SAMPLE_PERIOD`, `SAMPLE_NOW`) | Open `/dashboard/reports/new` | "Week of 30 November · due Mon 7 Dec" (the API period) | "Week of 19 October · due 26 Oct 2026". The closed-period gate also uses `SAMPLE_NOW`. | Screen header; `GET /reporting-periods/current` → `{id:1,label:"Week of 30 November",dueAt:"2026-12-07T17:00:00Z"}` | Use `reportsApi.currentPeriod` + `draft` | M |
| F-15 | Integration | A user who closes the tab cannot finish verifying | `POST /auth/login` with `loginType:"otp"` → 404 for an unverified account; the verify flow token lives in `sessionStorage` (`src/lib/session.ts:29-48`) | Sign up, close the tab, return, "Login with OTP" with the same email | A new code | `404 {"message":"Invalid email or password"}`; no route issues a verify token for a pending account | curl `POST /auth/login {email:"audit-staff@example.com",loginType:"otp"}` → 404 | Allow OTP login/resend for an unverified account | M |
| F-38 | Backend | Nothing ever creates a notification | `src/modules/notifications/notification.service.ts:22-48` (`create`), no caller anywhere outside the module | Submit a report, get invited, get reviewed | A row per event for the recipient | Notifications table has **0 rows** after signup, invites, submit, role change and review | `grep -rn "NotificationService" src` outside the module → empty; `select count(*) from notifications` → 0 | Call it from submit, invite, accept, role change and decision | M |
| F-16 | Security | The "staff only" platform console opens for anyone | `src/app/super-admin/page.tsx`, `src/components/console/console-list.tsx:5-7` (`WORKSPACES`, `SAMPLE_*`) | Open `/super-admin` signed out, as Staff, as Admin | 403 / redirect | Console renders "Platform console · Reportlee staff only", lists "Kano Programme Office", "Arthurite", with Open links | Rendered in the signed-out context and the Admin context; no super-admin role exists in `UserRole` | Gate it behind a real platform role, or remove it until the role exists | M |

### P2 — wrong data or copy, degraded UX

| ID | Title | Where | Evidence | Fix | Effort |
|---|---|---|---|---|---|
| F-17 | No space cap at the product level | `backend/src/modules/space/space.message.ts:11` (`MAX_SPACES = 50`), no UI cap | 6 spaces created, all 201 (`Space 1..5`, then the XSS probe as #6) | Implement the documented cap, or document 50 | S |
| F-18 | No rate limit on login | `POST /auth/login` | 6 bad passwords in a row → 6× `404`, no `Retry-After` | Per-IP/email limiter | M |
| F-19 | BullMQ dashboard is anonymous | `GET /queue` on `:5010` | `curl -o /dev/null -w %{http_code} /queue` → `200` | Keep dev-only but bind to localhost, or always require the basic-auth pair | S |
| F-20 | KPI rows the UI lets you add are silently dropped | `backend/src/modules/report/report.service.ts:95-106` (`mergeKpis`) vs `submit-report.tsx` "Add KPI" | `PATCH /reports/draft {kpis:[{name:"Revenue",value:42,unit:"USD"}]}` → stored `kpis = []` | Reject unknown KPI names with a field error, or accept new rows | S |
| F-21 | Invitation DTO mismatch | `frontend/src/lib/members.ts:27-37` (`expiresAt`) vs API `expired` | `GET /workspaces/1/invitations` row keys: `…,sentAt,invitedByMembershipId,expired` | Align the type; show the real expiry | S |
| F-22 | Schedule effective date is in the past | `src/components/settings/settings-screen.tsx` ("Takes effect from the period starting Mon 2 Nov 2026") | Screen text on 2026-12-01 | Compute from `effectiveFrom`/next period | S |
| F-23 | Assistant copy contradicts its own gate | `assistant-screen.tsx` ("Team includes the Assistant and AI drafting." next to "Off · not available on this plan") | Screen text with `aiFeatures:false` | Say "Not on this plan" | S |
| F-24 | Notification preference switches do not persist | `src/app/dashboard/account/notifications/page.tsx` | Toggle "Decisions" off → reload → back on | Persist to `users.preferences` (needs a route) | M |
| F-25 | Health endpoints and notifications break the envelope | `auth.routes.ts:23`, `GET /notifications` | `{"success":true,"message":…}` with no `timestamp`/`status`/`data`; notifications nest `{data,total}` in `data` | Follow `{timestamp,status,success,data}` everywhere | S |
| F-26 | Unknown-key validation is keyed with an empty string | `POST /workspaces/1/spaces {name:"ok",extra:true}` | `error: {"": "Unrecognized key…"}` | Key it by the offending field | S |
| F-27 | Tasks screen claims a linkage that does not exist | `task-board.tsx` ("Follow-ups raised from a review comment"), `src/lib/tasks.ts` | 0/0/0, localStorage only; no tasks table | Add the module or soften the copy | L |
| F-28 | "1 members" | `src/components/dashboard/shell.tsx` workspace switcher | Nina Labs dashboard: "Nina Labs / 1 members" | Pluralise | S |
| F-29 | A comment shows the author as "Former member" | `report-discussion.tsx` author lookup | Comment rendered "Former member · 2026-12-01" for the signed-in Head | Resolve from the roster, or hide until it exists | S |
| F-30 | Onboarding cannot invite a Head | `src/components/onboarding/invite-step.tsx` (role options: Staff, Admin) | Snapshot of step 3 | Offer Head + Space | S |
| F-31 | Presigned upload rejects the obvious folder, and nothing calls it | `backend/src/modules/upload/upload.controller.ts:15` (`PRESIGN_FOLDERS`), no `client.*` in the frontend | `{"folder":"avatars"}` → `400 {"message":"Unknown upload folder"}` | Document the allowlist; wire an uploader or drop the routes | M |
| F-32 | `AGENTS.md` is stale, and the role vocabularies disagree | `AGENTS.md` (workspace root) says no backend, `reportlee-frontend/`, build fails, `UserRole = "admin" \| "staff"`. Reality: backend exists, folders are `backend/`/`frontend/`, build passes, and there are three role words: platform `UserRole` = `admin\|member` (`src/enums/auth/user-role.enum.ts:3`), workspace role = `admin\|head\|staff` (`frontend/src/lib/me.ts:15`), membership row `role` = `admin\|head\|staff` | Read the file against the tree | Update it in the next change | S |

### P3 — polish

| ID | Title | Where | Evidence |
|---|---|---|---|
| F-33 | Submit form shows the sample KPI template ("Reports reviewed", "Incidents closed", "Training sessions") although the Space has no template | `submit-report.tsx` `SAMPLE_KPI_TEMPLATE` | Form snapshot; `GET spaces` → `kpiTemplate: []` |
| F-34 | "Reviewed by: Your Head of Space" is shown to that Head | report detail `Details` panel | Snapshot as Hana Head |
| F-35 | Every API call is doubled and a stray "Sign in" toast sits on the dashboard | dev-only StrictMode artifacts | 2× `/auth/me`, 2× `/me/memberships` …; alert text "Sign in" after login. UNVERIFIED against a production build |
| F-36 | The same JWT private key is committed in `.env.test` | `backend/.env.test` (tracked) and `.env.development` (ignored) | private-key block sha256[:16] identical in both files: `54b07a424b373bfa` |
| F-37 | Invitation tokens travel in the URL path | `inviteUrl` → `…/invite/<token>` | Invitation create response and email HTML |

---

## 6. Role matrix

`✓` pass, `✗` fail (finding), `—` correctly not offered.

| Flow | Signed out | Staff | Head | Admin |
|---|---|---|---|---|
| `/dashboard` access | ✓ redirect to `/login` | ✓ | ✓ | ✓ |
| Every API route unauthenticated | ✓ 401 | — | — | — |
| Dashboard figures (period, waiting, not submitted) | — | ✓ | ✓ | ✓ |
| My reports list | — | ✗ F-09 | ✗ F-09 | ✗ F-09 |
| Submit a report | — | ✗ F-01/F-02/F-14 | ✗ F-01/F-02/F-14 | — (server: `ADMIN_CANNOT_AUTHOR` ✓) |
| Report detail (own) | — | ✓ | ✓ | ✗ F-07 |
| Review queue list | — | — (nav hidden ✓) | ✓ | ✓ |
| Review decision | — | — | ✓ honest disabled banner ("Nothing was saved") | ✓ same |
| Open a queued report | — | — | ✓ | ✗ F-07 |
| Members list | — | ✗ (no nav; API 404 ✓, emails hidden ✓) | ✓ (no nav) | ✓ with emails |
| Role change / last-Admin guard | — | ✗ 403 ✓ | ✗ 403 ✓ | ✓ (self-demote 400 ✓) |
| Spaces list / archive | — | — | ✓ read; patch own only ✓ | ✓ |
| My Space page | — | — | ✗ F-10 | — |
| Invite (staff, own space) | — | ✗ 403 ✓ | ✓ | ✓ |
| Invite admin / other space | — | — | ✗ 403 ✓ | ✓ |
| Accept invitation (API) | — | ✓ | ✓ | ✓ |
| Accept invitation from the email link | ✗ F-08 | ✗ F-08 | ✗ F-08 | ✗ F-08 |
| Schedule read | — | ✗ (no nav; API 200 for any member) | same | ✓ |
| Schedule write | — | ✗ 403 ✓ | ✗ 403 ✓ | ✗ F-03 |
| Audit log | — | ✗ F-05 | ✗ F-05 | ✗ F-05 |
| Notifications | — | ✗ F-11 | ✗ F-11 | ✗ F-11 |
| Analytics / My record | — | ✗ F-12 | ✗ F-12 | ✗ F-12/F-07 |
| Search | — | ✗ F-13 | ✗ F-13 | ✗ F-13 |
| Assistant (AI off on starter) | — | — | ✓ disabled | ✓ disabled |
| `/super-admin` | ✗ F-16 | ✗ F-16 | ✗ F-16 | ✗ F-16 |
| Onboarding: workspace → space → invite → dashboard | — | ✓ (POST 201/201/201) | ✓ | ✓ |

---

## 7. Security matrix

| Attack | Route | Expected | Actual | Verdict |
|---|---|---|---|---|
| No token on every route (19 checked) | all | 401 | 401 on all 19 | PASS |
| Staff promotes self | `PATCH /workspaces/1/members/3 {role:"admin"}` | 403 | 403 | PASS |
| Head promotes self or edits an admin | `PATCH …/members/2`, `/1` | 403 | 403 | PASS |
| Admin demotes the last Admin | `PATCH …/members/1 {role:"staff"}` | 4xx | **400** | PASS |
| Admin promotes staff to Head twice | `PATCH …/members/3` | 409 on conflict | 409 then 200 | PASS |
| Cross-workspace read | `GET /workspaces/2` as Admin of 1 | 404 | 404 | PASS |
| Unknown ids | `/workspaces/999`, `/reports/999`, `/spaces/999` | 404, no existence leak | 404 "Not found." | PASS |
| Non-numeric id | `GET /reports/abc` | 400 | 400 | PASS |
| Invitation token replay by the same user | `POST /invitations/accept` ×2 | idempotent | 200 then 200, same membership (by design, `invitation.service.ts:381-399`) | PASS |
| Invitation token reuse by another user | `accept` as a non-invited user | 403/404 | email match enforced in service | PASS (unit tests) |
| Invalid/expired invitation token | `preview`/`accept` with 43 random chars | 404 | 404 | PASS |
| Seats (limit 10) | 5 invites (→9) then 5 (→14) | second batch refused | 201, **422**, then 1 → 201 (→10) | PASS |
| More than 5 invites per request | 6 rows | 400 | 400 | PASS |
| Duplicate submit | `POST /reports/1/submit` twice | 409 | 409 | PASS |
| Refresh reuse inside the 45 s grace window | `POST /auth/refresh` ×2 | allowed by design | 200, 200 (mapped to the successor) | PASS (by design) |
| CORS from an allowed origin | `OPTIONS` with `Origin: http://localhost:3002` | echo origin | `ACAO: http://localhost:3002` | PASS |
| CORS from an evil origin | `Origin: http://evil.example` | no ACAO | no ACAO (credentials header present but unusable without ACAO) | PASS |
| Oversized name | space name 200 chars | 400 | 400 | PASS |
| Wrong type | space name 123 | 400 | 400 | PASS |
| Unknown key | space `{name,extra}` | 400 keyed by field | 400 but keyed `""` | FAIL (F-26, info leak none) |
| Invalid email / role | invitations | 400 | 400 `invitations.0.email`, `invitations.0.role` | PASS |
| Stored XSS in a name | space `name:"<img src=x onerror=alert(1)>"` | escaped on render | stored raw, rendered as literal text, no `img` node, no dialog | PASS on output (raw storage noted) |
| XSS in report rich text | `<script>` + `<img onerror>` in accomplishments | stripped | stripped by `sanitizeReportHtml`, stored `<p>…</p>` only | PASS |
| `dangerouslySetInnerHTML` anywhere | frontend | none | none | PASS |
| Brute force login | `POST /auth/login` ×6 bad | 429 after N | 6× 404, no throttle | FAIL (F-18) |
| Anonymous job dashboard | `GET /queue` | 401 | 200 | FAIL (F-19) |
| Token theft surface | `localStorage` | in memory | access + refresh persisted | FAIL (F-06) |
| Platform console gate | `/super-admin` signed out | redirect/403 | renders | FAIL (F-16) |

---

## 8. Faked screens

| Screen | Fake source (file:line) | Real route it should use | Exists? |
|---|---|---|---|
| `/dashboard/reports` (list) | `report-view.tsx:553` `loadReports(localStorage)` | `GET /reports?workspaceId` | yes |
| `/dashboard/reports/new` (draft, save, submit, period) | `submit-report.tsx:294,510,550` + `lib/reports.ts:379` | `GET /reporting-periods/current`, `PATCH /reports/draft`, `POST /reports/:id/submit` | yes (3 unused client wrappers) |
| `/dashboard/reports/[id]` (edit, delete, comment, task) | `report-view.tsx:95-179`, `lib/discussion.ts` | `PATCH /reports/:id`, `DELETE /reports/:id`, comments, tasks | reports yes; comments/tasks no |
| `/dashboard/review` (decision, bulk) | `review-queue.tsx:160` `decide()` | `POST /reports/:id/review` | **no route exists** (UI is honest: banner + "Nothing was saved") |
| `/dashboard/notifications` | `notifications-screen.tsx:8` `SAMPLE_NOTIFICATIONS` | `GET /notifications`, `/unread-count`, `read-all` | yes |
| Notification bell | `notification-bell.tsx:5,20` | `GET /notifications/unread-count` | yes |
| `/dashboard/analytics` | `analytics-screen.tsx:6-7` `CO_LEAGUE_ROSTER`, `SAMPLE_REPORTS` | analytics endpoints | no |
| `/dashboard/my-record` | same component, `scope="me"` | `GET /reports?workspaceId` | yes (could be computed) |
| `/dashboard/search` | `search-panel.tsx:9-10` + `lib/search.ts` | `GET /search` | no |
| `/dashboard/tasks` | `task-board.tsx:18-25`, `lib/tasks.ts` localStorage | tasks endpoints | no |
| `/dashboard/settings` (schedule, AI, exports) | `settings-screen.tsx:239` `write("schedule.change")` | `PUT /schedule`, workspace update | yes for schedule |
| `/dashboard/settings/audit` | `settings-screen.tsx:372-378` `readAudit(localStorage)` | `GET /workspaces/:id/audit` | no |
| `/dashboard/account/notifications` | local component state | `PATCH /user/preferences` | no |
| Home "Tasks" column | `home-screen.tsx:99-111` `reportlee.tasks` | tasks endpoints | no |
| Space page "Audit" | `space-screen.tsx:170` `recordAudit(localStorage)` | audit read | no |
| `/super-admin` + `/super-admin/workspaces` | `console-list.tsx:5-7` `WORKSPACES`, `SAMPLE_REPORTS`, `SPACES` | platform endpoints | no |

---

## 9. Recommended fix order

Each row is an OpenSpec-sized change. **Gate 4 (fresh context) required** for anything touching roles,
guards, tokens or the schema.

| Order | Change | Contents | Gate 4 |
|---|---|---|---|
| 1 | `submit-report-live` | F-01, F-02, F-14: use `currentPeriod` + `draft` + `saveDraft` + `submit`; delete the local `submitReport`; real save/error states. Also F-20 (KPI rejection) so the first real write does not silently lose rows | yes (data writes) |
| 2 | `review-access-parity` | F-07: one scope rule for `listForReview` and `relation`; add a test that every listed row is readable by the same caller | yes (permissions) |
| 3 | `invite-accept-page` | F-08, F-15, F-37: `/invite/[token]` page, OTP resend for an unverified account, token in the path reviewed | yes (tokens, auth) |
| 4 | `my-reports-live` | F-09, plus F-34 | no (read-only) |
| 5 | `settings-live` | F-03, F-22, F-24: schedule read/write, preferences route | yes (writes) |
| 6 | `audit-and-notifications` | F-05, F-11, F-25, F-38: audit read endpoint + screen, notification **writes** on the five events, then the read + bell | yes (schema) |
| 7 | `comments-and-tasks-backend` | F-04, F-27, F-29: comments + tasks tables and routes | yes (schema) |
| 8 | `review-decisions` | the missing decision route; then remove the honest banner | yes (permissions, schema) |
| 9 | `analytics-and-search` | F-12, F-13 | no |
| 10 | `platform-console-gate` | F-16: real role or removal | yes (permissions) |
| 11 | `security-hygiene` | F-06, F-18, F-19, F-36 | yes (auth) |
| 12 | `copy-and-polish` | F-17, F-21, F-23, F-26, F-28, F-30, F-31, F-32, F-33, F-35 | no |

---

## 10. Not tested, and UNVERIFIED

- **Screenshots** could not be written to disk: the browser tool refuses paths outside its configured roots.
  All visual evidence above is the accessibility-tree snapshot text plus network logs, which is enough to
  quote the exact strings but not for pixel/layout review.
- **Layout at 390/900/1024 and 200% zoom**: not exercised. Not tested.
- **Production build in a browser**: only `npm run build` (EXIT=0). The duplicate requests and the stray
  "Sign in" toast were seen in dev only; that they disappear in a production build is UNVERIFIED.
- **Assistant answers**: the workspace is on `starter` (`aiFeatures:false`) and the model call needs
  `DEEPSEEK_API_KEY`. Only the gate was tested (403 from `POST /assistant/ask`, disabled UI). Model output,
  streaming and prompt-injection behaviour are UNVERIFIED.
- **Uploads**: `POST /upload/presigned` answered 400 for my folder name; the real allowlist values were not
  enumerated, and no frontend code calls upload. UNVERIFIED end to end.
- **Email delivery**: dev writes an HTML preview instead of sending (by design after the Phase 0 revert).
  SMTP/SES/Resend transports are covered by unit tests only.
- **Daily invite limit**: not reached live (seats capped first). Covered by `tests/invite-limit.test.ts`.
- **50-space cap**: not reached (6 spaces). UNVERIFIED live.
- **Expired JWT / expired refresh** beyond the 45 s grace: not waited out. UNVERIFIED live.
- **`npm test` against the fresh test DB**: the 32 files are unit tests and passed in 231 s; the two
  migration tests read `app_test`, which I created to match `.env.test`. A test-DB-specific integration run
  was not attempted.
- **The 4-space limit named in the brief does not exist in the code** (`MAX_SPACES = 50`). Whether 4 is a
  product rule is UNVERIFIED: there is no product doc.
- **Rate limiting, audit reads, review decisions** have no implementation to test.

---

## 11. Test data left behind

Created in the dev DB (`localhost:5435/reportlee`):

- Users: 5 (`dev-admin`, `dev-member`, `audit-head`, `audit-staff2`, `audit-newbie`); `audit-staff@example.com`
  is an unverified leftover from the dead-end test.
- Workspaces: 2 — "Audit Workspace" (`audit-ws`: 3 members, 7 spaces incl. one named
  `<img src=x onerror=alert(1)>`, 1 report, 10 invitations) and "Nina Labs" (`nina-labs`: 1 space,
  1 invitation).
- Rows: memberships 4, spaces 7, reports 1 (+1 revision, events), `audit_logs` 26, `invitations` 10,
  `notifications` 0, `user_sessions` rows, Redis refresh ids.
- Browser `localStorage` on `localhost:3002`: 1 local audit entry, 1 local draft, preference and theme
  keys, and the persisted access/refresh tokens (F-06).
- Test file uploads: none (presign rejected).
- Local artifacts: `.audit/` (walk logs, `tokens.json`, scripts), `frontend/docs/audit/` (this report),
  `%TEMP%/email-preview-*.html` (rendered emails with OTPs).
- Still running when the audit ended: the backend dev server on `:5010` and `next dev -p 3002`. Stop them
  when done reviewing.

Wipe everything (local dev only; the first command drops the schema):

```bash
cd backend
NODE_ENV=development npm run migrate:rebuild   # DROP SCHEMA public CASCADE on localhost:5435
npm run seed:dev                               # only dev-admin@ and dev-member@ remain
rm -rf ../.audit
docker compose -f docker-compose.dev.yml --profile test down   # removes the tmpfs test DB
RESET_FRONTEND_BROWSER_STORAGE=1   # or clear localStorage/sessionStorage for localhost:3002
```
