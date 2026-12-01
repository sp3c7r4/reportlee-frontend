# security capability

## ADDED Requirements

### Requirement: Sign-in and password reset do not reveal whether an email has an account

The server MUST answer a request about an email that has no account in the same way as one about an email that has one, in status and in shape.

#### Scenario: Password sign-in

- **WHEN** a password sign-in names an email with no account
- **THEN** the answer is 401 "Invalid email or password", identical to a wrong password for a real account

#### Scenario: Code sign-in

- **WHEN** a code sign-in names an email with no account
- **THEN** the answer is 200 with a message and a token, like a real account

#### Scenario: Forgot password

- **WHEN** forgot-password names an email with no account
- **THEN** the answer is 200 with an access token, and that token opens nothing

#### Scenario: Throttling

- **WHEN** an email with no account fails a password sign-in five times
- **THEN** the sixth attempt is 429, as for a real account
