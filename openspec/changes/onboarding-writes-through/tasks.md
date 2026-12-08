# Tasks: onboarding writes through

Every ticket is FE: this change adds no backend endpoint, no column and no dependency.

## 1. The client

- [x] 1.1 FE: add `src/lib/workspaces.ts` with `createWorkspace(name, slug)` (POST /workspaces, answers
      `{ workspace, membership }`) and `slugAvailable(slug)` (GET /workspaces/slug-available), both following
      `src/lib/members.ts` for shape and `{ ok }` returns. Verify: `npx tsc --noEmit`.
- [x] 1.2 FE: add `scripts/workspaces.test.ts` against a fake client: the created pair comes back, a 409 passes the
      server message through, and `available` plus each `reason` map. Verify: `npm test` fails before 1.1 and
      passes after.

## 2. Step one

- [x] 2.1 FE: on mount, call `me.fetchMemberships()`; hold the workspace id only when `lastWorkspaceId` matches a
      membership whose role is `admin`, and open the flow on `spaces` only in that case; otherwise open on the
      requested step with no id. Verify: an Admin of their last Workspace reloads `/onboarding` and lands on Spaces;
      a Staff invitee lands on step 1 (AC3).
- [x] 2.2 FE: step 1 submits through `createWorkspace`, keeps the returned id, and maps `fieldErrors.slug` to the
      address field, `fieldErrors.name` to the name field, anything else to the form alert. Verify: a taken slug
      keeps the step open with the typed values and the taken message (AC4).
- [x] 2.3 FE: the address field asks `slugAvailable` after typing settles and reports available, taken, reserved or
      invalid without blocking input. Verify: typing a taken slug shows the taken hint; submitting still calls the
      server.

## 3. Spaces and team

- [x] 3.1 FE: step 2 creates each cleaned row with `members.createSpace`, removes rows that succeeded, keeps and
      names the row that failed, and does not advance on failure. Verify: two rows, one a duplicate of an existing
      Space, leaves one created and reports the other (AC5).
- [x] 3.2 FE: step 3 sends each row with `members.inviteMembers`, keeps refused rows with the server's message, and
      advances only when every row landed. Verify: a refused invitation keeps the row and does not navigate (AC6).
- [x] 3.3 FE: the team step's copy says an invitation email will be sent, replacing "Nothing is sent in this
      build". Verify: the rendered step contains no claim that nothing is sent (AC7).
- [x] 3.4 FE: completing the last step, and the skip button, navigate with `router.replace("/dashboard")` only.
      Verify: a completed flow renders the dashboard, not `/onboarding` again, with no extra refresh call (AC1,
      AC8).

## 4. Evidence

- [x] 4.1 FE: manual pass as a new signup: signup, verify, all three steps, dashboard, watching the network log to
      confirm the shell reads `/auth/me` and `/me/memberships` once on that navigation and nothing forces a second
      load (AC1, AC2, AC7, D7).
- [x] 4.2 FE: manual pass on the failure paths: taken slug, taken Space name, a refused invitation, and skip on
      both skippable steps (AC4, AC5, AC6, AC8).
- [x] 4.3 FE: run `npx biome check <touched files>`, `npx tsc --noEmit` and `npm test`; compare against the known
      backlog rather than zero (AC9).
- [x] 4.4 FE: search the touched files for em and en dashes and report the result (AC10).
- [x] 4.5 FE: confirm in `src/modules/space/space.routes.ts` whether a Staff member can create a Space, and record
      the answer for the Gate 4 reviewer. Verify: the guard on `POST /spaces` is named in the report.

## Validation

Run on 2026-11-30 against the local stack only. Chained so the first failure stops it, 16s end to end.

| Step | Result |
|---|---|
| `npx biome check <7 touched files>` | Checked 7 files, no fixes applied, no diagnostics. The untouched `step-indicator.tsx` still reports its own pre-existing format diff. |
| `npx tsc --noEmit` | clean |
| `npm test` | 265 tests, 265 pass, 0 fail, 8.0s |
| `npm run build` | exit 0 in 20s. `/onboarding` builds as dynamic. The tooltip prerender failure in the known debt did not reproduce. |
| `rg -n "[\u2014\u2013]" <touched files>` | none |
| `npx openspec validate onboarding-writes-through --strict` | valid |

Manual pass, in Chrome via DevTools, two accounts: `e2e.writes.1@example.com` (full path) and
`e2e.writes.2@example.com` (skip path).

| Check | What was clicked, what was seen |
|---|---|
| AC1 | Signup, code, step 1 `Writes Through`, step 2 `Engineering` then `Design`, step 3 `teammate@example.com`, `Go to dashboard`. Dashboard rendered with `Good evening, Grace` and `Writes Through`. |
| AC2 | `GET /me/memberships` answers the membership with role `admin` for that Workspace. |
| AC3 | Reloading a bare `/onboarding` redirected to `?step=spaces`; no second Workspace was created. `Back` reaches step 1 and stays there. |
| AC4 | Slug `e2etestorg` (taken) kept the step open with the message `That address is already taken.` and the typed values. |
| AC5 | Second `Engineering` row answered `Engineering is already a Space.` with the row kept; `Design` then succeeded. |
| AC6 | Inviting the caller's own address answered `That person is already in this Workspace or has a pending invitation.` with the row kept and no navigation. The seat limit was not exercised: the Workspace had one seat used of ten. |
| AC7 | The team step reads `We will email each one an invitation.`, and the newest preview file is titled `You are invited`. |
| AC8 | New account, skip Spaces, skip Team: `/dashboard` rendered with `This Workspace still needs a Space. Finish setting up.` |
| D7 | The navigation to `/dashboard` showed the shell's own `GET /auth/me` and `GET /me/memberships` and no further load. `router.refresh()` was not needed. |
| D11 | Found here: the server refuses a Staff invitation with no Space, so the flow now names the Workspace's first Space. Verified by the invitation landing in `Design`. |
| 4.5 | `POST /workspaces/:wsId/spaces` carries `requireWorkspaceRole("admin")`, so a Staff member cannot create a Space. No backend gap. |
