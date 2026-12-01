# navigation capability

## Purpose

How a person reaches the screens that belong to them.

## ADDED Requirements

### Requirement: My Space opens the person's own Space

The My Space link MUST open the Space on the person's Membership and MUST NOT take an id from the address.

#### Scenario: A Head with a Space

- **WHEN** a Head opens My Space
- **THEN** they are sent to the page of their own Space

#### Scenario: A person with no Space

- **WHEN** a person with no Space opens My Space
- **THEN** the screen says they are not in a Space yet

### Requirement: The account menu offers what exists

A menu item MUST be enabled when its page exists, and shown as not available when it does not.

#### Scenario: Notification preferences

- **WHEN** a person opens the account menu
- **THEN** Notification preferences is enabled and opens its page

#### Scenario: Profile

- **WHEN** a person opens the account menu
- **THEN** Profile is shown as not available yet

### Requirement: A screen does not claim an export that did not happen

The Settings screen MUST NOT say data was exported while no export exists.

#### Scenario: Export buttons

- **WHEN** an Admin opens Settings
- **THEN** the export buttons are disabled, labelled "Not available yet", and no success message can appear
