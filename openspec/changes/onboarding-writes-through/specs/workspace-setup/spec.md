# workspace-setup

## Purpose

The first run of a new account: turning the answers on `/onboarding` into a real Workspace, its Spaces and its
invitations, so a verified person reaches the dashboard with something to report in.

This delta adds the write-through behaviour to the capability `people-and-setup` introduces in parallel. It does
not restate that change's resumption rules for an existing Workspace.

## ADDED Requirements

### Requirement: Step one creates the Workspace

The first step MUST create the Workspace on the server before the flow advances. A successful answer MUST leave
the person a member of the new Workspace with the Admin role, because the server creates the membership in the same
transaction. A refused answer MUST keep the entered name and address on screen and show the server's message; the
step MUST NOT advance.

#### Scenario: A name and an address that are free

- **WHEN** a verified person submits a Workspace name and an available address
- **THEN** the Workspace exists, the person is its Admin, and the flow moves to the Spaces step

#### Scenario: An address taken by someone else

- **WHEN** the address is already in use
- **THEN** the step stays open with the name and address kept, and names the address as taken

#### Scenario: An address the product reserves

- **WHEN** the address is reserved
- **THEN** the step stays open and names it as reserved

#### Scenario: A signed-in person whose email is not verified

- **WHEN** the server refuses because the email is unverified
- **THEN** the message says the email must be verified and the flow does not advance

### Requirement: The address field checks availability before submit

The address field MUST ask the server whether the address is free while the person types, and MUST show the answer
without blocking entry. The answer MUST NOT replace the server's decision on submit.

#### Scenario: An address that is free

- **WHEN** the person finishes typing an address that is free
- **THEN** the field reports it as available

#### Scenario: An address that is taken

- **WHEN** the person finishes typing an address that is taken
- **THEN** the field reports it as taken and offers no claim that submit will work

### Requirement: The Spaces step creates what it lists

Each filled row on the Spaces step MUST create a Space in the new Workspace. Rows MUST be created one at a time, so
one refusal does not discard the Spaces already created. A refused row MUST name the Space it belongs to and stay in
the table for a retry. A name already in the Workspace MUST be reported as taken.

#### Scenario: Two names that are free

- **WHEN** the person submits two named rows
- **THEN** both Spaces exist and the flow moves to the team step

#### Scenario: One name already used

- **WHEN** one of the names is already a Space in this Workspace
- **THEN** that row is named as taken, the other row stays created, and the step does not advance

#### Scenario: No rows

- **WHEN** the person submits no rows
- **THEN** the step is skippable and the flow advances without creating anything

### Requirement: The team step sends real invitations

Each filled row MUST become an invitation, and the screen MUST say an email will be sent. The flow MUST NOT claim
that nothing is sent. Refused rows MUST be reported per row, with the server's message, and MUST stay in the table.
An invitation for a role that is not Admin MUST name a Space, because the server refuses one without it; the
first-run flow MUST name the first Space the Workspace has, and MUST say what is missing when the Workspace has none.

#### Scenario: One pending invitation

- **WHEN** the person submits one email and a role
- **THEN** an invitation exists for that address and an invitation email is queued

#### Scenario: A Staff invitation with no Space in the Workspace

- **WHEN** the Spaces step was skipped and the person invites Staff
- **THEN** the screen says a Space is needed and no invitation is created

#### Scenario: A row the server refuses

- **WHEN** the server refuses the row, for example because the address is already a member
- **THEN** the rows are kept, the message names the refusal, and no navigation happens

#### Scenario: Skipping the step

- **WHEN** the person skips the team step
- **THEN** no invitation is created and the flow advances

### Requirement: Setup resumes instead of starting again

A person who already administers a Workspace MUST NOT be offered the first step again, and entering the flow MUST
NOT create a second Workspace. Which Workspace that is MUST be decided by the membership named in `lastWorkspaceId`
and only when that membership carries the Admin role. A person whose membership there is Staff or Head MUST be
offered the first step and MUST NOT be handed that Workspace to set up.

#### Scenario: A person who finished step one and left

- **WHEN** the person returns to `/onboarding` and their last Workspace membership is Admin
- **THEN** the flow opens on the Spaces step for that Workspace

#### Scenario: A person invited into someone else's Workspace

- **WHEN** the only membership the person holds is Staff or Head
- **THEN** the flow opens on the first step and no Workspace id is taken from that membership

#### Scenario: A person whose last Workspace is not theirs to set up

- **WHEN** `lastWorkspaceId` names a Workspace where the person is Staff or Head
- **THEN** the flow opens on the first step rather than the Spaces step

#### Scenario: A person who already reached the dashboard

- **WHEN** an Admin member with Spaces and invitations opens `/onboarding`
- **THEN** the flow does not create another Workspace

### Requirement: The server decides, the screen reports

Every call MUST be refused or allowed by the server on its own: creating a Workspace needs a verified signed-in
person, creating a Space needs membership of that Workspace, and inviting needs the role the invitation rules
allow. The screen MUST NOT treat a hidden control as a permission, and MUST NOT read a role from the address.

#### Scenario: A refused call

- **WHEN** the server answers with a refusal
- **THEN** the screen shows the server's message and does not advance

## API contract (consumed, not changed)

| Call | Method and path | Body | Success `data` | Errors |
|---|---|---|---|---|
| Address check | `GET /api/v1/workspaces/slug-available?slug=` | none | `{ available: boolean, reason?: "invalid" \| "reserved" \| "taken" }` | 401, 400 |
| Create Workspace | `POST /api/v1/workspaces` | `{ name, slug, timeZone? }` | `{ workspace: Workspace, membership: Membership }` | 401, 400, 409 |
| Create Space | `POST /api/v1/workspaces/:wsId/spaces` | `{ name }` | `SpaceSummary` | 401, 403, 404, 409, 422 |
| Invite | `POST /api/v1/workspaces/:wsId/invitations` | `{ invitations: [{ email, role, spaceId? }] }` | `Array<Invitation & { inviteUrl: string }>` | 401, 403, 404, 409, 422 |

Guards: `jwt.validateToken` on every call. Space and invitation calls add `requireCaller`, `requireMembership`, and
the invitation call adds the invitation role rules. Creating a Workspace requires a verified email, checked in the
service against the user row.
