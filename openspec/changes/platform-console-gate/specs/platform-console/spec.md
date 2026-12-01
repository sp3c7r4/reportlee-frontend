# Platform console capability

## Purpose

Staff-only tooling for the platform operators.

## ADDED Requirements

### Requirement: The console is not reachable without a platform role

No platform role exists, so the console MUST NOT be reachable.

#### Scenario: Signed out

- **WHEN** a signed-out visitor opens `/super-admin`
- **THEN** the answer is the standard 404 page

#### Scenario: Any signed-in role

- **WHEN** Staff, Head or Admin opens `/super-admin`
- **THEN** the answer is the standard 404 page and no workspace names are rendered
