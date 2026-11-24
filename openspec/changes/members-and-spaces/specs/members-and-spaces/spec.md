# members-and-spaces

## Purpose

The people in a Workspace and the Spaces they belong to: who is on the roster, who has been
invited, which Spaces exist, and the writes that change any of it.

The rules about who may do what live in `src/lib/people.ts` and `src/lib/spaces.ts` and are
unchanged. This capability is the data: where the rows come from, what a failed call leaves on the
screen, and what the server answers back.

## ADDED Requirements

### Requirement: The roster is the API's roster

The Members screen MUST render `GET /workspaces/:wsId/members`. A sample row MUST NOT be drawn in
any state, including loading.

The email column MUST come from the API's `email`, which only an Admin receives. A missing email
MUST render as blank, not as a guess.

#### Scenario: An Admin opens Members

- **WHEN** an Admin opens `/dashboard/members`
- **THEN** every row is a membership the API returned, with its role, its Space and its email

#### Scenario: A Head opens Members

- **WHEN** a Head opens the same screen
- **THEN** the rows have no email column content, because the API does not send one

### Requirement: Three states on every list

Every list on these screens MUST be in exactly one of: `loading`, `ready`, `failed`. An empty
`ready` list MUST say so in words, and MUST NOT look like a failure.

A `failed` list MUST show the API's message and a Try again control that repeats the same call.

#### Scenario: A slow network

- **WHEN** the roster call has not answered
- **THEN** the screen shows a skeleton in the table's shape, with no sample name in it

#### Scenario: A Workspace with no invitations

- **WHEN** the invitation list comes back empty
- **THEN** the screen says there are no pending invitations, and offers the invite action

#### Scenario: The call fails

- **WHEN** the roster call reports a failure
- **THEN** the message is shown with a Try again control, and no row is drawn

### Requirement: A write is a request, not a state change

Inviting, revoking an invitation, changing a role, moving a Space and archiving a Space MUST each
send their request and MUST re-read the list they changed.

While a write is in flight its control MUST be disabled. On failure the API's message MUST be
shown, and the list MUST NOT change as if the write had succeeded.

#### Scenario: An invitation is created

- **WHEN** an Admin invites a colleague
- **THEN** `POST /workspaces/:wsId/invitations` is sent, and the invitation list is re-read

#### Scenario: An invitation fails

- **WHEN** the API rejects an invitation because the seat limit is reached
- **THEN** the message is shown, and the invitation list does not gain a row

#### Scenario: A Space is archived

- **WHEN** an Admin archives a Space
- **THEN** `PATCH /workspaces/:wsId/spaces/:spaceId` is sent with `archived: true`, and the card
  shows as archived when the list is re-read

### Requirement: The Space page reads the same two lists

The Space page MUST build its view from the Spaces list and the roster, and MUST NOT keep a
separate sample of either.

A Space that is not in the list MUST show a not-found message rather than an empty screen.

#### Scenario: A Space is opened by id

- **WHEN** a person opens `/dashboard/spaces/:id`
- **THEN** the page finds that Space in the API's list, and its members in the roster

#### Scenario: An unknown id

- **WHEN** the id is not in the list
- **THEN** the page says the Space was not found

### Requirement: The client decides nothing about permission

The screens MUST keep rendering the guards from `people.ts` and `spaces.ts`, and MUST treat them
as guidance. A control the rules allow MAY still be refused by the server, and that refusal MUST
be shown like any other failure.

#### Scenario: A guard says yes and the server says no

- **WHEN** a rule allows an action and the API answers 403
- **THEN** the message is shown next to the control, and no state is changed
