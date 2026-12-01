# Polish capability

## Purpose

Small accuracy fixes in copy and error shapes.

## ADDED Requirements

### Requirement: Copy matches what the server does

Screen copy MUST state only what the server does.

#### Scenario: One member

- **WHEN** a Workspace has 1 member
- **THEN** the switcher says "1 member"

#### Scenario: Assistant off

- **WHEN** the plan has no AI features
- **THEN** the assistant screen says "Not on this plan" and does not list AI drafting as included

#### Scenario: No KPI template

- **WHEN** the Space has no KPI template
- **THEN** the submit form shows no KPI rows

### Requirement: Validation errors name the field

A validation error MUST be keyed by the field that caused it.

#### Scenario: Unknown key

- **WHEN** a request body carries an unrecognised key
- **THEN** the error is keyed by that key, not by an empty string

### Requirement: Onboarding can invite a Head

The onboarding invite step MUST offer the Head role with a Space.

#### Scenario: Head with a Space

- **WHEN** the Admin picks Head in the invite step
- **THEN** a Space picker appears and the invitation carries the Space
