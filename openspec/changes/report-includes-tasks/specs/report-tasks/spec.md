## ADDED Requirements

### Requirement: A submitted report carries the author's tasks for the cycle

Submitting a report MUST store a snapshot of the author's tasks that belong to the report's reporting period.

#### Scenario: Open and finished tasks

- **WHEN** an author submits a report for a cycle
- **THEN** the report stores every task assigned to them in that Workspace that is not Done, and every task they completed during the cycle
- **AND** each entry keeps its title, status, priority, due date and who assigned it, as they were at submission

#### Scenario: No tasks

- **WHEN** the author holds no such task
- **THEN** the report stores an empty list and shows "No tasks this cycle"

### Requirement: The snapshot does not change after submission

Once a report is submitted, its task list MUST NOT change.

#### Scenario: A task moves later

- **WHEN** a task in a submitted report is moved to Done after submission
- **THEN** the submitted report still shows the status it had when submitted

### Requirement: The author sees what will be included

The report form MUST show the tasks that will be included before the author submits.

#### Scenario: Writing a report

- **WHEN** the author opens the report form
- **THEN** the current tasks for the cycle are listed read only, with a note that they are included on submit

#### Scenario: Draft stays unchanged

- **WHEN** the author saves a draft
- **THEN** no snapshot is stored until the report is submitted

### Requirement: Readers see the same list

Anyone who may read a report MUST see the same frozen task list, and no one else.

#### Scenario: Reviewer opens the report

- **WHEN** a reviewer opens a submitted report
- **THEN** the Tasks section shows the frozen list, readable only by those who may read the report
