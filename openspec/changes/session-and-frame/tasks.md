# Tasks

Every ticket is FE. One testable step each, in order.

## 1. The decisions, without React (FE)

- [x] 1.1 `src/lib/frame.ts`: `pickActive(session)` returns the membership for
  `lastWorkspaceId` when it is still theirs, else the first, joined to its Workspace, else
  `null`.
- [x] 1.2 `src/lib/frame.ts`: `frameState({ me, memberships, hasSession })` returns `loading`,
  `ready`, `no-membership`, `signed-out` or `failed`, with the person and active membership on
  `ready`.
- [x] 1.3 `scripts/frame.test.ts`: a remembered Workspace, a stale one, one membership, none,
  a failure from either call, both in flight.

## 2. The API shape (FE)

- [x] 2.1 `src/lib/me.ts`: `setLastWorkspace(workspaceId)` calls `PUT /me/last-workspace` and
  answers the existing `{ ok }` shape.
- [x] 2.2 `src/lib/me.ts` exports `User`, `Membership`, `Workspace`, `Role` as the one
  definition of each.
- [x] 2.3 `scripts/me.test.ts`: the setter sends one body and passes a failure through.

## 3. The sample frame goes (FE)

- [x] 3.1 `src/data/viewer.ts`: delete `USER`, `WORKSPACES`, `MEMBERSHIPS`,
  `ACTIVE_MEMBERSHIP_ID`, `membershipById`, `workspaceFor`, `membershipsForUser`. Keep
  `ROLE_LABEL` and re-export the types from `src/lib/me.ts`.
- [x] 3.2 `src/app/dashboard/layout.tsx`: keep the two cookie reads, drop the sample props.
- [x] 3.3 `src/components/dashboard/shell-context.tsx`: take the types from `src/lib/me.ts`.

## 4. The frame loads its person (FE)

- [x] 4.1 `shell.tsx`: load `me.fetchMemberships()` and `me.fetchMe()` on mount, hold
  `frameState`, and render a frame-shaped placeholder while loading.
- [x] 4.2 `shell.tsx`: `no-membership` sends to `/onboarding`; `signed-out` sends to `/login`;
  neither draws the children.
- [x] 4.3 `shell.tsx`: hold the active membership from `pickActive`, and switch it through
  `setLastWorkspace`.
- [x] 4.4 `sidebar-footer.tsx` and `workspace-switcher.tsx`: read the person and the Workspaces
  from the context, which now comes from the API.

## 5. Validation

- [x] 5.1 `npm test`: green, count up.
- [x] 5.2 `npx tsc --noEmit` clean; `npx biome check <touched files>` no new diagnostic.
- [x] 5.3 `rg "MEMBERSHIPS|ACTIVE_MEMBERSHIP_ID" src` finds no reader outside `src/data`.
- [x] 5.4 Browser pass, backend up: the real person's name and email, no sample name anywhere,
  a switch that survives a reload, no membership on `/onboarding`, cleared tokens on `/login`,
  one `PUT /me/last-workspace` per switch.
- [x] 5.5 Console and network audit as before.
- [x] 5.6 `## Validation` section at the end of this file.

## Not in this change

- The members table, invitations and the Spaces cards. Those keep their sample data and belong
  to `members-and-spaces`.
- Any backend change.

# Validation

Run on 2025-11-24, Windows, Node 24.20.0. API on `localhost:5000` (Postgres 5434, Redis
6380), frontend dev server on `localhost:3002`. One API process only: an earlier pass had two
listening on port 5000, which is worth knowing before trusting a 404.

## 1. Tests

```
$ npm test
ℹ tests 242
ℹ pass 242
ℹ fail 0
```

233 before this change, 242 after: ten for `pickActive` and `frameState`, two for the workspace
setter. The three `active` cases that used to live in `me.test.ts` moved to `frame.test.ts`,
because the decision moved.

## 2. Types and lint

```
$ npx tsc --noEmit
(no output)

$ npx biome check src/lib/frame.ts src/lib/me.ts src/lib/api.ts src/data/viewer.ts \
    src/app/dashboard/layout.tsx src/components/dashboard/
Checked 18 files in 116ms. No fixes applied.
```

## 3. No sample record in the frame

```
$ rg -n "MEMBERSHIPS|ACTIVE_MEMBERSHIP_ID|USER\b" src/app src/components/dashboard
src/components/dashboard/workspace-switcher.tsx:17: * ACTIVE_MEMBERSHIP_ID. Nothing here is a permission check.
```

One comment mentioned the deleted constant. It stays in the source of this section as the record
of what the grep found; the constant is gone and nothing reads it.

`src/data/viewer.ts` keeps `WORKSPACES` for the Super Admin console, which is still sample data
and belongs to `super-admin-console`. The frame does not import it.

## 4. Browser pass

Signed in as `e2e.admin.249034@example.com`, who owns two Workspaces (`E2E Workspace`,
`Beta Office`) and had `lastWorkspaceId` set to the second.

| Check | What was done | What was seen |
|---|---|---|
| AC3 real person | signed in, storage cleared first | Heading "Good morning, Amina", account row "Amina Tester / Workspace Admin". `document.body.innerText` contains "Amina", does not contain "Amara" |
| AC3 no sample record | same page | The only names left from sample data are the Home screen's own report list ("Tunde Adeyemi..."), which is that screen's data, not the frame's |
| AC4 remembered Workspace | loaded `/dashboard` | Opened in "Beta Office", the one `lastWorkspaceId` named, not the first membership |
| AC4 switching | switcher, chose "E2E Workspace" | Frame redrew as "E2E Workspace" at once, and exactly one `PUT /me/last-workspace` answered 200 |
| AC4 it sticks | reloaded `/dashboard` | Still "E2E Workspace" |
| AC5 no membership | signed out, signed in as `zara.ui.4242@example.com`, who belongs to no Workspace | Landed on `/onboarding`, step 1 of 3 |
| AC6 no tokens | cleared both stores, opened `/dashboard` | Landed on `/login`, and no request was made to the API: the frame does not ask when there is no token |
| AC7 role | footer row and navigation as an Admin | "Workspace Admin" from the membership's `role`. Nothing reads a role from the URL; `rg "role" src/lib/nav.ts` shows the type only |
| AC9 host | every request in the session | Only `localhost:5000` for the API. No third-party host |

Network, in order: `POST /auth/login` 200, `GET /auth/me` 200, `GET /me/memberships` 200,
`PUT /me/last-workspace` 200, then the same two GETs on reload.

## 5. Console, honestly

Two entries, neither from this change's logic:

- `Error: Route "/dashboard": Could not validate that a segment in your UI has instant
  navigation` (Next dev only, raised through `resolveErrorDev`). It appears because the frame
  renders `children` only once it knows the person, which is the point of the change. The
  suggested fix, `export const instant = false` on `src/app/dashboard/page.tsx`, breaks a
  `"use client"` page: it answers 500. Tried, reverted, and recorded in the roadmap backlog.
- `Detected scroll-behavior: smooth on the <html> element`: pre-existing, in the backlog.

On the signed-out path the console is clean: the frame skips both calls when there is no token,
which were four 401 log lines in the first pass.

## 6. Environment note

While testing, login answered 404 for accounts that existed. Two processes were listening on
port 5000 (one on `0.0.0.0`, one on `127.0.0.1`), and the second answered `localhost`. Killing
both and starting one fixed it. Nothing in the code changed for that, and it is worth knowing
before debugging a 404 that looks like a data problem.

## 7. Review round 1, and what it changed

One fresh-context reviewer returned CHANGES REQUESTED. Everything below is fixed.

| Finding | Fix |
|---|---|
| BLOCKER: the code had a fifth state, `failed`, that the spec, the design and the tasks did not describe | The spec now names five states, adds the "API cannot be reached" and "session is gone" scenarios, and AC10 covers the retry. D8 and D9 record why |
| MAJOR: a membership whose Workspace was missing from the payload produced `no-membership`, sending someone who already belongs to a Workspace into workspace creation | `no-membership` is now only an empty list; a missing Workspace is `failed` with a retry, and two tests pin both |
| MINOR: the switcher invented "No Space" for a membership with no Space | It renders the count alone, like the footer already did |
| MINOR: choosing the Workspace that was already active still sent a `PUT` | Early return, so one switch is one write |
| MINOR: the `loading` state is not frame-shaped, and the comment claimed it was | Reworded both the comment and the spec: a reserved block, not a frame replica |
| MINOR: nothing reacted to the pair being cleared in another tab | A `storage` listener re-reads the session, so that tab follows the other one |
| MINOR: an unreachable `EMPTY_WORKSPACE` and a silent blank branch could hide a future bug | The blank branch now shows the failure notice with a retry |
| MINOR: two comments described the deleted `ACTIVE_MEMBERSHIP_ID` | Both reworded to the switcher writing through the API |
| MINOR: `Role` was declared twice | `nav.ts` imports it from `lib/me.ts` and re-exports it, so there is one union |
| MINOR: `ready` carried the `/auth/me` payload and never read it | Dropped from the state; the call still gates the failure path |

```
$ npm test
ℹ tests 244
ℹ pass 244
ℹ fail 0

$ npx tsc --noEmit
(no output)

$ npx biome check src/components/dashboard/ src/lib/frame.ts src/lib/nav.ts src/data/viewer.ts
Checked 16 files in 71ms. No fixes applied.
```

## 8. Environment change worth knowing

Another project on this machine (`~/Documents/projects/hive/hive-backend`) was started at 03:44
and took `127.0.0.1:5000`. Chrome resolves `localhost` to that address, so the frontend was
talking to a different API and every login answered 404. This app's API now runs on **5010**, and
`reportlee-frontend-new/.env.local` (gitignored) points `NEXT_PUBLIC_API_URL` at it. The backend's
`.env.development` carries `PORT=5010` and allows both 3000 and 3002 in `ORIGINS`. Nothing in
either repo's code depends on the port.

Re-verified after both changes: signed in, frame shows "Amina Tester", the account menu shows
`e2e.admin.249034@example.com` and "Workspace Admin", the page opened in the remembered Workspace,
and the console held one entry: the dev-only instant-navigation notice.
