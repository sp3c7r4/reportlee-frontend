# Request limits capability

## Purpose

The API refuses a request that is bigger than any real use needs, before it reads or parses the body.

## ADDED Requirements

### Requirement: JSON bodies are limited to 1 MB

The API MUST refuse a JSON body over 1 MB with 413 and MUST stop reading at the limit.

#### Scenario: A body over the limit

- **WHEN** a client sends a JSON body of 2 MB to any route, with or without a token
- **THEN** the answer is 413 in the normal envelope with the message "That request is too large.", and the body is not parsed

#### Scenario: A normal body

- **WHEN** a Report save carries 15,000 characters of text and ten KPI rows
- **THEN** it is accepted, because the real maximum is well under 1 MB

#### Scenario: A lying length

- **WHEN** the `Content-Length` header says 100 bytes but the stream sends more than 1 MB
- **THEN** reading stops at the limit and the answer is 413

#### Scenario: No length

- **WHEN** a chunked body has no `Content-Length`
- **THEN** it is counted as it arrives and refused at 1 MB

### Requirement: The legacy multipart upload keeps its own limit

The two legacy file routes MUST keep a 10 MB limit and MUST answer 413 above it.

#### Scenario: A file over 10 MB

- **WHEN** a client sends a multipart body of more than 10 MB to `POST /upload` or `PUT /user/avatar`
- **THEN** the answer is 413, and a file of 9 MB is still accepted

### Requirement: The limit is checked before a person is looked up

The size check MUST run before authentication, validation and any database access.

#### Scenario: An unauthenticated big body

- **WHEN** a client with no token sends 2 MB to `/auth/login`
- **THEN** the answer is 413, not 401, so an anonymous caller cannot make the server hash a password or touch the database

### Requirement: A client sees a useful message

The frontend MUST turn a 413 into a message the person can act on.

#### Scenario: The screen

- **WHEN** the frontend receives 413
- **THEN** it shows "That request is too large. Shorten the text or remove files." where the person acts
