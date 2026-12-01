# Notifications capability

## Purpose

Tell a person about events that concern them.

## ADDED Requirements

### Requirement: Events notify their recipient

The server MUST write a notification row for the affected person on each listed event.

#### Scenario: Report submitted

- **WHEN** a report is submitted
- **THEN** each reviewer in scope gets a notification row

#### Scenario: Invited, joined, role changed, decided

- **WHEN** one of those events happens
- **THEN** the affected person gets a notification row

### Requirement: The screen and bell show the caller's rows

The screen and the bell MUST read the server.

#### Scenario: None yet

- **WHEN** the caller has no notifications
- **THEN** the screen shows an empty state and the badge is hidden

### Requirement: Responses use the envelope

Every response MUST be `{ timestamp, status, success, data }`.

#### Scenario: List

- **WHEN** `GET /notifications` answers
- **THEN** the body carries the envelope and the paging fields sit inside `data`
