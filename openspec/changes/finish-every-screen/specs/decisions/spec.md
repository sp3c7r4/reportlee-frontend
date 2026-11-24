## Purpose

A decision is a reviewer's answer to a submitted Report: approved, changes requested, or reopened.
It is the one thing a reviewer exists to do, and today the buttons do nothing.

## ADDED Requirements

### Requirement: A decision is recorded by the server

A reviewer MUST be able to approve, request changes on, or reopen a submitted Report. The decision
MUST be recorded with its reason, its reviewer and the time, and MUST NOT be simulated in the
browser.

#### Scenario: Approving a Report

- **WHEN** an Admin approves a Report they may review
- **THEN** the review status becomes `approved`, the decision is recorded against the Report, and
  the queue redraws from a re-read

#### Scenario: Requesting changes with no reason

- **WHEN** the reviewer requests changes with an empty reason
- **THEN** the server refuses with a field error and nothing is recorded

#### Scenario: Deciding on your own Report

- **WHEN** a reviewer decides their own Report
- **THEN** the server answers 403 and the Report is unchanged

#### Scenario: A Staff member decides

- **WHEN** a caller with the staff role posts a decision
- **THEN** the server answers 403 and the Report is unchanged

#### Scenario: A Head reaches another Space

- **WHEN** a Head decides a Report whose author is not in their Space
- **THEN** the server answers 404, the same answer it gives for a Report that does not exist

### Requirement: A decision's reason is a comment

The reason MUST be stored as a comment of kind `decision`, so the discussion and the decision can
never disagree about what was asked.

#### Scenario: Reading a Report that was sent back

- **WHEN** the author opens it
- **THEN** the reason appears in the discussion in the reviewer's words, with the time
