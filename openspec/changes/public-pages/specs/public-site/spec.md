# public-site capability

## Purpose

What a visitor sees before they have an account.

## ADDED Requirements

### Requirement: Nothing on the landing page leads nowhere

Every link and button on the landing page MUST go to a page that exists or open an email, and MUST NOT be a control that does nothing.

#### Scenario: Calls to action

- **WHEN** a visitor presses a call to action
- **THEN** they reach the sign-up page, or an email to the Reportlee address opens

#### Scenario: Footer

- **WHEN** a visitor follows any internal footer link
- **THEN** the page loads and is not a 404

### Requirement: Sign-up points at the terms

The sign-up form MUST state that creating an account accepts the Terms of Service and Privacy Policy, and MUST link to both.

#### Scenario: Consent line

- **WHEN** a visitor opens sign-up
- **THEN** the consent sentence is shown with a link to each document

### Requirement: A missing document is said to be missing

A legal page whose text has not been supplied MUST say so rather than show invented terms.

#### Scenario: Stand-in

- **WHEN** a visitor opens /privacy or /terms
- **THEN** the page says the text is being finalised and gives an address to ask
