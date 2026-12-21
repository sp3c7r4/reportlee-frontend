# materials-catalog

## Purpose

What a Workspace stocks, who supplies it, and how much is on hand in each Space.

## ADDED Requirements

### Requirement: Admins and Heads manage the catalog

A Workspace Admin MUST be able to create, edit and archive materials and suppliers. A Head MUST be able to create materials and
suppliers. Staff MUST be able to read them and MUST NOT change them. An archived material MUST stay on old records and MUST NOT be
selectable on new ones.

#### Scenario: Staff adds a material

- **WHEN** a Staff member posts a new material
- **THEN** the answer is 403 and nothing is created

#### Scenario: Archived material

- **WHEN** a material is archived
- **THEN** old delivery notes still show it and the picker for new lines does not offer it

### Requirement: Stock is the sum of movements

Stock per material per Space MUST be the sum of `received` and `adjusted` movements minus `used` movements. A movement MUST be
immutable once written. A correction MUST be a new `adjusted` movement with a reason.

#### Scenario: Receive then use

- **WHEN** 50 bags are received and 8 are used in the same Space
- **THEN** stock for that material in that Space is 42

#### Scenario: Correction

- **WHEN** an Admin adjusts by -2 with the reason "damaged"
- **THEN** stock is 40 and the original movements are unchanged

### Requirement: Staff log usage in their Space

A member of a Space MUST be able to record material used, with a quantity above zero. A use that would take stock below zero
MUST be allowed but MUST carry the flag `negative_stock`, because site records lag reality.

#### Scenario: Use more than the stock

- **WHEN** 10 are used and 6 are on hand
- **THEN** the movement is saved, stock is -4 and the row shows "Negative stock"

### Requirement: Spaces do not see each other's stock unless allowed

A Head MUST see stock only for Spaces they head. An Admin MUST see all. Staff MUST see stock for their own Space.

#### Scenario: Other Space

- **WHEN** a Staff member in Design asks for stock in Engineering
- **THEN** the answer is 403
