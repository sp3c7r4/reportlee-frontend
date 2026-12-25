## Purpose

Let an Admin fix a wrong check-in or check-out time without losing the original.

## ADDED Requirements

### Requirement: Only Admins correct records
Only an Admin SHALL change a check-in or check-out time, and SHALL give a reason.

#### Scenario: Admin corrects a time
- **WHEN** an Admin saves a new time with a reason
- **THEN** the record shows the new time and is marked corrected

#### Scenario: Not an Admin
- **WHEN** a Head or staff member tries to change a record
- **THEN** the server refuses with 403

#### Scenario: Bad time
- **WHEN** the new time is in the future or the check-out is before the check-in
- **THEN** nothing is saved and the field shows why

### Requirement: Corrections are logged
The system SHALL keep the previous value, who changed it, why and when, and SHALL NOT allow that log to be edited.

#### Scenario: Looking at a corrected record
- **WHEN** a reviewer opens a corrected record
- **THEN** they see who changed it, the reason and the earlier time
