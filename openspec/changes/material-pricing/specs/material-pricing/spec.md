## Purpose

Record what materials cost and show what stock is worth, only to people allowed to see it.

## ADDED Requirements

### Requirement: Unit price and currency
The system SHALL let a permitted person set a unit price and currency on a material, with NGN as the default currency.

#### Scenario: Set a price
- **WHEN** an Admin saves a price of 0 or more with up to two decimals
- **THEN** the material shows it

#### Scenario: Invalid price
- **WHEN** the price is negative or not a number
- **THEN** nothing is saved and the field shows why

### Requirement: Stock value
The system SHALL show each priced item's value as quantity on hand times unit price, and a total per currency for the section.

#### Scenario: Mixed priced and unpriced
- **WHEN** some materials have no price
- **THEN** they show "Not set" and are not in the total

### Requirement: Prices are restricted
The system SHALL NOT send prices or values to a person without permission to see them.

#### Scenario: Staff
- **WHEN** a staff member opens Materials
- **THEN** the response holds no price or value

#### Scenario: Edit without permission
- **WHEN** someone who may not edit prices tries to
- **THEN** the server refuses with 403

### Requirement: Price history
The system SHALL keep every price change with who made it and when.

#### Scenario: Price changed twice
- **WHEN** an Admin opens the history
- **THEN** both changes are listed, newest first
