## Purpose

Tell people by email that their Report is due, without sending the same notice twice, and let Admins see what was sent.

## ADDED Requirements

### Requirement: Reminders before and after the due time
The system SHALL email each active staff or Head Membership that has not submitted the period's Report once in the 24 hours before the due time, once on the due date, and once within 24 hours after the due time.

#### Scenario: Not yet submitted
- **WHEN** a reminder time is reached and the person has no submitted Report
- **THEN** they receive one email naming the Report period, the due date in the Workspace time zone and a link to the submission page

#### Scenario: Already submitted
- **WHEN** the person has submitted
- **THEN** no reminder is sent

#### Scenario: Scheduler runs again
- **WHEN** the scheduler runs again for the same person, period and reminder kind
- **THEN** nothing further is sent

#### Scenario: Two reminders fall together
- **WHEN** the "day before" and "due date" reminders become due in the same run
- **THEN** only the "due date" reminder is sent

### Requirement: Admin reminder history
The system SHALL show Admins which reminders were sent, to whom, for which period and when.

#### Scenario: Admin
- **WHEN** an Admin opens the sent reminders list
- **THEN** they see the newest first with person, period, kind and time

#### Scenario: Not an Admin
- **WHEN** a Head or staff member asks for the list
- **THEN** the server refuses with 403

### Requirement: Opt out
The system SHALL NOT send reminders to a person who has switched `reminders` off. The switch is on by default.

#### Scenario: Switched off
- **WHEN** the person has `reminders` off
- **THEN** they receive no reminder
