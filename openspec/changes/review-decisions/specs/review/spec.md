# Review capability

## Purpose

How a reviewer approves a report or asks for changes.

## ADDED Requirements

### Requirement: Reviewers decide on submitted reports

Only a reviewer in scope MUST be able to decide, once, on a pending report that is not their own.

#### Scenario: Head approves in their Space

- **WHEN** a Head approves a submitted report from their Space
- **THEN** its review status becomes approved, an event and an audit row are written, and the author is notified

#### Scenario: Request changes needs a comment

- **WHEN** a reviewer requests changes with an empty comment
- **THEN** the server answers 400 with a field error

#### Scenario: Out of scope

- **WHEN** a Head decides on another Space's report, or Staff decide at all
- **THEN** the answer is 404 or 403 and nothing changes

#### Scenario: Own report

- **WHEN** a reviewer decides on their own report
- **THEN** the server refuses

#### Scenario: An Admin who is not the reviewer

- **WHEN** an Admin tries to decide on a report from a Space that has a Head
- **THEN** the server refuses with 403, because reading a report is not reviewing it
