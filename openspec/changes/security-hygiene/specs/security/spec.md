# Security capability

## Purpose

Baseline protections around sign-in and operations tooling.

## ADDED Requirements

### Requirement: Login is throttled

The server MUST throttle repeated failed password sign-ins for one email from one address.

#### Scenario: Repeated failures

- **WHEN** one email and address fail a password sign-in five times within 15 minutes
- **THEN** the next attempt answers 429 with a Retry-After header and the code LOGIN_THROTTLED, and the password is not checked

#### Scenario: A good sign-in

- **WHEN** a correct password is accepted
- **THEN** the failure count for that email and address is cleared

### Requirement: The job dashboard is never open to the network

The queue dashboard MUST require credentials, or, when none are configured in development, MUST answer only a connection from the same machine.

#### Scenario: Credentials configured

- **WHEN** `GET /queue` is called without the basic-auth pair
- **THEN** the answer is 401

#### Scenario: Development with no password

- **WHEN** a connection from another machine, or one whose address cannot be read, calls `GET /queue`
- **THEN** the answer is 401
