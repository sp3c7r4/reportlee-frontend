## ADDED Requirements

### Requirement: An Admin can export the audit log

A Workspace Admin on a plan that includes audit export MUST be able to download the audit log for a date range.

#### Scenario: Request and download

- **WHEN** an Admin chooses Audit file, a date range and a format, and confirms
- **THEN** the request returns at once, a file is built in the background, and Download appears when it is ready

#### Scenario: What a row contains

- **WHEN** the file is built
- **THEN** each row has the time, the actor's name, the action and the summary
- **AND** no token, password, one time code or email body is in the file

### Requirement: The buttons say why they are unavailable

The export buttons MUST explain themselves instead of appearing as a bare disabled control.

#### Scenario: Not an Admin

- **WHEN** a Head or Staff member opens Settings, Exports
- **THEN** the buttons are not offered, and the screen says only an Admin can export

#### Scenario: Plan without audit export

- **WHEN** an Admin is on a plan without audit export
- **THEN** the Audit file button shows which plan includes it, and the Reports button stays usable

### Requirement: The file is safe to open and traceable

The audit file MUST be safe to open in a spreadsheet, and every request for it MUST be recorded.

#### Scenario: Spreadsheet safety

- **WHEN** a cell starts with `=`, `+`, `-` or `@`
- **THEN** it is neutralised in the CSV, as in the reports file

#### Scenario: The request is itself audited

- **WHEN** an audit export is requested
- **THEN** an audit line records who asked, the date range and the format
