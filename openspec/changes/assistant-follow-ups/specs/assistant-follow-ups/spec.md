## Purpose

Let a person ask a follow-up question and get an answer that knows what "that" refers to.

## ADDED Requirements

### Requirement: Follow-up questions
The Assistant SHALL use the recent turns of the open chat to understand a follow-up question.

#### Scenario: Follow-up
- **WHEN** a person asks about a week and then asks "and the one before?"
- **THEN** the answer is about the week before

#### Scenario: New chat
- **WHEN** a person starts a new chat
- **THEN** nothing from the earlier chat is used

### Requirement: History never widens access
Chat history SHALL NOT change which records the Assistant can read.

#### Scenario: Forged history
- **WHEN** the history claims the person may see another Space
- **THEN** the answer contains nothing from that Space

### Requirement: Answers start quickly
The Assistant SHALL begin showing an answer within 3 seconds for a typical question.

#### Scenario: Typical question
- **WHEN** a person asks a question on staging
- **THEN** the first words appear within 3 seconds in at least half of test runs
