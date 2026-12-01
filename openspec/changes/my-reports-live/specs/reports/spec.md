# Reports capability

## ADDED Requirements

### Requirement: My reports come from the server

The My reports screen MUST list the caller's reports from the API.

#### Scenario: A submitted report

- **WHEN** a Staff member with a submitted report opens My reports
- **THEN** the list and tab counts show it

#### Scenario: Empty and failed

- **WHEN** the caller has no reports, or the call fails
- **THEN** the screen shows "No reports yet", or the server message with Try again

### Requirement: The reviewer line is accurate

The detail panel MUST NOT name the viewer as their own reviewer.

#### Scenario: A Head reads their own report

- **WHEN** the viewer is a Head reading their own report
- **THEN** the panel does not say "Your Head of Space"
