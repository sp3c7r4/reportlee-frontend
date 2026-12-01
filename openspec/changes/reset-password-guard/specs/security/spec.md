# security capability

## ADDED Requirements

### Requirement: A password is reset only after the emailed code was verified

The server MUST set a new password only for the session issued after the emailed code was verified, and MUST spend that session.

#### Scenario: An ordinary session

- **WHEN** a signed-in session that did not come from the forgot-password flow calls reset-password
- **THEN** the answer is 403 and the password is unchanged

#### Scenario: Before the code

- **WHEN** the session issued before the code was entered calls reset-password
- **THEN** the answer is 403, not a server error, and the password is unchanged

#### Scenario: After the code

- **WHEN** the session issued after the code was verified calls reset-password with a valid password
- **THEN** the password changes and the answer is 200

#### Scenario: Reuse

- **WHEN** the same token calls reset-password again
- **THEN** the answer is 401
