## Why

The Members, Spaces and Space pages draw a fixed sample roster: `CO_LEAGUE_ROSTER`, `SPACES` and
`INVITATIONS` from `src/data/members.ts`. Every rule on those screens is real and tested (who may
invite whom, seats, guards with reasons), but the names are not, and no action reaches the server.
Inviting someone changes a React array, so a person who believes they invited a colleague has
invited nobody.

This change gives those screens the API they were drawn against. The rules stay where they are;
what changes is where the rows come from and where the writes go.

## What Changes

- Add `src/lib/members.ts`: members, invitations and Spaces as the API shapes them, with the four
  calls the screens need.
- The Members screen loads `GET /workspaces/:wsId/members` and `GET /workspaces/:wsId/invitations`,
  and creates and revokes invitations through the API.
- The Spaces cards load `GET /workspaces/:wsId/spaces`, and create and update through the API.
- The Space page loads its roster and its stats from the same two calls.
- A failed load shows its message with a retry; an empty list says so in words; a pending action
  disables its control. No screen keeps a local array as if it were the truth.
- `src/data/members.ts` keeps its types and the pure helpers, and loses its records.
- No backend change. No new dependency.

## Capabilities

### New Capabilities

- `members-and-spaces`: the roster, invitations, the Spaces list and one Space, read and written
  through the API.

### Modified Capabilities

None. `people.ts` and `spaces.ts` keep every rule they hold today.

## Impact

- New: `src/lib/members.ts`, `scripts/members.test.ts`.
- Touched: `src/components/people/people-screens.tsx`, `space-screen.tsx`,
  `src/components/dashboard/setup-banner.tsx`, `src/data/members.ts`.
- Untouched: `src/lib/people.ts`, `src/lib/spaces.ts` (the rules), the backend.
