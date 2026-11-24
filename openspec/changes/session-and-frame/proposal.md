## Why

A real session now exists, but the frame ignores it. `dashboard/layout.tsx` reads four sample
records from `src/data/viewer.ts` on the server and hands them to the shell, so a person who
signs in as themselves is greeted as "Amara Okonkwo", in a Workspace called "Kano Programme
Office", with a role nobody granted them. The switcher changes a React variable and forgets it
on reload. There is no state for a verified person who belongs to no Workspace at all.

This change makes the frame read the person the API authenticated, and nothing else. It also
draws the two states the sample data could never have: loading, and signed in with no
membership.

The members table, the Spaces cards and invitations are not in this change. They are their own
capability, and they keep reading sample data until `members-and-spaces`.

## What Changes

- `dashboard/layout.tsx` stops importing sample records. It still reads the theme and sidebar
  cookies on the server, because the first paint depends on them, and passes nothing else.
- The shell loads the session on the client through `src/lib/me.ts`: `GET /auth/me` and
  `GET /me/memberships`, with a loading frame, a failure that sends the person to sign in, and
  no membership sending them to `/onboarding`.
- The Workspace switcher records the choice with `PUT /me/last-workspace`, and the frame opens
  on `lastWorkspaceId`.
- `src/lib/frame.ts` holds the decisions as pure functions: which membership is active, and
  which of the four states the frame is in. No React, no fetch.
- `src/data/viewer.ts` keeps its types and `ROLE_LABEL` and loses its sample people. The types
  are re-exported from `src/lib/me.ts`, so the thirteen files that import them keep compiling.
- No backend change. No new dependency.

## Capabilities

### New Capabilities

- `signed-in-frame`: the person, the memberships, the active Workspace, the switcher, and the
  loading, signed-out and no-membership states.

### Modified Capabilities

None. The sample data other screens read is untouched.

## Impact

- New: `src/lib/frame.ts`, `scripts/frame.test.ts`.
- Touched: `src/app/dashboard/layout.tsx`, `src/components/dashboard/shell.tsx`,
  `shell-context.tsx`, `sidebar-footer.tsx`, `workspace-switcher.tsx`, `src/lib/me.ts`
  (`setLastWorkspace`), `src/data/viewer.ts` (sample records removed, types re-exported).
- Untouched: every screen that renders data, `src/lib/people.ts`, `src/lib/spaces.ts`, all auth
  code, the backend.
