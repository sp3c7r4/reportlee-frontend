# Review screens capability

## Purpose

The Report page, the Overview and the Space form tell the truth about who did what, in which period, and who can be picked.

## ADDED Requirements

### Requirement: The Timeline names the person who acted

The Timeline MUST show the real name of the person behind each event, or You, or Former member.

#### Scenario: A Head reads Sam's Report

- **WHEN** a Head reads a Report that Sam submitted
- **THEN** the Timeline says "Submitted by Sam Qa", and a decision says "Approved by" or "Changes requested by" with the reviewer's name

#### Scenario: The viewer is the actor

- **WHEN** the viewer did the action
- **THEN** the Timeline says "You"

#### Scenario: A former member

- **WHEN** the actor's account was deleted
- **THEN** the Timeline says "Former member"

#### Scenario: No name is invented

- **WHEN** the server gives no name for an event
- **THEN** the Timeline shows the event without a name, and never the word "Reviewer" for an author's action

### Requirement: The Overview numbers agree

The headline counts and the Outcomes charts MUST count the same period and say which one.

#### Scenario: Same period

- **WHEN** the Overview shows the headline counts and the Outcomes chart
- **THEN** both count the same period, and the chart title names it, for example "Outcomes by Space, week of 7 December"

#### Scenario: History

- **WHEN** a person wants other periods
- **THEN** the "Outcomes by period" chart shows them, labelled by period, and the two charts are never mixed

#### Scenario: Empty

- **WHEN** the period has no decisions
- **THEN** the chart says "No decisions yet" and the headline says 0

#### Scenario: Table view

- **WHEN** the person switches a chart to Table
- **THEN** the table holds the same numbers as the chart and the headline

### Requirement: The Head picker only offers valid people

The Create space form MUST offer only people who can be Head of that Space, and the server MUST still enforce the rule.

#### Scenario: Candidates

- **WHEN** an Admin opens Create space
- **THEN** the Head list offers active Members who are Head or Staff and are not already Head of another Space, and each name shows their current Space

#### Scenario: Already a Head

- **WHEN** a person already heads another Space
- **THEN** they are not in the list, and a note says "People who already lead a Space are not listed."

#### Scenario: Promotion

- **WHEN** a Staff member is chosen as Head
- **THEN** the screen says they will become Head of Space and move to this Space, before the Admin confirms

#### Scenario: The server decides

- **WHEN** a request names someone who cannot be Head
- **THEN** the server refuses it with a message on the field, and the screen shows it
