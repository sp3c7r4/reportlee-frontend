# Roadmap

The only board. A row is Done only when the gate evidence exists (see `AGENTS.md`). Specs and plans are
OpenSpec changes under `openspec/changes/`; there is no other spec location.

## Done

| Date | Feature | Verified by |
|---|---|---|
| 2026-12-25 | Weekday dropdown, read-only attendance date for staff, record action buttons, Admin time corrections (`schedule-and-attendance-fixes`) | tsc + unit + API tests + Chrome, fresh-context review |
| 2026-10-26 | UI-3a: signed-in frame at `/dashboard`. Role navigation from one nav module, three sample Memberships for one User, in-memory Workspace switching, sidebar with search and person row, top bar with a page-owned action slot, usage card, greyed Assistant, themed portals, drawer | `tsc` + `npm test` 21/21 + build + browser |
| 2026-10-26 | UI-3b: phone tab bar, floating card style. Five destinations per role from the nav module, Menu opening the drawer, one navigation control at every width, 56px targets, Assistant greyed on a plan with AI off | `tsc` + `npm test` 22/22 + build + browser 390/900/1024 |
| 2026-10-26 | UI-6: submit report at `/dashboard/reports/new`. Autosaving draft with a truthful save state, Tiptap sections with lists, KPI rows where a blank is "Not provided", colleagues found by a search action, browser-captured location, attachment limits and a styled picker, the blocked states, one primary action at the end of the page on a phone | `tsc` + `npm test` 38/38 + build + browser 1440/390 as three roles |
| 2026-10-26 | UI-7: My reports and the Report page. Two clocks (first seen and window start), an ordered state table, a private edit copy with Save changes and Resubmit, revisions and an Edited marker, plain-text sections, read-only and locked reasons, Starter 30 day note | `tsc` + `npm test` 54/54 + build + browser 1440/390 as three roles |
| 2026-10-26 | Notification bell: the supplied artwork, two-tone, with a red unread count capped at 99+ and a tested badge rule | `tsc` + `npm test` 58/58 + build + browser |
| 2026-10-26 | Shared records: the `Comment` shape with a decision kind, the audit log, the event stream with one review scope, and the plan gate with one retention rule | `tsc` + `npm test` 76/76 + build + browser |
| 2026-10-26 | People and setup, part 1: the members table with invitations and seats, invite rules per role, the guards with their reasons, the Spaces cards with archive, and the Admin-only setup banner | `tsc` + `npm test` 86/86 + build + browser |
| 2026-10-26 | UI-8 review queue: scoped tabs, decision dialogs with required reasons, bulk approve and the not-submitted list | `tsc` + `npm test` 107/107 + build + browser |
| 2026-10-26 | UI-9 comments and tasks: threads on a Report with a follow-up task, and the board with role views, filters, GSAP drag and drop, and a 14 day Done window | `tsc` + `npm test` 132/132 + build + browser |
| 2026-10-26 | UI-10 to UI-13: Home, notifications with preferences, Ctrl K search and analytics with a table view | `tsc` + `npm test` 166/166 + build + browser |
| 2026-10-26 | UI-14 to UI-16: settings with schedule, AI switch and exports, the Assistant, and the isolated Super Admin console | `tsc` + `npm test` 190/190 + build + browser |
| 2026-10-26 | UI-17 polish: every dashboard route and the console rendered, console clean, 200% zoom without scroll, accessible names present | browser + `tsc` + `npm test` 190/190 + build 33/33 |
| 2026-10-26 | AI drafting: plan and switch gate, no silent overwrite, output treated as text | `tsc` + `npm test` 190/190 + build |
| 2026-10-26 | Status vocabulary (`src/lib/status.ts`) with seven states, tones and per-state icons, plus the theme cookie renamed `reportlee-theme` and scoped to `*.reportlee.app` | `tsc` + `npm test` 15/15 + build + browser |
| 2026-10-26 | Three roles on the landing page: Staff, Head of Space, Workspace Admin, with Admins shown as monitors who never author | `tsc` + build + browser |
| 2026-10-26 | Department renamed to Space in code, copy and file names: `space-step.tsx`, `SPACE_LIMIT`, `?step=spaces` | `tsc` + build + browser |
| 2026-10-26 | Landing copy aligned with the docs: cadence is configurable, not weekly; the privacy, attachment and trial answers now match the ADRs; `Start a Project`, `SSO Ready`, `API Reference` and `Teams on Pro` gone | `tsc` + build + browser |
| 2026-10-26 | Brand switched from Iroyin to Reportlee: wordmark, page titles, copy, footer, workspace URL suffix | `tsc` + build + browser |
| 2026-10-26 | Dashboard removed from the app. `/dashboard` now 404s. Landing, auth and onboarding only | `tsc` + build + browser |
| 2026-10-26 | One test suite wired up (`scripts/auth-flow.test.ts`), `npm test` green, production build passes | `npm test` (5/5) + build |
| 2026-11-24 | `api-client-and-auth`: one HTTP client (bearer, envelope, field errors, one shared refresh on 401), the token store in localStorage, the auth calls on the real API, sign out through the server | `tsc` + `npm test` 233/233 + `openspec validate --strict` + browser (Chrome DevTools) |
| 2026-11-24 | `session-and-frame`: the frame reads the person and the memberships from the API, four loading states, the remembered Workspace and switching it, no sample record left in the frame | `tsc` + `npm test` 242/242 + `openspec validate --strict` + browser |
| earlier | Landing page: hero, features, how it works, pricing, testimonials, FAQ, footer | browser |
| earlier | Auth screens: sign in, OTP, sign up, verify (3 flows), forgot and reset password. Simulated, no backend | browser |
| earlier | Onboarding: Workspace, Spaces, Team steps. Local state only, nothing is saved | browser |
| 2026-12-01 | `overview-and-tables` (uncommitted): one Overview replaces Home and Analytics, recharts charts with table views, My reports and Review as tables, report page and submit page restyled, `periodLabel` on the report DTO (backend commit c2ed5dc). Overview rebuilt as one board with a who-has-reported ledger | `tsc` + `npm test` 320/320 + build + `openspec validate --strict` + browser (Admin, Head, Staff, 390px, light) |
| 2026-12-20 | Operator console and blog: `/admin` sign-in with an emailed code, operators, audit log, blog editor with scheduling and covers, public `/blog` with RSS and sitemap; two fresh review rounds, fixes applied | backend `tsc` + 571 tests + build, frontend `tsc` + `npm test` 360/360 + build, browser as operator |

## In progress

Nothing. Ask before starting the next row.

The backend exists at `../backend` and is verified end to end (396 tests, 50 live HTTP checks).
The remaining work is the wiring changes: `workspace-and-people`, `reports-live`,
`schedule-and-settings`, then the missing backend modules: review, search, audit reads,
analytics, tasks, discussion, AI drafting, super admin.

## Order

Feature by feature, end to end. Each change wires one slice of the frontend to the real API, or
adds the backend module that slice needs. One task at a time, through spec, plan, build,
validate, review, done.

| Phase | Work |
|---|---|
| 1 | UI-1, UI-2, then UI-3a (desktop frame) and UI-3b (phone tab bar) |
| 2 | The API contract, then UI-6 submit, UI-7 report page, UI-8 review, UI-9 comments and tasks |
| 3 | UI-4 setup and invitations, UI-5 members and Spaces |
| 4 | UI-10 home, UI-11 notifications, UI-12 search, UI-13 analytics |
| 5 | UI-14 settings, UI-15 Assistant, UI-16 Super Admin console |
| 6 | UI-17 polish. The backend starts after this. |

The API contract opens phase 2: one definition each for Report, Reporting period, Draft, Comment, Task,
Membership and Workspace, and every screen reads through them, so the backend swap changes the data source
and not the screens. Every spec from here labels its server rules as simulated on sample data: a draft
following a person across devices, one Report per person per period, the edit window and the "seen" lock,
search that never reveals what a person cannot open, and role-scoped analytics.

## Specified, not started

Nothing. Every UI task from UI-1 to UI-17 and the ai-drafting change is built; `openspec validate --all
--strict` passes 11 of 11. The frontend is feature-complete on sample data and the backend is the next repo.

## Specified, not started (client demo batch)

- 2026-12-22: all four BUILT on branches `feat/attendance`, `feat/cloudflare-ai`, `feat/client-batch` (local only, nothing pushed). Still open for each: fresh-context review, browser pass for the batch screens, staging migrations `0009` to `0011`. `0011` not yet applied to the local dev DB, full backend `npm test` not yet run (Docker was down). Not built: delivery by email of summaries and the `summary` switch, a Home card for summaries and check-in, late and missing check-in flags.
- 2026-12-21, from the client email and notes. Each needs your approval for its migration and a fresh-context review:
  - `attendance-checkin`: check in and out with a photo and GPS, review list for Heads and Admins, CSV export. Migration `0009`.
  - `field-reports-and-summaries`: video attachments, photo time and place read on the server, period and month summaries with quoted blockers. Migration `0010`. Adds `exifr`. Needs `cloudflare-ai-provider` for the prose.
  - `materials-and-orders`: materials, suppliers, stock, delivery notes, purchase orders (quantities only, no prices), email and print. Migration `0011`.
  - `cloudflare-ai-provider`: one provider seam, DeepSeek default, Cloudflare Workers AI through `createAI` from `agents`. Spike first. Adds `agents`.
- Not features: the demo date, the two to three month trial and onboarding by department are still to be agreed with the client.

## Specified, not started (local e2e batch)

- 2026-12-08, specified from the local end to end test, all validate with `openspec validate <name> --strict`, none started:
  - `report-attachments-s3`: direct to S3 uploads, guarded downloads, closes the open `/upload/files/:key` routes. Shared by the next three.
  - `tasks-backend`: real follow-ups (needs a migration, stops for approval).
  - `reopen-decision`: reviewer reopens an approved Report.
  - `export-reports`: CSV and JSON export through the worker and S3.
  - `ai-plan-access`: turn the Assistant on by script, limits, honest messages (no billing).
  - `account-profile`: Profile screen, direct avatar upload, last-Admin delete guard (touches auth, stops for approval).
  - `security-hardening`: security headers on API and frontend, 1 MB body limit.
  - `auth-and-review-fixes`: sign out form reset, OTP error text, Timeline names, invite switch account, Overview period, Head picker.

## Backlog (known, not started)

- Attendance corrections: nothing refuses a time that overlaps the person's other shifts, so time can be counted twice. Moving an open shift's check-in more than 3 days back hides its "Check out" button.
- Attendance export: a corrected time carries no mark.
- `PATCH /user/:id/role` can create a platform admin with no email code, audit line or verified-account check, and replaces the target's other roles. Decide: guard it with the operator session (and update `tests/user-role-grant.test.ts`), or at minimum audit it.
- Blog: trailing empty paragraphs are saved; publishing an archived post is allowed; `PATCH` slug conflict has no field-level error from the API.
- Operator console: CSP enforcement for `/admin` and `/blog`, `connect-src` for the storage bucket, and a real cover upload test against a non-production bucket.
- `/upload/files/:key` download and delete routes still do not check ownership.

- Biome backlog: 128 errors and 5 warnings on 2026-10-23. Do not chase zero inside a feature task.
- Three sidebar links 404 until their phase: `/dashboard/tasks`, `/dashboard/review`, `/dashboard/spaces`.
  `/dashboard/reports` and `/dashboard/reports/new` exist; the nav module ships before the screens on purpose.
- The greyed Assistant tab on a phone carries its reason only in the accessible name: there is no room for
  the "AI off" suffix the rail shows, so a sighted user sees a tab that does nothing. Needs a visible marker.
- UI-1 open item: Satoshi passes the tabular-figures check, but the 12 to 14px legibility check in both
  themes has not been run.
- `npm run seed` points at `scripts/gen-seed.mjs`, which does not exist.
- The README is still the unedited `create-next-app` one.
- Landing page marketing claims (organization counts, logos, testimonials, "+38%") are unverified placeholders. See `LAUNCH-REQUIREMENTS.md` item 9.
- `public/brand/` still holds the drawn Iroyin artwork and file names. Only the `<title>` and `<desc>` text was renamed.
- The "80+ organizations" trusted-by band was removed from the landing page on 2026-12-12 (the invented customer names). The stats band still says 1500+: confirm that figure before launch.
- The footer links to `/company`, `/careers`, `/blog`, `/docs`, `/status`, `/privacy`, `/terms` and others, none of which exist. Every one is a 404 today.
- Storage keys still read `iroyin` (`iroyin.auth.flow`, `iroyin-sidebar`) and the package name is still `iroyin`. The token store uses `reportlee.auth.tokens` and the theme cookie is renamed; the flow key is left because renaming it would drop in-flight codes, and the sidebar cookie has no reader today.
- The dashboard is not in the code. `docs/UI.md` and `docs/UI-BUILD-ORDER.md` still describe it as the target design, and say so at the top.
- The onboarding invite step offers Staff and Admin only. A Head of Space needs a Space, so that picker is part of UI-4 and UI-5.
- `AGENTS.md` still describes `SIMULATED_AUTH`, `src/lib/auth-simulator.ts` and a parked backend. All
  three are gone. Needs a doc pass, in its own task, not folded into a feature change.
- `/forgot-password` answers differently for an unknown address ("No account found with this email.")
  than for a known one, which tells an outsider whether an address has an account. The backend decides
  that; a fix belongs in the backend module, not in the form.
- Next.js warns about `scroll-behavior: smooth` on `<html>` during route transitions.
- `/dashboard` logs a dev-only Next error: "Could not validate that a segment in your UI has instant
  navigation". The frame renders its children only after it knows the person, which trips the check.
  The suggested fix (`export const instant = false` on a `"use client"` page) answers 500, so it stays.
- The invitation email links to `/invite/<token>`, which is a 404: the route does not exist. `POST
  /api/v1/invitations/accept` works when called directly, so the page is the missing half. Scheduled right
  after `report-submit-live`.
- The local dev database holds battle-test data that must not be read as product data: users
  `e2e.signup.1`, `e2e.signup.2`, `e2e.writes.1`, `e2e.writes.2`, `preview-check-1` and `teammate@example.com`
  (all `@example.com`), Workspaces `Writes Through` (`e2etestorg`, 5 Spaces, one of them past the new limit),
  `Skip Test` (`skiptest1`), `E2E Test Org` and the older `E2E Test Org` from the console checks, plus report
  1 authored by Teammate One. Rebuilding the local database clears all of it.


## Not v1

### Structure
- Multiple Workspaces per Organization (every record already carries workspace_id)
- Multiple Heads per Space (a single field becomes a list; first decision wins)
- A different Schedule per Space
- Free-form schedule rules ("every second Tuesday")
- Configurable label per Workspace for "Space" (Department, Team, Division, custom)

### People and access
- Guest access for external people
- Domain auto-join, with DNS proof of domain ownership
- SSO and SCIM provisioning
- Microsoft sign-in
- Additional Super Admins

### Reports
- A deliberate "share this Report" feature for collaborators
- Grace windows and blocking after the deadline
- Reminder emails for missing Reports
- Precise versus city-only location
- Permanently erasing a person's data (legal requests)

### AI
- Confirmed actions: the AI proposes, the Admin clicks a confirmation card
- AI for Heads of Space, scoped to their own Space
- Auto-summaries for reviewers
- Sharing an Assistant conversation with other Admins

### Platform
- Self-service Workspace URL rename (old address redirects permanently)
- Dedicated database for large or regulated customers
- Native mobile apps
- Customisable dashboards and widgets (rejected for v1 in favour of fixed, role-based layouts)
