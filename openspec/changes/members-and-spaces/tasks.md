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

- [ ] 2.1 `src/data/members.ts`: delete `CO_LEAGUE_ROSTER`, `SPACES`, `INVITATIONS` and
  `SAMPLE_NOW`. Keep the types and `INVITATION_DAYS`.
- [x] 2.2 `src/lib/people.ts` and `src/lib/spaces.ts`: no change unless a type moved.

## 3. Members (FE)

- [ ] 3.1 `people-screens.tsx`: load the roster and the invitations into two `ApiResult`s, with
  loading, empty and failed states and a retry on each.
- [ ] 3.2 Invite sends `POST`, then re-reads the invitations.
- [ ] 3.3 Revoke sends `DELETE`, then re-reads.
- [ ] 3.4 A role change, a Space move and a deactivation each send `PATCH`, then re-read the roster.
- [ ] 3.5 Every write disables its own control while pending and shows the API's message on failure.

## 4. Spaces (FE)

- [ ] 4.1 `people-screens.tsx`: load the Spaces list with the same three states.
- [ ] 4.2 Creating a Space sends `POST`; archiving sends `PATCH { archived: true }`; both re-read.
- [ ] 4.3 `space-screen.tsx`: read the Space and its roster from the two lists; an unknown id shows
  a not-found message.
- [ ] 4.4 `setup-banner.tsx`: `setupState` is fed the API's counts.

## 5. Validation

- [ ] 5.1 `npm test`, `npx tsc --noEmit`, `npx biome check <touched files>`.
- [ ] 5.2 `rg "CO_LEAGUE_ROSTER|INVITATIONS|SAMPLE_NOW" src/components src/lib` finds nothing.
- [ ] 5.3 Browser pass as an Admin: roster, invite, revoke, create Space, archive Space, Space page.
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
