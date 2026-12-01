# Comments capability

## Purpose

Discussion on a submitted Report between its author and reviewers.

## ADDED Requirements

### Requirement: A comment is stored before it is shown

The screen MUST show a comment only after the server stored it.

#### Scenario: Posting

- **WHEN** a person who can read the report posts a comment
- **THEN** the server stores it with the author taken from the token, and the screen shows the stored row

#### Scenario: A person who cannot read the report

- **WHEN** they post
- **THEN** the answer is 404

#### Scenario: Failure

- **WHEN** the post fails
- **THEN** the text stays in the box with the message
