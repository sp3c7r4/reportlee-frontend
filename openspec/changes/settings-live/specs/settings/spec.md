# Settings capability

## Purpose

The Admin's Workspace schedule and each person's notification preferences.

## ADDED Requirements

### Requirement: Saving the schedule writes to the server

The screen MUST show Saved only after the server answered 200.

#### Scenario: Admin saves

- **WHEN** an Admin changes cadence or time and presses Save schedule
- **THEN** the screen calls the server and shows the server's effective date after a 200

#### Scenario: Refused

- **WHEN** the server answers 400 or 403
- **THEN** the screen shows the message and keeps the unsaved values

### Requirement: Preferences persist

Notification preferences MUST be stored against the signed-in user.

#### Scenario: Toggle and reload

- **WHEN** a person turns Decisions off and reloads
- **THEN** it is still off
