# Design

## Decisions

| # | Decision | Why | Alternative rejected |
|---|---|---|---|
| D1 | The session is loaded on the client, in the shell, not in the server layout | The tokens live in `localStorage`, which the server cannot read. A server read would need a cookie or a proxy route, and this change does not add one | Move the tokens to an httpOnly cookie (that is a session change, not a frame change) |
| D2 | The layout keeps reading the theme and sidebar cookies | The first paint depends on both, and reading them on the client makes the server and client disagree on colour | Move them into the client with the session |
| D3 | The four states are decided by a pure function in `src/lib/frame.ts` | Every interesting rule here (empty memberships, stale workspace id, failure) is a function of two results, so it is testable with `node --test` and no browser | Test through the rendered component |
| D4 | `src/data/viewer.ts` keeps its types and `ROLE_LABEL`, and loses its records | Thirteen modules import those types. Deleting the module would spread a frame change across the whole app | Delete the module and rewrite every import |
| D5 | The types are re-exported from `src/lib/me.ts`, which is the API's shape | One definition per shape, and the frame stops having a second `Workspace` that can drift from the DTO | Keep two definitions and let them drift |
| D6 | The switcher writes `PUT /me/last-workspace` and does not wait for it | The switch is a local intent; a failed write costs the person their last choice, not the switch they just made. A spinner on a menu item would be worse | Block the switch on the request |
| D7 | A `loading` state draws a reserved block and nothing else | A dashboard that flashes sample content while loading is the bug this change exists to fix | Render children then swap |
| D8 | A failure with the tokens still stored is a fifth state, `failed`, with a retry | Sending a signed-in person to the sign-in screen because the network dropped is a lie, and `signed-out` would make the two indistinguishable | Treat every failure as a sign-out |
| D9 | `no-membership` is only an empty membership list | A membership whose Workspace is missing from the payload is a half answer, not a new account, and sending that person to create a workspace would lose their real one | Treat "no active workspace found" as no membership |

## Backend

No change. The two calls this change uses already exist and are verified:

### `GET /api/v1/auth/me`

- Guards: `jwt.validateToken`.
- Response 200: `data` holds the user row flat, including `id`, `firstName`, `lastName`,
  `email`, `avatarUrl`, `onboarded`, `roles`.
- Errors: 401 when the bearer is missing, invalid or expired.

### `GET /api/v1/me/memberships`

- Guards: `jwt.validateToken`.
- Response 200: `data` holds `{ user, memberships, workspaces, lastWorkspaceId }`, where each
  membership carries `{ id, userId, workspaceId, role, space, spaceId }` and each workspace the
  Workspace DTO.
- Errors: 401 unauthorised.

### `PUT /api/v1/me/last-workspace`

- Guards: `jwt.validateToken`, then an ownership check: the caller must be an active member of
  the Workspace they name, or the answer is 404.
- Request: `{ workspaceId }`.
- Response 200: `{ lastWorkspaceId }`.

## Data

No database change. No migration.

## Frontend

- `src/lib/frame.ts`: `pickActive(session)` and `frameState(results)`, pure.
- `src/lib/me.ts`: `setLastWorkspace(workspaceId)`, and the `User`, `Membership`, `Workspace`
  types that `src/data/viewer.ts` now re-exports.
- `src/components/dashboard/shell.tsx`: loads the session, holds the active membership, renders
  the four states, registers the unauthorized handler.
- `src/components/dashboard/shell-context.tsx`: types only, from `src/lib/me.ts`.
- `src/components/dashboard/workspace-switcher.tsx`: unchanged shape, calls the new setter.
- `src/app/dashboard/layout.tsx`: theme and sidebar cookies only.
- `src/data/viewer.ts`: types and `ROLE_LABEL` only.

States each call handles: loading (reserved placeholder), failure with tokens (message and a
retry), failure without tokens (send to sign in), empty memberships (send to onboarding), a
membership with no Workspace in the payload (failure with a retry), a stale workspace id (fall
back to the first).

## Rejected alternatives

- **Server-side session read through a cookie**: a session change, blocked on the token decision
  already taken (D1 in `api-client-and-auth`).
- **Loading the session in each page instead of the shell**: every screen would repeat the same
  three states, and one of them would get them wrong.
- **Keeping the sample records as a fallback while loading**: that is the wrong name flash this
  change removes.

## Order of work

1. `src/lib/frame.ts` and its test.
2. `src/lib/me.ts`: `setLastWorkspace`, and the type exports.
3. `src/data/viewer.ts`: drop the records, re-export the types.
4. `src/app/dashboard/layout.tsx`: cookies only.
5. `src/components/dashboard/shell.tsx` and the context: the four states, the switcher write.
6. Browser pass as an Admin with one Workspace, an Admin with two, a Staff member, and a person
   with no membership.

## Acceptance checks

- **AC1** `npm test` passes with new cases for `pickActive` and `frameState`, including the
  empty list, the missing Workspace, a failure with and without tokens, and the shared refresh.
- **AC2** `npx tsc --noEmit` clean, `npx biome check` on the touched files clean.
- **AC3** Signed in as `zara.ui.4242@example.com`'s sibling account, the frame shows that
  person's name and email, and no sample name appears anywhere in the frame.
- **AC4** The frame opens in the Workspace `lastWorkspaceId` names, switching it issues exactly
  one `PUT /me/last-workspace` and survives a reload, and choosing the active Workspace sends
  nothing.
- **AC5** A person with no membership lands on `/onboarding`.
- **AC6** With both tokens cleared, a dashboard route lands on `/login`, makes no API request,
  and shows no error page.
- **AC7** The role in the navigation matches the membership's role, and changing a `role` query
  parameter changes nothing.
- **AC8** `rg "MEMBERSHIPS|ACTIVE_MEMBERSHIP_ID" src/app src/components/dashboard` finds no
  reader.
- **AC9** No console error except Next's dev-only instant-navigation notice, which the gating in
  this change causes and which cannot be silenced without breaking the page (see Validation 5),
  and no request to a host other than the API.
- **AC10** A failure with the tokens still present shows a message and a working Try again, and
  the person stays signed in.
