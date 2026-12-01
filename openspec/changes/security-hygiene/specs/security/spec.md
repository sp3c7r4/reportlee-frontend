# Security capability

## Purpose

Baseline protections around sign-in and operations tooling.

## ADDED Requirements

### Requirement: Login is throttled

The server MUST throttle repeated failed logins.

#### Scenario: Repeated failures

- **WHEN** one email and IP fail login more than the limit within the window
- **THEN** the server answers 429 with a Retry-After header and does not check the password

### Requirement: The job dashboard is never anonymous

The queue dashboard MUST require credentials in every environment.

#### Scenario: No credentials

- **WHEN** `GET /queue` is called without the basic-auth pair
- **THEN** the answer is 401

### Requirement: No private key is tracked

A private key MUST NOT be shared between a tracked file and another environment.

#### Scenario: Test environment

- **WHEN** the repo is cloned
- **THEN** `.env.test` holds no private key that is also used by another environment
