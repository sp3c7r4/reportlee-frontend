## Purpose

A comment is a sentence on a Report; a follow-up task is work a review produced. Both belong to
the Workspace and both are kept in a browser today.

## ADDED Requirements

### Requirement: A comment is the server's

Posting a comment MUST create it on the server against the Report and its author. The screen MUST
render a comment as text, never as HTML.

#### Scenario: Posting a comment

- **WHEN** a person who may read the Report posts a comment
- **THEN** it is stored with its author and time and appears after a re-read

#### Scenario: A comment on a Report the person may not read

- **WHEN** they post to one they may not read
- **THEN** the server answers 404 and nothing is stored

#### Scenario: A comment containing markup

- **WHEN** a body contains HTML
- **THEN** it is shown as text and never interpreted

### Requirement: A task is stored, not remembered by a browser

Creating, completing and reopening a task MUST go to the server. A task MUST belong to a
Membership and a Workspace.

#### Scenario: Creating a task

- **WHEN** a reviewer creates a follow-up task with an owner and a due date
- **THEN** it is stored and the board shows it after a re-read

#### Scenario: Completing a task

- **WHEN** the owner marks it done
- **THEN** the server records the time and the board stops listing it as open

#### Scenario: A task in another Workspace

- **WHEN** a person tries to complete one
- **THEN** the server answers 404, the same answer as for a task that does not exist
