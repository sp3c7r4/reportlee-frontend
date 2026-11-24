# Finish every screen

## Why

Every remaining screen in `reportlee-frontend-new` still draws one of four kinds of fiction:
a sample array from `src/data/`, a write to `localStorage` presented as a server action, a
button that answers "done" while nothing happened, or an invented count. The backend now has
14 mounted routers covering auth, members, spaces, invitations, reports, periods, schedules,
memberships, notifications, uploads, the user's sessions and the account, but the screens ask
only some of them. This change closes the gap: no screen reads a sample record, and a control
either does what it says or is not drawn.

## What changes

- **Reports, finished:** the submit form and the past-period label (the two tasks left in
  `reports-live`), then `src/data/reports.ts` loses `SAMPLE_NOW`, `SAMPLE_PERIOD`, `COLLEAGUES`
  and `SAMPLE_REPORTS`, and only its types remain.
- **Members, finished:** the Head pass and the two write flows that have not been clicked, then
  `src/data/members.ts` loses `CO_LEAGUE_ROSTER`, `SPACES`, `INVITATIONS` and `SAMPLE_NOW`.
- **Review decisions** (new backend): approve, request changes, reopen, with the reason stored as
  a comment. The Review queue's buttons are inert today.
- **Comments and follow-up tasks** (new backend): `src/components/reports/report-discussion.tsx`
  and `task-board.tsx` keep their data in `localStorage`; `src/data/tasks.ts` goes.
- **Notifications:** the bell and the screen read `src/data/notifications.ts`; the four routes
  already exist.
- **Search:** a Workspace search over reports, people and Spaces (new backend).
- **Analytics:** the four figures a Workspace can answer from what the server already stores
  (new read), replacing `src/components/analytics/analytics-screen.tsx`'s samples.
- **Audit and events:** `src/lib/audit.ts` writes an audit trail into `localStorage`; the server
  records its own and cannot be read by a person yet.
- **Settings:** the Workspace settings screen writes nothing.
- **The Super Admin console:** reads `WORKSPACES` from `src/data/viewer.ts`; the platform admin
  routes and the `user` module exist but there is no list of Workspaces.
- **AI drafting:** `src/components/assistant/assistant-screen.tsx` is entirely sample. Its prompt,
  model call and guardrails live in the backend, so this is the one part that needs a provider
  decision from you before any code.

## Capabilities

`reports`, `members-and-spaces`, `signed-in-frame`, `search`, `notifications`, `tasks`,
`comments`, `analytics`, `audit`, `workspace-settings`, `platform-admin`, `assistant`.

## Impact

- Frontend: `src/data/` shrinks to types plus `landing.ts`; five new `src/lib/` modules; roughly
  twenty components repointed to loading, ready, empty and failed states.
- Backend: five new routers or endpoints (decisions, comments, tasks, search, analytics, platform
  workspaces, assistant), all additive, plus a `periodLabel` on the report DTO.
- Data: no migration for decisions and comments in the first pass (a decision is a comment row and
  an event), and one additive migration each for comments, follow-up tasks and an audit read index
  if the first pass shows they are needed. Any migration stops for your approval.
- Dependencies: none, except the AI provider, which is a paid service and stops for your approval.
