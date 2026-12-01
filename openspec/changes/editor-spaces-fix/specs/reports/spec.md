# reports capability

## ADDED Requirements

### Requirement: A person can type spaces in a report

The report editor MUST keep every character a person types, including a space at the end of what they have typed so far.

#### Scenario: Typing a sentence

- **WHEN** a person types "Hello world" into any report section
- **THEN** the section holds "Hello world" with its space

#### Scenario: A loaded draft

- **WHEN** a draft or another tab changes the value outside the editor
- **THEN** the editor shows the new value
