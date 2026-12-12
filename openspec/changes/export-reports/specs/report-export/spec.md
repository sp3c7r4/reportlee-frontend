# Report export capability

## Purpose

Lets a Workspace Admin download the Workspace's Reports as a CSV or JSON file.

## ADDED Requirements

### Requirement: An Admin requests an export and the work happens in the background

The request MUST return before the file exists, and the file MUST be built by a worker.

#### Scenario: Requesting

- **WHEN** an Admin asks for a CSV of Reports from 2026-01-01 to 2026-12-31
- **THEN** the answer is 202 with an export id and status `queued`, and an audit line records who asked and for what range

#### Scenario: Not an Admin

- **WHEN** a Head or Staff member asks
- **THEN** the answer is 403

#### Scenario: Another Workspace

- **WHEN** an Admin of Workspace A asks for Workspace B
- **THEN** the answer is 404

#### Scenario: A bad range

- **WHEN** the end is before the start, or the range is over 12 months, or the format is not `csv` or `json`
- **THEN** the answer is 400 with a message on the field

#### Scenario: Limits

- **WHEN** an export is already queued or building for the Workspace, or five were requested today
- **THEN** the answer is 409 or 429, and says what to wait for

### Requirement: The Admin can see the state and download the file

The Admin MUST be able to follow an export from request to download, and every Admin of the Workspace MUST be able to fetch it.

#### Scenario: Checking

- **WHEN** the Admin reads the export
- **THEN** the answer says `queued`, `building`, `ready` or `failed`, the row count when ready, and the expiry

#### Scenario: Ready

- **WHEN** the file is ready
- **THEN** the Admin is notified in the app, and Download returns a link that saves the file and expires in five minutes

#### Scenario: Failed

- **WHEN** the worker fails or the file would be over 25 MB
- **THEN** the state is `failed` with a message that says to narrow the range, and no file is kept

#### Scenario: Expired or unknown

- **WHEN** the export is older than seven days or does not exist
- **THEN** the answer is 404, and the file is gone from storage

#### Scenario: Another Admin of the same Workspace

- **WHEN** a second Admin reads or downloads it
- **THEN** it works, and the download writes an audit line with who downloaded

### Requirement: The file holds what the Admin may already see, and nothing else

The file MUST contain only submitted, undeleted Reports of the Workspace and MUST NOT contain drafts, Assistant data or attachment bytes.

#### Scenario: Columns

- **WHEN** the file is built
- **THEN** each Report is one row with period, Space, author name and email, submission status, review status, submitted
  time, decided time, decided by, accomplishments, challenges, plans and KPIs, in plain text with no HTML

#### Scenario: Drafts and deleted rows

- **WHEN** a Report is a draft or was deleted
- **THEN** it is not in the file

#### Scenario: Assistant conversations

- **WHEN** any export is built
- **THEN** no Assistant conversation appears in it

#### Scenario: Attachments

- **WHEN** a Report has attachments
- **THEN** the row lists their file names only, and the files are not included

### Requirement: The file is safe to open in a spreadsheet

The CSV MUST NOT let a Report's text run as a spreadsheet formula, and MUST keep one Report on one row.

#### Scenario: A formula in a cell

- **WHEN** a value starts with `=`, `+`, `-`, `@`, a tab or a carriage return
- **THEN** the CSV cell is prefixed with a single quote, so a spreadsheet shows it as text

#### Scenario: Commas, quotes and line breaks

- **WHEN** a value contains them
- **THEN** the CSV quotes the cell and doubles inner quotes, so one Report stays one row

### Requirement: The screen tells the truth

The Settings screen MUST show the real state of each export and MUST draw the controls only for Admins.

#### Scenario: Buttons

- **WHEN** the Admin opens Settings
- **THEN** Export CSV and Export JSON are enabled and open a dialog to choose the range

#### Scenario: Progress

- **WHEN** an export is queued or building
- **THEN** the row shows its state and updates by itself, and stops asking once it is ready or failed

#### Scenario: Not an Admin

- **WHEN** a Head or Staff member can reach Settings
- **THEN** the export controls are not drawn
