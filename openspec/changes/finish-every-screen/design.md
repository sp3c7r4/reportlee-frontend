# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Four capabilities, not twelve modules: `decisions`, `collaboration`, `discovery`, `insights` | A capability is a behaviour a person can name. Tasks and comments share one screen and one permission rule; search and the bell share one scope rule; analytics, settings and the console share "read what the server already stores" |
| D2 | A decision is an event plus a `comment` row of kind `decision`, not a new table | The Report already stores `events` and `comments`. A third table would let the decided state and its reason disagree |
| D3 | Comments and follow-up tasks are new tables, additive, with `workspace_id` and a soft delete | They outlive a Report's edit window and are queried by Workspace, so they need their own rows and their own index |
| D4 | Search is `ILIKE` over Report sections, people and Spaces, capped at 20 rows per kind | It answers a name or a phrase in a Workspace of tens of people. A `tsvector` index is the upgrade if a Workspace ever holds thousands of Reports |
| D5 | Insights reads four counts the server computes in one query per figure, not a stored summary | A summary table drifts the moment a Report is edited. The rows are there |
| D6 | The console gets `GET /platform/workspaces`, guarded by the platform admin flag in the token | The `user` module already knows a platform admin; the console is the only reader |
| D7 | The Assistant stays out of this change | It needs a provider, a key and money, which is a stop for approval. Everything else here needs none |
| D8 | Every screen keeps the four states: loading, ready, empty, failed | The project rule. A failure is never drawn as an empty list |

## Backend

Six additions, all additive.

| Method | Path | Guards | Request | Response |
|---|---|---|---|---|
| POST | `/api/v1/reports/:id/decisions` | `validateToken`, `requireCaller`, params, `ReportAccess` as reviewer, role not staff, not own Report | `{ decision: "approve" \| "reject" \| "reopen", reason?: string }` (reason required for reject and reopen) | `ReportDto` |
| GET | `/api/v1/reports/:id/comments` | `validateToken`, `requireCaller`, params, `ReportAccess` as reader | none | `CommentDto[]` |
| POST | `/api/v1/reports/:id/comments` | as above, plus a body limit of 2,000 characters | `{ body: string }` | `CommentDto` |
| GET, POST, PATCH | `/api/v1/workspaces/:wsId/tasks` and `/tasks/:taskId` | `validateToken`, `requireCaller`, params, `requireMembership`, then ownership: an owner or an Admin | `{ title, ownerMembershipId?, dueAt? }`, `{ done?: boolean }` | `TaskDto` |
| GET | `/api/v1/workspaces/:wsId/search?q=` | `validateToken`, `requireCaller`, params, `requireMembership`, scope from role | none | `{ reports: [], people: [], spaces: [] }` |
| GET | `/api/v1/workspaces/:wsId/insights?periodId=` | as search | none | `{ people, expected, submitted, onTime, late, pending, approved, rejected, missing, bySpace: [] }` |
| GET | `/api/v1/platform/workspaces` | `validateToken`, `requireCaller`, platform admin | none | `{ workspaces: [] }` |

Errors: 400 for a bad body or an empty reason, 401 for a dead token, 403 for a role that may not
decide or a console caller, 404 for a Report, task or Workspace the caller may not see. Messages
come from each module's `.message.ts`.

Also additive: `periodLabel` on `ReportDraftDto` and `ReportDto`, closing task 4.2a of
`reports-live`, and none of the existing fields change.

## Data

Three additive migrations, each hand-written and idempotent, each numbered after the highest file.

1. `00XX_report_comments.sql`: `report_comments (id, report_id, author_membership_id, body, kind,
   created_at, deleted_at)` with `(report_id, created_at)` and a check that `kind` is
   `comment | decision`.
2. `00XX_tasks.sql`: `tasks (id, workspace_id, owner_membership_id, report_id nullable, title,
   due_at, done_at, created_at, updated_at, deleted_at)` with `(workspace_id, done_at)` and
   `(owner_membership_id, done_at)`.
3. `00XX_audit_read.sql`: an index on `audit_logs (workspace_id, created_at)` for the audit screen.

No enum value is added, so nothing needs the `ADD VALUE` transaction split. Every migration here
stops for your approval before it runs.

## Frontend

- New `src/lib/decisions.ts`, `src/lib/collaboration.ts`, `src/lib/discovery.ts`,
  `src/lib/insights.ts`, each `createX(client)` plus a singleton, each with a `scripts/<name>.test.ts`.
- Screens repointed, each with loading, ready, empty and failed: Review, Report page's discussion
  and timeline, Task board, Search overlay, Notifications bell and screen, Analytics, Workspace
  settings, the Super Admin console, Home's task card.
- `src/data/` ends with types only: `reports.ts`, `members.ts`, `tasks.ts` and `notifications.ts`
  keep their exported types and lose every record. `viewer.ts` loses `WORKSPACES`.
- Types that change: `ReviewRow` and `HomeReport` gain nothing; `Task` loses `sample` fields if any;
  `periodLabel()` in `src/data/reports.ts` is deleted in favour of the DTO field.

## Rejected

- **A decision table.** It duplicates the event and the comment.
- **Computing insights in the browser from the review list.** It is the same list narrowed by role,
  but the figures are the Admin's answer and must not depend on which rows a screen happened to
  load.
- **A search service.** A query with a cap answers this Workspace size.
- **Shipping the Assistant with a stubbed model.** A fake answer in an AI box is the worst kind of
  mock: it looks like thinking.

## Order of work

1. `periodLabel` on the report DTO (backend, additive) and the two `reports-live` leftovers.
2. Decisions: migration, route, service, tests, then the Review buttons.
3. Comments and tasks: migration, routes, tests, then the discussion and the board.
4. Search and notifications: routes, tests, then the overlay and the bell.
5. Insights: route, tests, then Analytics.
6. Settings and the console: existing routes where possible, `GET /platform/workspaces` where not.
7. Delete every record from `src/data/`, then the validation pass.

## Acceptance checks

- **AC1** `rg "from \"@/data/(reports|members|tasks|notifications|viewer)\"" src/components src/app`
  returns only type imports, and `rg "SAMPLE_" src` returns nothing.
- **AC2** Approve, request changes and reopen each change the stored row, and each is refused for
  Staff, for an own Report, and for another Space's Report, with a test per case.
- **AC3** Request changes with no reason is a 400 with a field error.
- **AC4** A comment is stored with its author and time; a comment on a Report the caller may not
  read is 404; markup in a body renders as text.
- **AC5** A task created, completed and reopened survives a reload, and a task in another Workspace
  is 404.
- **AC6** A Staff member's search never returns another person's Report text, proved by test.
- **AC7** The bell's count comes from the server; marking all read re-reads as zero; a failed count
  draws no number.
- **AC8** Insights figures equal the rows stored for the period, and an empty period says so in
  words.
- **AC9** A Workspace Admin gets 403 on every console route, and the console list comes from the
  server.
- **AC10** Every repointed screen draws loading, ready, empty and failed, walked in the browser with
  the API stopped for the failed case.
- **AC11** `npm test`, `npx tsc --noEmit`, `npx biome check` on touched files, and
  `openspec validate finish-every-screen --strict` all pass, pasted into `tasks.md`.
