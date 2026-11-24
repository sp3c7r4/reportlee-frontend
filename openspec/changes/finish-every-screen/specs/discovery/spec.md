## Purpose

Search answers "where is it" across what a person may already read, and the bell tells them what
happened while they were away.

## ADDED Requirements

### Requirement: Search returns only what the caller may read

The scope MUST be decided on the server from the caller's Membership and role. A Staff member
MUST NOT receive another person's Report text.

#### Scenario: An Admin searches a name

- **WHEN** an Admin types a colleague's name
- **THEN** the person appears, with the Reports they may review

#### Scenario: A Staff member searches a colleague's phrase

- **WHEN** a Staff member searches for a phrase from another person's Report
- **THEN** that Report does not appear, and their own does

#### Scenario: An empty box

- **WHEN** the box is empty
- **THEN** no request is made and the screen asks for something to search

### Requirement: The bell reads the server

The unread count and the list MUST come from `GET /notifications` and
`GET /notifications/unread-count`. Marking read MUST be a request followed by a re-read, never a
local decrement.

#### Scenario: Unread notifications

- **WHEN** the person has unread notifications
- **THEN** the bell shows the count the server reports

#### Scenario: Mark all read

- **WHEN** the person chooses it
- **THEN** the request succeeds and the count re-reads as zero

#### Scenario: The count cannot be read

- **WHEN** the call fails
- **THEN** the bell shows no number rather than a zero, and the screen shows the message
