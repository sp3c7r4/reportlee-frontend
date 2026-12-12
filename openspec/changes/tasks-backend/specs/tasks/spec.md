# Tasks capability

## Purpose

A follow-up that a reviewer assigns to a person after reading their Report, tracked until the person marks it done.

## ADDED Requirements

### Requirement: A reviewer raises a task from a Report

A Head of the Report's Space or a Workspace Admin MUST be able to create a task on a Report they can read, with a title, an
assignee, a due date and a priority.

#### Scenario: Raising a task

- **WHEN** a Head posts a task with title "Add the figures", the Report's author as assignee, due 2026-12-15 and priority High
- **THEN** the server stores it as To do with the Head as assigner, answers 201 with the task, and notifies the assignee

#### Scenario: The assignee is outside the caller's scope

- **WHEN** a Head names a person who is not in the Report's Space and not an Admin
- **THEN** the answer is 400 on `assigneeMembershipId`

#### Scenario: A due date in the past

- **WHEN** the due date is before today in the Workspace timezone
- **THEN** the answer is 400 on `dueAt`

#### Scenario: Staff cannot raise a task

- **WHEN** a Staff member posts a task, on their own Report or another
- **THEN** the answer is 403

#### Scenario: A Report the caller cannot read

- **WHEN** a Head of another Space posts a task on it
- **THEN** the answer is 404

#### Scenario: A bad body

- **WHEN** the title is empty or over 140 characters, or the priority is not low, medium, high or critical
- **THEN** the answer is 400 with a message on the field

### Requirement: People see only the tasks they are part of

A task MUST be visible to its assignee, its assigner, the Head of the Space it belongs to, and Workspace Admins.

#### Scenario: My tasks

- **WHEN** a person lists with `view=mine`
- **THEN** they get the tasks assigned to them, sorted by priority and then due date

#### Scenario: Assigned by me

- **WHEN** a Head lists with `view=by`
- **THEN** they get the tasks they assigned

#### Scenario: My Space

- **WHEN** a Head lists with `view=space`
- **THEN** they get every task whose Report belongs to their Space

#### Scenario: Everyone

- **WHEN** an Admin lists with `view=all`
- **THEN** they get every task in the Workspace, and Staff or Heads asking for `all` get 403

#### Scenario: Someone else's task by id

- **WHEN** a person who is not part of the task reads or changes it
- **THEN** the answer is 404

### Requirement: A task moves through To do, Doing and Done

The assignee, the assigner and Admins MUST be able to move a task, and Done MUST carry a completion note.

#### Scenario: Starting

- **WHEN** the assignee moves To do to Doing
- **THEN** the status changes and the assigner is not notified

#### Scenario: Completing

- **WHEN** the assignee moves a task to Done with a note of 1 to 1000 characters
- **THEN** the task stores the note and the time, and the assigner is notified

#### Scenario: Done without a note

- **WHEN** the note is empty
- **THEN** the answer is 400 on `completionNote`

#### Scenario: Reopening

- **WHEN** the assigner or an Admin moves Done back to To do
- **THEN** the note and time are cleared, and the assignee is notified

#### Scenario: Staff who is not the assignee

- **WHEN** another Staff member tries to move it
- **THEN** the answer is 404

### Requirement: A task can be withdrawn

The assigner or an Admin MUST be able to delete a task that is not Done, and the deletion MUST be soft.

#### Scenario: Deleting

- **WHEN** the assigner deletes a To do task
- **THEN** the answer is 200 and the task is no longer listed, and an audit line records it

#### Scenario: A Done task

- **WHEN** the assigner deletes a Done task
- **THEN** the answer is 409 with a message that finished tasks are kept

### Requirement: The screens read the server

The board, the Overview and the Report page MUST show only what the server returned, and MUST say so when it is empty or
failing.

#### Scenario: Empty

- **WHEN** a person has no tasks
- **THEN** each column says "Nothing here." and the page does not mention this device

#### Scenario: A failed move

- **WHEN** a move is refused or the network fails
- **THEN** the card returns to its column and a message says what happened

#### Scenario: Old device-only tasks

- **WHEN** a browser still holds tasks from the old local store
- **THEN** they are discarded without being sent, and nothing from them appears
