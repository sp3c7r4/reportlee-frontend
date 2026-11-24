# Reports capability

## ADDED Requirements

### Requirement: The draft belongs to the caller

The server MUST decide whose draft it is from the token, never from the request body. A request
that names another Membership MUST be ignored rather than honoured.

#### Scenario: Saving a draft

- **WHEN** a signed-in person saves a draft with a period, sections, KPIs, tags and a location
- **THEN** the server stores it against their own Membership and answers with the saved draft
- **AND** the screen shows the server's `updatedAt`, not the browser's clock

#### Scenario: A draft for a period that is not open

- **WHEN** the person saves a draft for a period that has closed
- **THEN** the server refuses with a message the screen shows beside the form, and nothing is stored

### Requirement: Submitting is once per period, and late is a state

A Report MUST be submittable once per Person per Period. A submission after the deadline MUST be
recorded as late rather than refused while the late window is open.

#### Scenario: Submitting on time

- **WHEN** the person submits before the period's deadline
- **THEN** the Report's submission status is `submitted` and its review status is `pending`

#### Scenario: Submitting after the deadline

- **WHEN** the person submits after the deadline but inside the late window
- **THEN** the submission status is `late` and the Report still reaches the reviewer

#### Scenario: Submitting twice

- **WHEN** the person submits a period they already submitted
- **THEN** the server refuses with a message, and the existing Report is unchanged

### Requirement: The review list is scoped by role, on the server

`GET /workspaces/:wsId/reports` MUST return only what the caller may review: everything for a
Workspace Admin, the caller's own Space for a Head, and nothing for Staff. The screen MUST NOT
filter a wider list to hide rows.

#### Scenario: An Admin opens Review

- **WHEN** an Admin asks for the Workspace's Reports
- **THEN** every submitted Report in the Workspace is returned, with its author and Space

#### Scenario: A Head opens Review

- **WHEN** a Head asks for the Workspace's Reports
- **THEN** only the Reports whose author is in the Head's Space are returned

#### Scenario: Staff opens Review

- **WHEN** a Staff member asks for the Workspace's Reports
- **THEN** the answer is an empty list, and no other person's Report is exposed

#### Scenario: A stranger asks

- **WHEN** a caller who is not a member of that Workspace asks
- **THEN** the server answers 404, the same answer it gives for a Workspace that does not exist

### Requirement: A screen says which of the three states it is in

Every list that reads Reports MUST render loading, ready and failed. A failure MUST show the
server's message and a way to retry, and MUST NOT be drawn as an empty list.

#### Scenario: The API is unreachable

- **WHEN** the list call fails
- **THEN** the screen shows the message and `Try again`, and no sample row appears

#### Scenario: There is nothing to review

- **WHEN** the list succeeds and is empty
- **THEN** the screen says so in words, and it is distinguishable from the failure state
