## Purpose

Show staff today's attendance, let reviewers look back, and make record actions easy to tap.

## ADDED Requirements

### Requirement: The date is not editable
The attendance date SHALL be set by the server, and staff SHALL see it read-only.

#### Scenario: Staff
- **WHEN** a staff member opens Attendance
- **THEN** today's date is shown as text and the records shown are today's

#### Scenario: Head or Admin
- **WHEN** a Head or Admin opens Attendance
- **THEN** they can choose an earlier day to look at, which changes no record

### Requirement: Record actions are buttons
Record actions SHALL be buttons named "View photo" and "Open in Google Maps", and SHALL NOT appear when their data is missing.

#### Scenario: Record with photo and place
- **WHEN** a record has a photo and a location
- **THEN** both buttons show and the map opens in a new tab

#### Scenario: No location
- **WHEN** a record has no location
- **THEN** no map button shows
