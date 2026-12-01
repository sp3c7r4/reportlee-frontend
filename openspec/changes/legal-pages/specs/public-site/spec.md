# public-site capability

## ADDED Requirements

### Requirement: The legal pages state what the product does and nothing it does not

The Privacy Policy and Terms MUST describe only data handling, plan rules and protections that exist in the product, and MUST name the operator and a contact address.

#### Scenario: A visitor reads the policy

- **WHEN** a visitor opens /privacy or /terms
- **THEN** each section has a title, a stable anchor, and text, and the page names Arthurite Integrated Group and hello@reportlee.app

#### Scenario: Plan facts

- **WHEN** the documents mention plan limits
- **THEN** they match the product: 10 seats, 30 days of shown reports, a 30 day trial, a 14 day grace period

### Requirement: A long document can be navigated

A legal page MUST give each section an anchor and a contents list, and MUST keep its text column to a readable measure.

#### Scenario: Contents

- **WHEN** a visitor uses the contents list
- **THEN** the page jumps to that section
