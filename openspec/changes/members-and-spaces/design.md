# Design

## Decisions

| # | Decision | Why | Alternative rejected |
|---|---|---|---|
| D1 | One module, `src/lib/members.ts`, for members, invitations and Spaces | The three lists are read together by one screen and by the Space page; three modules would mean three loading conventions | A module per resource |
| D2 | The screens re-read after a write, rather than patching the row they already hold | The server decides the result: a role change can move a person, an invitation can be de-duplicated, an archive can fail its last-admin check. Patching locally would show a state the server never agreed to | Optimistic local update plus rollback |
| D3 | Each list carries its own `ApiResult` in state | One slow call must not blank a list that has already answered, and each list needs its own retry | A single screen-level loading flag |
| D4 | The guards in `people.ts` and `spaces.ts` keep driving the controls | They explain themselves in words, and that copy is tested. They are guidance: the server repeats every check | Delete the guards and rely on server errors |
| D5 | `src/data/members.ts` keeps its types and `INVITATION_DAYS`, and loses its records | The rule modules and the screens import those types; the records are what this change replaces | Delete the module and rewrite every import |
| D6 | The email column renders blank when the API omits it | Only an Admin is sent emails (P9). A placeholder would invent a fact about a colleague | Render an em dash or a fake address |

## Backend

No change. The endpoints, all already verified end to end:

| Call | Guards | Request | Returns |
|---|---|---|---|
| `GET /workspaces/:wsId/members` | `jwt.validateToken`, `requireCaller`, `requireMembership` (404) | none | `[{ membershipId, name, role, space, spaceId, active, joinedAt, email? }]` |
| `PATCH /workspaces/:wsId/members/:membershipId` | the same, then `requireWorkspaceRole("admin")` | `{ role?, spaceId?, active? }` | the updated member |
| `GET /workspaces/:wsId/invitations` | the same, then role `admin` or `head` | none | `[InvitationDto]` |
| `POST /workspaces/:wsId/invitations` | role `admin` or `head`, then Staff-only for a Head, own Space, seat limit | `{ invitations: [{ email, role, spaceId? }] }` (1 to 5) | `[{ ...InvitationDto, inviteUrl }]` |
| `DELETE /workspaces/:wsId/invitations/:invitationId` | role `admin` or `head` | none | 204 |
| `GET /workspaces/:wsId/spaces` | `jwt.validateToken`, `requireCaller`, `requireMembership` | none | `[{ id, name, headMembershipId, archived, kpiTemplate, memberCount }]` |
| `POST /workspaces/:wsId/spaces` | the same, then the write role | `{ name }` | the Space |
| `PATCH /workspaces/:wsId/spaces/:spaceId` | the same | `{ name?, headMembershipId?, archived?, kpiTemplate? }` | the Space |

Errors: 400 with a field map for a bad body, 403 for a role the route refuses, 404 for a Workspace
the caller is not in, 409 for a duplicate or a limit.

## Data

No database change. No migration.

## Frontend

- `src/lib/members.ts`: `listMembers`, `listInvitations`, `inviteMembers`, `revokeInvitation`,
  `updateMember`, `listSpaces`, `createSpace`, `updateSpace`, and the types matching the DTOs.
- `people-screens.tsx`: three list states, the writes, the retry controls.
- `space-screen.tsx`: reads the two lists instead of the samples.
- `setup-banner.tsx`: `setupState` keeps its shape; its inputs come from the API's counts.

States: loading (a skeleton in the table or card shape), ready, empty (in words), failed (message
and Try again), and per-control pending.

## Rejected alternatives

- **TanStack Query**: a cache and a dependency for five lists that are read on demand.
- **A generic table component**: the three lists have different columns, actions and guards.
- **Keeping the samples behind the API** (load, and fall back to the sample on failure): the
  screen would then show names nobody invited.

## Order of work

1. `src/lib/members.ts` and its test.
2. `src/data/members.ts`: records out, types and constants kept.
3. Members screen: three lists, invite, revoke, retry.
4. Spaces: list, create, archive, the Space page.
5. Setup banner inputs.
6. Browser pass as an Admin and as a Head.

## Acceptance checks

- **AC1** `npm test` passes with new cases for the calls and their failures.
- **AC2** `npx tsc --noEmit` clean, `npx biome check` on the touched files clean.
- **AC3** As an Admin, Members lists the real roster with emails, and every row matches
  `GET /workspaces/1/members`.
- **AC4** Inviting a colleague sends one `POST`, and the invitation appears from the re-read.
- **AC5** Inviting past the seat limit shows the API's message and adds no row.
- **AC6** Revoking an invitation sends one `DELETE` and the row disappears.
- **AC7** Spaces lists the real Spaces; creating one adds a card after the re-read; archiving marks
  it archived.
- **AC8** The Space page shows the roster for that Space, and an unknown id says not found.
- **AC9** With the API down, each list shows its message and a working Try again, and no sample
  row appears anywhere.
- **AC10** `rg "CO_LEAGUE_ROSTER|SPACES\b|INVITATIONS" src/components` finds no reader.
