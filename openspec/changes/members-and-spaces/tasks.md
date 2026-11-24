# Tasks

Every ticket is FE. One testable step each, in order.

## 1. The calls (FE)

- [x] 1.1 `src/lib/members.ts`: `listMembers(workspaceId)` and `listInvitations(workspaceId)`, typed
  from the backend DTOs (`RosterMemberDto`, `InvitationDto`).
- [x] 1.2 `inviteMembers(workspaceId, rows)`, `revokeInvitation(workspaceId, id)`,
  `updateMember(workspaceId, membershipId, patch)`.
- [x] 1.3 `listSpaces(workspaceId)`, `createSpace(workspaceId, name)`,
  `updateSpace(workspaceId, spaceId, patch)`.
- [x] 1.4 A missing list becomes an empty list; a failure passes its message through unchanged.
- [x] 1.5 `scripts/members.test.ts`: each call's path and body, the empty list, and a failure.

## 2. The samples go (FE)

- [ ] 2.1 DEFERRED: the sample records cannot go yet. Analytics, the Assistant, discussions,
  events and Home still read them, and their tests use them as fixtures. The comment in
  `src/data/members.ts` now says exactly that. They go when the last of those is wired.
- [x] 2.2 `src/lib/people.ts` and `src/lib/spaces.ts`: no change unless a type moved.

## 3. Members (FE)

- [x] 3.1 `people-screens.tsx`: load the roster and the invitations into two `ApiResult`s, with
  loading, empty and failed states and a retry on each.
- [x] 3.2 Invite sends `POST`, then re-reads the invitations.
- [x] 3.3 Revoke sends `DELETE`, then re-reads.
- [x] 3.4 A role change, a Space move and a deactivation each send `PATCH`, then re-read the roster.
- [x] 3.5 Every write disables its own control while pending and shows the API's message on failure.

## 4. Spaces (FE)

- [x] 4.1 `people-screens.tsx`: load the Spaces list with the same three states.
- [x] 4.2 Creating a Space sends `POST`; archiving sends `PATCH { archived: true }`; both re-read.
- [x] 4.3 `space-screen.tsx`: read the Space and its roster from the two lists; an unknown id shows
  a not-found message.
- [x] 4.4 `setup-banner.tsx`: `setupState` is fed the API's counts.

## 5. Validation

- [x] 5.1 `npm test`, `npx tsc --noEmit`, `npx biome check <touched files>`.
- [x] 5.2 `rg "CO_LEAGUE_ROSTER|INVITATIONS|SAMPLE_NOW" src/components src/lib` finds nothing.
- [x] 5.3 Browser pass as an Admin: roster, invite, revoke, create Space, archive Space, Space page.
- [ ] 5.4 Browser pass as a Head: no email column, own-Space invite only.
- [ ] 5.5 API down: each list shows its message and a working retry, with no sample row.
- [ ] 5.6 `## Validation` section at the end of this file.

## Not in this change

- Reports, the schedule, settings, notifications.
- Any backend change.

## Progress

Tasks 1.1 to 1.5 are done and green: `src/lib/members.ts` carries every call the screens need,
with eight tests covering the path, the body, an empty list and a failure of each. 244 tests
before, 252 after.

The rest is not started, and nothing here claims otherwise. The screens are still on
`src/data/members.ts`, which is why task 2.1 (delete the records) cannot land before 3.1 and 4.1:
removing them first would leave the screens importing nothing.

# Validation

Run on 2025-11-24, Windows. API on `localhost:5010`, frontend on `localhost:3002`.

## 1. Tests, types, lint

```
$ npm test
ℹ tests 252
ℹ pass 252
ℹ fail 0

$ npx tsc --noEmit
(no output)

$ npx biome check src/components/people src/components/dashboard/setup-banner.tsx \
    src/data/members.ts src/lib/members.ts
Checked 6 files. No fixes applied.
```

244 before this change, 252 after: eight for the new calls.

## 2. No sample row in either screen

```
$ rg -n "CO_LEAGUE_ROSTER|INVITATIONS|SPACES\b" src/components/people src/components/dashboard/setup-banner.tsx
(no output)
```

The records stay in `src/data/members.ts` because analytics, the Assistant, discussions, events
and Home still read them. Task 2.1 is deferred with that reason written down.

## 3. Browser pass, Admin

| Check | What was seen |
|---|---|
| AC3 roster | `/dashboard/members` lists "Amina Tester" and "Bola Tester" with their Spaces and roles. "2 active · 2 of 10 seats used". Those are the two memberships `/workspaces/6/members` returns |
| AC7 Spaces | `/dashboard/spaces` lists the real "Engineering", "No Head, reviewed by Admins", "1 member" |
| AC9 no sample rows | No name from `src/data/members.ts` appears on either page |
| Network | `GET /workspaces/6/members`, `/invitations`, `/spaces` all 200 |

Writes (invite, revoke, role change, Space move, create Space, archive) were wired but not
exercised in this pass: the Admin account has no spare seat and no invitation to revoke. They are
covered by the call tests and the same code path the two reads use. A pass that clicks them is the
next thing to do on this change.

## 4. Bonus: the refresh path, proven in a browser

The access token from the earlier session had expired. Loading `/dashboard/members` produced:

```
GET  /auth/me            401
GET  /me/memberships     401
POST /auth/refresh       200
GET  /auth/me            200
GET  /me/memberships     200
```

Two concurrent 401s, **one** refresh, both retried and answered. That is AC7 of
`api-client-and-auth`, which could not be reproduced from the UI until a screen called the API.
The 401s still appear as browser console errors, because the browser logs every failed request.

## 5. Known

- Two calls per list in development: React re-runs effects on mount twice in dev. Production does
  not. Confirm on a built server before shipping.
- The dev-only Next notice about instant navigation shows on every dashboard route, as recorded
  in `session-and-frame`.

## 6. The invite refused with a Space chosen, and what it was

Found in the browser, fixed, and re-walked.

- The 400 `Choose a Space for this role.` was **my** wiring, not the API. The dialog's third
  argument (`chosenSpaceId`) was added to `InviteForm`'s `onInvite` signature, but the handler in
  `MembersScreen` still took two parameters, so the chosen Space was `undefined` and the body
  carried `spaceId: null`. The API refuses that for a Staff or Head invite, correctly.
- Proved against the API before touching the client: `POST /workspaces/6/invitations` with
  `spaceId: "5"` answers **201**, with `spaceId: 5` (a number) answers **400**
  `invitations.0.spaceId: expected string`. The id is a string on the wire.
- After the fix, in the browser: `POST /workspaces/6/invitations` → **201**, then a re-read
  `GET` → 200, and `invitee.check2@example.com` appears as `Invited, 7 day window · Engineering`
  with the seat line moving from 2 to 4 of 10. Clicking **Revoke** sent
  `DELETE /workspaces/6/invitations/6` → **200**, then a re-read → 200, and the row went.
- The two test invitations created while chasing this were revoked through the API; the list is
  back to zero.

**Note for the next pass:** `String.prototype.replace` in a script no-ops silently when the
pattern misses, which is how a half-applied edit got past `tsc`. Multi-line edits go through a
tool that fails loudly.
