## Why

`/onboarding` collects a Workspace name, a slug, Spaces and invitees, keeps them in component state, and
then calls `router.push("/dashboard")`. Nothing is written, so the shell reads no membership, sends the person
straight back to `/onboarding`, and no verified signup can reach a single dashboard screen. The endpoints that
do this work already exist and are tested: the flow is the only missing piece.

## What Changes

- Step 1 creates the Workspace with `POST /workspaces` before the flow advances, and keeps the returned id.
- Step 2 creates each named Space with `POST /workspaces/:wsId/spaces`.
- Step 3 sends invitations with `POST /workspaces/:wsId/invitations`, and its copy stops claiming nothing is sent.
- The slug field checks availability against `GET /workspaces/slug-available`; the server still decides on submit.
- Entering `/onboarding` with an existing membership resumes at the Spaces step and never creates a second Workspace.
- Each step reports the server's message in place, and a failure at step 2 or 3 leaves the Workspace created and
  the flow resumable.
- No new dependency. No backend change. No migration.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-setup`: the first-run steps become writes against the live API, and setup counts as started once the
  Workspace exists.

## Impact

- New: `src/lib/workspaces.ts`, `scripts/workspaces.test.ts`.
- Touched: `src/components/onboarding/onboarding-flow.tsx`, `src/components/onboarding/workspace-step.tsx`,
  `src/components/onboarding/invite-step.tsx`, `src/lib/onboarding.ts` (copy and the existing step table only).
- Reused as is: `members.createSpace`, `members.inviteMembers`, `me.fetchMemberships` in `src/lib/members.ts` and
  `src/lib/me.ts`.
- Relationship to `people-and-setup`: that change plans a simulated `GET/PATCH /api/v1/workspace/setup` for resuming
  setup of an existing Workspace. This change does not use that contract; it calls the three endpoints that exist.
  The overlap is recorded in `design.md` (D8) and is not resolved here.
