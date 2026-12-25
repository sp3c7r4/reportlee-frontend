## Purpose

Send each role a weekly recap, limited to what that role may already see.

## ADDED Requirements

### Requirement: Weekly send time
The system SHALL send the digest once a week on the weekday and time the Admin chose, in the Workspace time zone.

#### Scenario: Admin changes the day
- **WHEN** an Admin saves a new day and time
- **THEN** the next digest is sent at that day and time

### Requirement: Digest by role
The digest SHALL carry only what its recipient may see.

#### Scenario: Admin
- **WHEN** the digest is sent to an Admin
- **THEN** it gives Reports submitted, missed and pending, the missing names and attendance highlights for the Workspace

#### Scenario: Head
- **WHEN** the digest is sent to a Head
- **THEN** it gives the same for their Space only

#### Scenario: Staff
- **WHEN** the digest is sent to a staff member
- **THEN** it gives their own submitted Reports, upcoming deadlines and outstanding tasks, and nothing about anyone else

### Requirement: No Report text by email
A digest SHALL NOT contain Report section text or blockers.

#### Scenario: A Report has challenges written
- **WHEN** the digest is built
- **THEN** the email holds no section text

### Requirement: Sent once, and optional
The system SHALL send a digest at most once per person per week, and not at all when `summaries` is off.

#### Scenario: Restart
- **WHEN** the server restarts in the send hour
- **THEN** nobody receives a second digest
