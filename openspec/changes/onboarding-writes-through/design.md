# Design: onboarding writes through

## Context

See `proposal.md` for the motivation. The current state that shapes this design:

- `src/components/onboarding/onboarding-flow.tsx` owns every value in `useState` and never calls the API. Its last
  action is `router.push("/dashboard")`.
- `src/lib/members.ts` already carries `createSpace(wsId, name)` and `inviteMembers(wsId, rows)` against the live
  API, and `src/lib/me.ts` already carries `fetchMemberships()`, which answers `{ user, memberships, workspaces,
  lastWorkspaceId }`.
- Nothing on the frontend creates a Workspace. `POST /workspaces` exists and is tested, but no caller uses it.
- `src/components/dashboard/shell.tsx` sends a `no-membership` frame to `/onboarding`. That gate is the reason a
  new account cannot reach the app, and it needs no change once step 1 writes.
- The backend is complete for all three writes. No endpoint is added, changed or removed.

## Goals / Non-Goals

**Goals**

- A verified signup reaches `/dashboard` with a Workspace, at least one Space and the invitations it asked for.
- Every step's failure is visible where the person can act on it, and the Workspace created at step 1 makes the rest
  resumable.
- Reuse the three existing client calls and the existing DTOs.

**Non-Goals**

- Resuming setup from the dashboard banner, the members and spaces screens, `PATCH /workspace/setup`. Those belong to
  `people-and-setup`.
- Changing any guard, role rule, seat rule or email template.
- Editing a Workspace after creation (name, slug, time zone).

## Decisions

| # | Decision | Why, and what was rejected |
|---|---|---|
| D1 | Consume `POST /workspaces`, `POST /workspaces/:wsId/spaces`, `POST /workspaces/:wsId/invitations` as they are | All three exist, are guarded and are tested. A new `PATCH /workspace/setup` endpoint (the contract `people-and-setup` plans) means backend work for behaviour the current endpoints already give. |
| D2 | The Workspace is created at step 1, when the person presses Continue | It is the only step that cannot be skipped. Creating it early is what makes a later failure resumable: the membership exists, so `/dashboard` renders and the shell's setup banner can point back. Rejected: one batch write at the end, which loses everything if the last call fails, and leaves a person with no membership while the flow is open. |
| D3 | A person who already has a membership starts at the Spaces step only when the membership setup belongs to them | `lastWorkspaceId` names the Workspace they were last in, and `memberships` says which role they hold there. Setup opens on Spaces only when that membership is an Admin one; a person who was only invited to someone else's Workspace as Staff or Head is offered step 1, and never picks up another Workspace's id. Source of truth is `me.fetchMemberships()`, not a cookie and not the address. Rejected: taking `memberships[0]`, which hands a Staff invitee someone else's Workspace id, and remembering the created id in `sessionStorage`, which dies with the tab. |
| D4 | Spaces and invitations are created one call per row | The invitation endpoint takes up to 5 rows in one call, but a partial failure inside it returns nothing, so a person cannot tell which rows landed. One call per row keeps each result attributable. Rejected: a single batched invitation call, which is fewer requests but all-or-nothing to report. |
| D5 | The address field asks `GET /workspaces/slug-available` while typing, debounced, and the answer is advisory | The server owns the decision (unique index, reserved list, 409 on race). The check only saves a round trip on submit. Rejected: blocking submit on the check's answer, which turns a hint into a rule the server must then contradict. |
| D6 | The flow reads server failures from the response envelope and shows its message unchanged | Messages live in the backend's `*.message.ts` and already name the cause ("that address is taken"). Rejected: mapping codes to new frontend copy, which drifts the moment a message changes. Field-level messages attach to the field they name. |
| D7 | After the last step, `router.replace("/dashboard")` and nothing else | `/onboarding` has its own layout, so `DashboardShell` is not mounted while the flow runs. Leaving the flow mounts the shell for the first time, and its `useEffect` calls `load()`, which asks `/auth/me` and `/me/memberships` with no module cache in between. The gate therefore reads the new membership already. Rejected: adding `router.refresh()` (it refetches server components and is not a document load, so it would not change what the gate sees) and `window.location.assign` (a full document load for a state that is already fresh). Verified on the first-signup path in AC1. |
| D8 | The team step's copy drops "Nothing is sent in this build" | The copy is now false: `POST /invitations` queues a real invitation email. |
| D9 | The workspace id lives in component state for the visit and is re-derived on mount from `fetchMemberships` | No new storage, no new cookie. A reload re-derives the same answer from the server. |
| D10 | Overlap with `people-and-setup` is recorded, not resolved | That change's `workspace-setup` delta describes resumption for an existing Workspace against a simulated `GET/PATCH /workspace/setup`. This change does not implement that contract. Both deltas target the same capability, so whoever archives second reconciles the API table. Flagged for the reviewer. |
| D11 | An invitation for a role that is not Admin names the Workspace's first Space | Found while testing: `checkRow` refuses a Staff or Head invitation with no `spaceId` (`SPACE_REQUIRED`), and the team step had no Space to name, so the default row could never be sent. The first-run flow has at most four Spaces and no picker, so the first Space is named and the row still works. Rejected: adding a Space picker to the team step (a new control and a new rule on the first-run surface), and dropping to Admin invitations only (silently changes what the person asked for). |

## Backend

No backend change. The three calls below are consumed as they are. Each row is the contract the frontend mirrors.

**`POST /api/v1/workspaces`**

- Guards: `jwt.validateToken`, `requireCaller`, Zod body. The service then reads the user row: missing, deleted or
  suspended is 401, unverified email is 403 with the code `EMAIL_NOT_VERIFIED`.
- Request: `{ name: string (2..120), slug: string (3..32, pattern, not reserved), timeZone?: IANA name }`.
- 201: `{ workspace: Workspace, membership: Membership }`.
- Errors: 400 field errors, 401, 403 unverified, 409 `SLUG_TAKEN`.
- Side effects in one transaction: Workspace row, Admin Membership for the caller, `workspace.created` audit row,
  caller's `lastWorkspaceId`.
- Exact JSON:
  ```json
  {
    "timestamp": "2026-11-30T15:00:00.000Z",
    "status": 201,
    "success": true,
    "data": {
      "workspace": { "id": "1", "name": "E2E Test Org", "slug": "e2e-test-org", "memberCount": 1, "plan": "starter", "memberLimit": 10, "aiFeatures": false, "timeZone": "UTC", "locationTagging": false, "readOnly": false },
      "membership": { "id": "1", "userId": "1", "workspaceId": "1", "role": "admin", "space": null, "spaceId": null }
    }
  }
  ```

**`GET /api/v1/workspaces/slug-available?slug=`**

- Guards: `jwt.validateToken`, `requireCaller`, Zod query. No membership.
- 200: `{ available: boolean, reason?: "invalid" | "reserved" | "taken" }`.
- Errors: 400 when `slug` is missing, 401.

**`POST /api/v1/workspaces/:wsId/spaces`**

- Guards: `jwt.validateToken`, `requireCaller`, Zod params, `requireMembership` (404 when not a member), `requireWorkspaceRole("admin")` (403), Zod body.
- Checked for Gate 4: `space.routes.ts` applies `requireWorkspaceRole("admin")` to `POST /`, so a Staff member cannot create a Space and there is no backend gap to report.
- Request: `{ name: string (1..80) }`.
- 201: `{ id, name, headMembershipId, archived, kpiTemplate, memberCount }`.
- Errors: 400, 401, 404, 409 `NAME_TAKEN`, 422 `LIMIT_REACHED` (more than 4 Spaces).

**`POST /api/v1/workspaces/:wsId/invitations`**

- Guards: `jwt.validateToken`, `requireCaller`, Zod params, `requireMembership`, the invitation role rules in the
  service (Admin invites any role; a Head invites Staff into their own Space), seat and daily limits.
- Request: `{ invitations: [{ email, role: "staff" | "head" | "admin", spaceId?: string | null }] }`, 1 to 5 rows,
  one row per email. `spaceId` is required for `staff` and `head` and refused for `admin`.
- 201: `Array<{ id, email, role, space, spaceId, sentAt, invitedByMembershipId, expired, inviteUrl }>`.
- Errors: 400 field errors, 401, 403 role rule, 404, 409 duplicate or already a member, 422 seat limit or daily
  limit.
- Side effect: an `INVITATION` email job per row.

## Data

No migration. No column, enum or index changes. Rows written through the existing services:

- `workspace` (name, slug, timeZone, createdBy), `membership` (caller, role `admin`), `space` (name, workspaceId),
  `invitation` (email, role, tokenHash, invitedByMembershipId), `audit_log` (`workspace.created`,
  `invitation.sent`), and the caller's user row (`lastWorkspaceId`).

## Frontend

**Screens and states**

`/onboarding` (existing route, unchanged URL contract `?step=workspace|spaces|team`):

- Mount: `me.fetchMemberships()`.
  - loading: the step panel holds its current skeleton state.
  - failure: the flow still renders, and submitting shows the server's message.
  - the membership named by `lastWorkspaceId` exists and its role is `admin`: open on `spaces` and hold that
    `workspaceId`.
  - otherwise: open on the requested step (default `workspace`), holding no id. This covers a person invited to
    another Workspace as Staff or Head.
- Step 1 submit: `NOT_VERIFIED` guard first as today, then `workspaces.create(name, slug)`.
  - success: keep `workspace.id`, advance to `spaces`.
  - refusal: `fieldErrors.slug` attaches to the address field, `fieldErrors.name` to the name field, anything else
    to the form alert. No advance.
- Step 2 submit: `members.createSpace(workspaceId, name)` per cleaned row.
  - success for all: advance to `team`.
  - refusal on a row: keep the row, show its message beside it, keep the ones that succeeded out of the table, no
    advance.
  - zero rows: advance (the step is skippable).
- Step 3 submit: `members.inviteMembers(workspaceId, rows)` per row.
  - success for all: `router.replace("/dashboard")` then `router.refresh()`.
  - refusal on a row: keep it, show the message, no navigation.
  - skip button: `router.replace("/dashboard")` then `router.refresh()` without inviting.
- Every submit disables its button and shows the existing busy label from `AuthSubmit`.

**Exact calls**

| Where | Call |
|---|---|
| mount | `me.fetchMemberships()` |
| address field | `workspaces.slugAvailable(slug)` |
| step 1 | `workspaces.create(name, slug)` |
| step 2 | `members.createSpace(workspaceId, name)` per row |
| step 3 | `members.inviteMembers(workspaceId, rows)` per row |

**Mirrored types**

- New: `src/lib/workspaces.ts` with
  `type WorkspaceCreated = { workspace: Workspace; membership: Membership }` and
  `type SlugCheck = { available: boolean; reason?: "invalid" | "reserved" | "taken" }`.
- Reused, not redefined: `Workspace` and `Membership` from `src/lib/me.ts`, `SpaceSummaryDto` and `InvitationDto`
  from `src/lib/members.ts`, `NewInvitation` for the invitation rows.
- `src/lib/onboarding.ts` keeps its pure helpers and step table; only the team step's `supporting` copy changes.

**Tests** (`scripts/*.test.ts`, `node --test`, no new dependency)

- `scripts/workspaces.test.ts` against a fake client: a created workspace returns the pair; a 409 carries the
  server message through; the slug check maps `available` and each `reason`.

## Rejected alternatives

- **One `PATCH /workspace/setup` batch endpoint.** Backend work, a new guard surface, and all-or-nothing failure
  reporting, for behaviour three existing endpoints already provide.
- **Keep the local state and post everything at the end.** A failure at the last call leaves a person with no
  membership, no Space and no invitation, and nothing to resume from.
- **Create a default Space automatically.** Hides the step the product asks for and puts a Space the person did not
  name into their Workspace.
- **Auto-join the new Workspace as Admin from the client.** The server creates the membership in the same
  transaction as the Workspace; a client write would be a second, unaudited path.

## Risks

- Two tabs open on `/onboarding` both create a Workspace. Mitigation: the unique slug index refuses the second
  (`409`), and the flow shows the message; a person can only be Admin of both if they chose two addresses.
- A person who administers a Workspace but arrives with no `lastWorkspaceId` (a new device) is offered step 1 and
  can create a second Workspace. Mitigation: the server allows several Workspaces per person by design, and the
  slug index still refuses a duplicate address. Left as is rather than guessing which Workspace they meant.
- `fetchMemberships` failing on mount leaves the flow open on step 1 for someone who already has a Workspace.
  Mitigation: the submit path still refuses the second create with `SLUG_TAKEN`, and step 1 is the only place that
  can produce the duplicate.
- Invitations send real email in development, so the dev preview opens one file per row. Expected in a development
  environment; no production mail is touched.
- The `workspace-setup` capability now has two deltas in flight (D10). Mitigation: the reviewer reconciles the API
  table when the second change archives.
- Every Staff invitation lands in the Workspace's first Space, which is not always the Space the person meant
  (D11). Mitigation: an Admin moves a member from the members screen, which already exists. Open question below.

## Order of work

1. `src/lib/workspaces.ts` plus its test (no UI change yet).
2. Mount: read memberships, pick the Admin membership named by `lastWorkspaceId`, choose the opening step, hold
   its workspace id.
3. Step 1 submit calls create, maps field errors, advances.
4. Address field availability check.
5. Step 2 per-row creation and per-row errors.
6. Step 3 per-row invitations, copy change, hard navigation on completion.
7. Manual pass over the four paths: new signup, resume at spaces, a taken slug, a seat-limit refusal.

## Acceptance checks

- **AC1** A new verified account completes `/onboarding` and lands on `/dashboard` with its Workspace name in the
  heading, one Space, and the invitation rows it entered. The dashboard renders on that first navigation, with no
  second load and no `router.refresh()`.
- **AC2** After step 1 the person is an Admin of the new Workspace (`GET /me/memberships` shows the membership with
  role `admin`).
- **AC3** Re-entering `/onboarding` with an Admin membership for the Workspace in `lastWorkspaceId` opens on
  `spaces` and creates no second Workspace. A person whose only membership there is Staff or Head is offered step 1
  and holds no workspace id.
- **AC4** A taken slug keeps the step open, keeps the typed name and address, and shows the taken message.
- **AC5** A taken Space name is reported against that row only, and the other rows stay created.
- **AC6** A refused invitation shows the server's message, keeps the row, and does not navigate.
- **AC7** The team step says an email will be sent, and an invitation email is queued for each row.
- **AC8** Skipping Spaces and Team still reaches `/dashboard`, with the shell's setup banner naming the missing
  Space.
- **AC9** `npx tsc --noEmit`, `npx biome check <touched files>` and `npm test` pass, with no new diagnostics.
- **AC10** No em dash or en dash in the copy this change touches.

## Open questions

- Whether the team step should name a Space per invitation instead of taking the first one (D11). Answering it
  adds a control, not a new call: the endpoint already takes `spaceId` per row.
- Whether the dashboard's setup banner should link straight to `/onboarding?step=spaces`. It already links there,
  so this change does not touch it.
