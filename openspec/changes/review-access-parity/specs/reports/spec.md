# Reports capability

## ADDED Requirements

### Requirement: Whatever the review list shows, the caller can open

The list and the single read MUST use one scope rule. An Admin's review list MUST contain only reports the Admin can open: those from a Space with no Head, and those written by a Head.

#### Scenario: Admin opens a queued report

- **WHEN** an Admin opens a report that `GET /workspaces/:wsId/reports` listed for them
- **THEN** `GET /reports/:id` answers 200

#### Scenario: A Space that has a Head

- **WHEN** a Staff member of a Space with a Head submits
- **THEN** the report is in that Head's list and not in the Admin's list

#### Scenario: Staff and strangers

- **WHEN** a Staff member who is not the author, or a non-member, reads the report
- **THEN** the answer is 404 and no existence is leaked
