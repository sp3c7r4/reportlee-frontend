# overview capability

## Purpose

One screen that answers "what needs me" and "how is reporting going", for Staff, Head of Space and Admin.

## ADDED Requirements

### Requirement: Figures are counted from what the server returned for the viewer

The Overview MUST build every figure from the viewer's own reports or the review list the server scopes by role, and MUST NOT estimate.

#### Scenario: Staff
- **WHEN** a Staff member opens the Overview
- **THEN** their expected count is one report and the figures come from their own reports

#### Scenario: Head and Admin
- **WHEN** a Head or Admin opens the Overview
- **THEN** expected people are the active non-Admins in their scope, and missing is expected minus people who submitted, never below zero

#### Scenario: A draft is not a submission
- **WHEN** a report is still a draft
- **THEN** no chart or count includes it

### Requirement: Every chart has a table view and a text summary

Each chart MUST offer the same numbers as a table and MUST expose a text summary.

#### Scenario: Reading without the picture
- **WHEN** the viewer switches a chart to Table
- **THEN** the same numbers appear in a table, and the chart exposes a text summary to assistive technology

### Requirement: Old analytics addresses still work

The old Analytics and My record addresses MUST redirect to the Overview.

#### Scenario: A bookmark
- **WHEN** a person opens /dashboard/analytics or /dashboard/my-record
- **THEN** they are sent to /dashboard

### Requirement: Reports are listed as tables

My reports and Review MUST list reports as tables on wide screens and cards on small ones.

#### Scenario: My reports and Review
- **WHEN** a person opens My reports or Review on a wide screen
- **THEN** reports are rows with status badges that pair a tint with an icon; on a small screen each row is a card with the same actions
