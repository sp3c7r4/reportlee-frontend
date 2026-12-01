# Reports capability

## ADDED Requirements

### Requirement: Whatever the review list shows, the caller can open

The list and the single read MUST use one scope rule.

#### Scenario: Admin opens a queued report

- **WHEN** an Admin opens a report that `GET /workspaces/:wsId/reports` listed for them
- **THEN** `GET /reports/:id` answers 200

#### Scenario: Staff and strangers

- **WHEN** a Staff member who is not the author, or a non-member, reads the report
- **THEN** the answer is 404 and no existence is leaked
