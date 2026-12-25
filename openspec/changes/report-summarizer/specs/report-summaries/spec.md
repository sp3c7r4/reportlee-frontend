## Purpose

Give each submitted Report a short summary of key points, issues and action items.

## ADDED Requirements

### Requirement: Summary on submit
When AI is on, the system SHALL create a summary of each submitted Report without delaying the submission.

#### Scenario: AI on
- **WHEN** a Report is submitted
- **THEN** its view shows the summary once ready, labelled as written by AI

#### Scenario: AI off
- **WHEN** AI is switched off
- **THEN** nothing is sent to the provider and the view says AI is off

#### Scenario: Provider fails
- **WHEN** the summary cannot be created
- **THEN** the Report stays submitted and the view offers to try again

### Requirement: Same access as the Report
The system SHALL show a summary only to people who may read its Report.

#### Scenario: No access
- **WHEN** someone who cannot read the Report asks for its summary
- **THEN** the answer is 404

### Requirement: Change the summary
The author or an Admin SHALL be able to regenerate or edit the summary.

#### Scenario: Edited, then Report changes
- **WHEN** the Report is edited after someone edited the summary
- **THEN** the edited text is kept and marked out of date

### Requirement: Issues in the Admin digest
The Admin's weekly digest SHALL include the issues raised in that week's summaries.

#### Scenario: Week with issues
- **WHEN** the digest is built and summaries hold issues
- **THEN** the Admin sees them grouped by Space
