# platform-operators

## Purpose

Who holds the platform role, how it is granted and revoked, and the audit trail of everything an operator does.

## ADDED Requirements

### Requirement: Operators are listed, granted and revoked by platform admins

A platform admin MUST be able to list operators, grant the platform role to an existing account by email, and revoke it. Granting
MUST NOT create an account.

#### Scenario: Grant

- **WHEN** an operator grants the role to an existing account by email
- **THEN** the answer is 200, the person is listed, and an audit line names who granted whom

#### Scenario: Unknown email

- **WHEN** no account has that email
- **THEN** the answer is 404 "No account with that email" and nothing changes

#### Scenario: Granting twice

- **WHEN** the person already holds the role
- **THEN** the answer is 200 and no second row or audit line is written

### Requirement: The last operator cannot be removed

Revoking MUST be refused when it would leave no platform admin, and an operator MUST NOT revoke themselves while they are the
only one. Two simultaneous revokes MUST NOT both succeed.

#### Scenario: Last one

- **WHEN** the only operator revokes themselves
- **THEN** the answer is 409 "At least one operator must remain" and nothing changes

#### Scenario: Race

- **WHEN** two operators revoke each other at the same moment
- **THEN** exactly one succeeds and one operator remains

### Requirement: A platform audit log

Every operator sign-in, failed sign-in, sign-out, grant, revoke, and blog action MUST write one line to `platform_audit_logs`
with the actor (or the attempted email, hashed), the action, the target, the time and the IP. It MUST NOT hold passwords, codes
or tokens. Operators MUST be able to read it, newest first, with paging, and MUST NOT be able to edit or delete a line.

#### Scenario: Reading

- **WHEN** an operator opens the audit view
- **THEN** lines show newest first, 50 per page, with the action, actor and time

#### Scenario: No edit

- **WHEN** any route tries to update or delete an audit line
- **THEN** no such route exists and no code path updates or deletes a line
