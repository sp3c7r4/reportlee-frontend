# Reports capability

## ADDED Requirements

### Requirement: Whatever the review list shows, the caller can open

The list and the single read MUST use one scope rule. An Admin MUST be able to read every submitted report in their Workspace, the same set their review list shows.

#### Scenario: Admin opens a queued report

- **WHEN** an Admin opens a report that `GET /workspaces/:wsId/reports` listed for them
- **THEN** `GET /reports/:id` answers 200, whether or not the report's Space has a Head

#### Scenario: Reading is not reviewing

- **WHEN** an Admin tries to edit or delete a report they did not write
- **THEN** the server refuses, and the Admin is not made the report's reviewer by being able to read it

#### Scenario: Staff and strangers

- **WHEN** a Staff member who is not the author, or a non-member, reads the report
- **THEN** the answer is 404 and no existence is leaked
