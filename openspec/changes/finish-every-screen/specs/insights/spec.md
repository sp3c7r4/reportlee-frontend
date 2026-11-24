## Purpose

Insights are the figures a Workspace Admin asks for: who reports, who was on time, what is
waiting, and which Spaces are behind. Administration is the settings that change how a Workspace
behaves, and the console the installation's administrator uses.

## ADDED Requirements

### Requirement: Every figure comes from stored rows

A figure MUST be computed on the server from Reports, Memberships and Periods. The screen MUST NOT
total a sample array, and MUST say when a period has no data instead of drawing zero as an answer.

#### Scenario: A Workspace with submissions

- **WHEN** an Admin opens Insights for the open period
- **THEN** the figures match the Reports stored for that period

#### Scenario: A Workspace with none

- **WHEN** nothing has been submitted
- **THEN** the screen says so in words

#### Scenario: A period before the Workspace existed

- **WHEN** the caller asks about one
- **THEN** the screen says there is nothing to show

### Requirement: A setting is saved or refused

Every setting MUST be written through the API, and the screen MUST show the server's answer. A
value the server refuses MUST stay in the field with its message beside it.

#### Scenario: Changing the time zone

- **WHEN** an Admin saves a new zone
- **THEN** it is stored and the frame's dates redraw in that zone

#### Scenario: A zone that is not a zone

- **WHEN** an Admin saves an invalid one
- **THEN** the field error appears beside the field and nothing is stored

#### Scenario: A Head opens the schedule

- **WHEN** a Head reaches it
- **THEN** the values are readable and the save control is not drawn

### Requirement: Only a platform admin reaches the console

Every console route MUST require a platform administrator on the server.

#### Scenario: A platform admin opens the console

- **WHEN** they open it
- **THEN** the Workspaces come from the server with their plan, member count and state

#### Scenario: A Workspace Admin types the address

- **WHEN** they do
- **THEN** the server answers 403 and the screen says the area is not theirs

#### Scenario: Suspending a Workspace

- **WHEN** the platform admin suspends one
- **THEN** the server records it and the list re-reads with the new state
