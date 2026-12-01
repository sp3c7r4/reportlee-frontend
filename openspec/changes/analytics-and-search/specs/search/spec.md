# Search capability

## Purpose

Find reports the caller is allowed to read.

## ADDED Requirements

### Requirement: Search reads the server

Search MUST query the server and return only reports the caller can read.

#### Scenario: Query in the URL

- **WHEN** `/dashboard/search?q=audit` loads
- **THEN** it searches for "audit" and shows only reports the caller can read

#### Scenario: No results or failure

- **WHEN** nothing matches or the call fails
- **THEN** the screen shows an empty state, or the message with Try again
