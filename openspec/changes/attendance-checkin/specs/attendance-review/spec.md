# attendance-review

## Purpose

How Heads and Admins read attendance, and who is allowed to see a staff member's photo and place.

## ADDED Requirements

### Requirement: Scope follows role

A Head of Space MUST see only the records of Spaces they head. A Workspace Admin MUST see every Space in the Workspace. A Staff
member MUST get 403 on the review list. A caller outside the Workspace MUST get 404.

#### Scenario: Head sees their Space

- **WHEN** a Head of Engineering lists attendance for Design
- **THEN** the answer is 403

#### Scenario: Admin sees all

- **WHEN** a Workspace Admin lists attendance with no Space filter
- **THEN** the answer includes records of every Space

### Requirement: The review list shows the facts and the flags

Each row MUST show the person, Space, check-in and check-out times in the Workspace time zone, the duration (or "Still open"),
the flags, and a link to the place on a map. A photo MUST be fetched on demand through a signed link, never embedded as a public
URL.

#### Scenario: Open record

- **WHEN** a person has checked in and not out
- **THEN** the row shows "Still open" and no duration

### Requirement: Viewing a photo is recorded

Every photo link issued to someone other than its owner MUST be written to the Workspace audit log with the viewer and the record.

#### Scenario: Head opens a photo

- **WHEN** a Head requests the check-in photo of a Staff member
- **THEN** the answer is a signed link valid for 5 minutes and an audit entry `attendance.photo_viewed` exists

### Requirement: Admins can export attendance

An Admin MUST be able to request an export of kind `attendance` for a date range through the existing exports flow. The file MUST
list each record with times, Space, person, flags and coordinates. It MUST NOT contain photo links. A cell that starts with `=`,
`+`, `-` or `@` MUST be neutralised as in the other exports.

#### Scenario: Not an Admin

- **WHEN** a Head requests an attendance export
- **THEN** the answer is 403 with `NOT_ADMIN`
