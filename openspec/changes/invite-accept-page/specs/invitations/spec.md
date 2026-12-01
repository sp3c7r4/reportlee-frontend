# Invitations capability

## Purpose

How a person turns an invitation link into a membership.

## ADDED Requirements

### Requirement: An invitation link opens an accept screen

The link `/invite/<token>` MUST open a screen that previews the invitation and lets the invitee accept.

#### Scenario: Signed-in invitee

- **WHEN** a signed-in person opens `/invite/<token>`
- **THEN** the page shows the Workspace name, role and Space from the preview, and an Accept button
- **AND** accepting joins them and opens the dashboard

#### Scenario: Signed out

- **WHEN** a signed-out person opens the link
- **THEN** they are sent to login and returned to the same link afterwards

#### Scenario: Bad, expired or mismatched token

- **WHEN** the preview or accept call fails
- **THEN** the page shows the server's message and a link to the dashboard

### Requirement: An unverified account can get a new code

The server MUST let an unverified account request an OTP login.

#### Scenario: Returning to verify

- **WHEN** a person with an unverified account asks for an OTP login
- **THEN** the server sends a new code and answers with a verify token
