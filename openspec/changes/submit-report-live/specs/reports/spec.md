# Reports capability

## ADDED Requirements

### Requirement: The screen reports only what the server confirmed

The submit screen MUST NOT say a Report was saved or submitted unless the server confirmed it.

#### Scenario: Submitting on time

- **WHEN** a Staff member fills the form and presses Submit report
- **THEN** the screen saves the draft, submits it, and only then shows "Submitted"
- **AND** the Report appears in the reviewer's queue

#### Scenario: The server refuses

- **WHEN** the save or submit call fails
- **THEN** the screen shows the server's message beside the form and keeps what was typed

### Requirement: The form offers only the Space template KPIs

The form MUST NOT let a person add, rename or remove a KPI row, because the server keeps the Space template and ignores other names.

#### Scenario: KPI rows

- **WHEN** the form opens for a Space with a KPI template
- **THEN** it shows one row per template KPI with a read-only name, and no Add KPI or Remove control

### Requirement: The form shows the server's period and save state

The form MUST take its period from the server and show the true save state.

#### Scenario: Open period

- **WHEN** the form opens
- **THEN** its header shows the label and due date from `GET /reporting-periods/current`

#### Scenario: Autosave state

- **WHEN** a draft save is in flight, done, or failed
- **THEN** the label reads Saving, Saved with the server's `updatedAt`, or the failure message
