# platform-admin-sign-in

## Purpose

Lets Reportlee staff sign in to the operator area at `/admin/login`, and tells everyone else nothing.

## ADDED Requirements

### Requirement: A separate sign-in for platform admins

`/admin/login` MUST be a page of its own, outside the Workspace dashboard and outside the marketing navigation. It MUST ask
for an email and a password, then a six-digit code sent to that email. It MUST NOT offer sign up, Google or any link to the
public sign-in, and it MUST carry `noindex`.

#### Scenario: Correct sign-in

- **WHEN** a platform admin enters the right email and password, then the code from the email
- **THEN** they land on `/admin` with a session that works only on `/admin` routes

#### Scenario: A Workspace user tries the page

- **WHEN** a person who is not a platform admin enters their own correct email and password
- **THEN** the page moves to the code step exactly as it does for a real operator, no code is sent, whatever code they
  type fails with "That code is not right", and an audit line records the failed attempt

#### Scenario: Unknown email

- **WHEN** the email has no account
- **THEN** the page behaves exactly as for a Workspace user above: the code step, no code sent, and the same failure

### Requirement: A second step is mandatory

A password alone MUST NOT open the operator area. The code MUST expire after 10 minutes, MUST be single use, and MUST allow
5 attempts before it is void.

#### Scenario: Wrong code

- **WHEN** the code is wrong
- **THEN** the page says "That code is not right" and how many tries are left, and the attempt is counted

#### Scenario: Expired or used code

- **WHEN** the code is older than 10 minutes or was already used
- **THEN** the answer is "That code has expired" and the person starts again from the password

### Requirement: Throttling

Failed sign-ins MUST be throttled per email and per IP, using the same throttle as the public sign-in, and a throttled
answer MUST NOT reveal whether the account exists.

#### Scenario: Repeated failures

- **WHEN** one email fails five times in 15 minutes
- **THEN** the sixth attempt gets 429 with a wait time, even with the right password

### Requirement: A short session

An operator session MUST end after 30 minutes without a request to `/admin`, MUST NOT be refreshable past 8 hours, and MUST
be stored separately from a Workspace session so signing out of one never signs out of the other.

#### Scenario: Idle

- **WHEN** an operator makes no admin request for 30 minutes
- **THEN** the next request answers 401 and the page returns to `/admin/login` with "You were signed out"

#### Scenario: Sign out

- **WHEN** an operator signs out
- **THEN** the server ends that session and an audit line is written

### Requirement: The first platform admin is granted by script

No screen or public route MUST be able to create the first platform admin. A script run by the owner MUST grant the role by
email to an existing account, and MUST refuse to run when `NODE_ENV` is `production` unless `--confirm-production` is
passed.

#### Scenario: Script on local

- **WHEN** the owner runs the script with an existing email on a local database
- **THEN** the account holds the platform role and one audit line exists

#### Scenario: Unknown email

- **WHEN** the email has no account
- **THEN** the script exits with an error and changes nothing
