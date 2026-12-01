# Tasks capability

## Purpose

Follow-ups raised from a Report, owned by a Membership.

## ADDED Requirements

### Requirement: Tasks are server records

Tasks MUST be stored on the server and scoped to their Workspace.

#### Scenario: Create from a report

- **WHEN** a reviewer raises a follow-up on a Report
- **THEN** a task row links the Report and the assignee

#### Scenario: Visibility

- **WHEN** a Staff member lists tasks
- **THEN** they see only tasks assigned to them
