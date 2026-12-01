# Audit capability

## Purpose

An append-only record of workspace events, readable by Admins.

## ADDED Requirements

### Requirement: The audit log shows server records

The audit screen MUST list the Workspace's server rows and MUST NOT list browser-local events.

#### Scenario: Admin reads

- **WHEN** an Admin opens the audit log
- **THEN** it lists the Workspace's audit rows, newest first

#### Scenario: Not an Admin

- **WHEN** a Head or Staff calls the audit read route
- **THEN** the answer is 403, or 404 for a non-member
