# Analytics capability

## Purpose

A person's submission record and team figures.

## ADDED Requirements

### Requirement: My record reflects submitted reports

My record MUST be computed from the caller's server reports.

#### Scenario: Submitted on time

- **WHEN** a Staff member has submitted for the current period
- **THEN** My record shows 1 of 1 and not Missing

#### Scenario: Team analytics without an endpoint

- **WHEN** the team analytics endpoints do not exist
- **THEN** the screen says it is not available yet and shows no figures
