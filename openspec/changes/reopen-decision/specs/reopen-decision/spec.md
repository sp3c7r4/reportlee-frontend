# Reopen decision capability

## Purpose

Lets the reviewer of a Report take back an approval, so the Report is reviewed again with a recorded reason.

## ADDED Requirements

### Requirement: The reviewer can reopen an approved Report

The reviewer of an approved Report MUST be able to return it to Pending with a reason.

#### Scenario: Reopening

- **WHEN** the Head of the Report's Space reopens an approved Report with the reason "A figure was wrong"
- **THEN** the answer is 200, the review status is Pending, a `reopened` event is recorded, the reason appears in the
  Discussion thread under the reviewer's name, and the author is notified

#### Scenario: Reason required

- **WHEN** the reason is empty or only spaces
- **THEN** the answer is 400 on `reason` and nothing changes

#### Scenario: Reason too long

- **WHEN** the reason is over 500 characters
- **THEN** the answer is 400 on `reason`

### Requirement: Only the reviewer decides

The same people who may approve a Report MUST be the only people who may reopen it.

#### Scenario: A Space with a Head

- **WHEN** an Admin reopens a Report that belongs to a Space with a Head
- **THEN** the answer is 403 with the message that only the reviewer of this Report can decide

#### Scenario: A Space with no Head

- **WHEN** an Admin reopens an approved Report in a Space with no Head
- **THEN** the answer is 200

#### Scenario: The author

- **WHEN** the author tries to reopen their own approved Report
- **THEN** the answer is 403 with the message that nobody can decide on their own Report

#### Scenario: A stranger

- **WHEN** a person who cannot read the Report tries
- **THEN** the answer is 404

### Requirement: Only an approved Report can be reopened

The server MUST refuse to reopen a Report that is not currently approved, and MUST apply a reopen exactly once.

#### Scenario: A pending Report

- **WHEN** the Report is Pending
- **THEN** the answer is 409 with the message that it is not approved

#### Scenario: A rejected Report

- **WHEN** the Report is Rejected
- **THEN** the answer is 409 with the message that the author is already editing it

#### Scenario: A draft

- **WHEN** the Report is a draft
- **THEN** the answer is 404

#### Scenario: Two reopens at once

- **WHEN** two reviewers send the request together
- **THEN** one answers 200 and the other 409, and exactly one `reopened` event exists

### Requirement: The screens offer Reopen only where it works

The Review and Report screens MUST show Reopen only to the person who can use it, and MUST show the server's answer when it fails.

#### Scenario: Approved tab

- **WHEN** a reviewer opens the Approved tab
- **THEN** each approved row they own has a Reopen button that asks for a reason

#### Scenario: Not the owner

- **WHEN** the person cannot reopen a row
- **THEN** the button is not drawn, and the server still refuses if the request is sent

#### Scenario: Failure

- **WHEN** the request fails
- **THEN** the dialog stays open with the reason kept and the server's message shown

#### Scenario: Timeline

- **WHEN** a Report was reopened
- **THEN** the Timeline shows "Reopened", the time and the reviewer's name, and the Report page says it is waiting for review again
