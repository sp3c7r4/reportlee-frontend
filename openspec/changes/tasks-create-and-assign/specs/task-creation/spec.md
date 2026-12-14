## ADDED Requirements

### Requirement: Anyone in a Workspace can create a task for themselves

A Member MUST be able to create a task assigned to themselves from the Tasks page, with no Report.

#### Scenario: Self assigned

- **WHEN** a Member chooses Self assigned, enters a title, a due date and a priority, and submits
- **THEN** a task is created with the Member as both the assignee and the assigner
- **AND** the two pickers are not shown

### Requirement: A task can record who assigned it to whom

A Member MUST be able to create a task between two people only when they are one of the two.

#### Scenario: I assign someone

- **WHEN** a Member picks themselves as Assigned by and another Member as Assigned to
- **THEN** the task is created and the assignee is notified

#### Scenario: Someone assigned me

- **WHEN** a Member picks another Member as Assigned by and themselves as Assigned to
- **THEN** the task is created and the assigner is told it was recorded

#### Scenario: Neither party

- **WHEN** a Member tries to create a task where they are neither the assigner nor the assignee
- **THEN** the server refuses with 403

### Requirement: The pickers only offer valid people

The Assigned by and Assigned to pickers MUST list only active Members, and the server MUST apply the same rule.

#### Scenario: Assigned to excludes the assigner

- **WHEN** a person is chosen in Assigned by
- **THEN** Assigned to lists every active Member of the Workspace except that person

#### Scenario: Server checks the same rule

- **WHEN** a request names the same person as assigner and assignee in the two-person mode, or a person outside the Workspace, or an inactive Member
- **THEN** the server refuses with 400 and a field message

### Requirement: Every board view reads the server

The Tasks board MUST show only tasks held by the server, in every view including Everyone.

#### Scenario: Everyone view

- **WHEN** an Admin opens Everyone
- **THEN** the columns show the Workspace's real tasks, and an empty column says so

#### Scenario: Nothing is invented

- **WHEN** the Workspace has no tasks
- **THEN** no sample rows appear and the board shows an empty state with the New task button
