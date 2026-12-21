# period-summaries

## Purpose

A short digest of each closed reporting period for management, with the blockers first, and what is guaranteed when AI is off.

## ADDED Requirements

### Requirement: A summary is made when a period closes

When a reporting period closes, the system MUST create one summary per Space that had members expected to report, and one for the
whole Workspace. Running the job twice for the same period MUST NOT create a second summary.

#### Scenario: Period closes

- **WHEN** the period for Monday closes
- **THEN** each Space and the Workspace get one summary for it

#### Scenario: Job runs twice

- **WHEN** the job is retried for the same period
- **THEN** there is still exactly one summary per Space for it

### Requirement: Month rollups are built from stored summaries

At the end of each calendar month in the Workspace time zone the system MUST create a month summary from that month's stored
period summaries and MUST NOT resend the raw reports.

#### Scenario: Month end

- **WHEN** a month ends
- **THEN** a month summary exists and cites the period summaries it used

### Requirement: Blockers are quoted, not invented

The blockers list MUST be built without AI: each non-empty Challenges section of a report in the period, shortened to 300
characters, attributed to its author and linked to the report. The assistant MUST NOT add, remove or reword entries.

#### Scenario: Two reports with challenges

- **WHEN** two of five reports have a Challenges section
- **THEN** the summary lists exactly two blockers with names and links

### Requirement: AI off still gives a useful summary

When the plan does not include AI, or the Workspace AI switch is off, the summary MUST still contain the counts (submitted, late,
missing), the names of people who did not submit, and the blockers, with no prose. No report text MUST leave the system.

#### Scenario: Starter plan

- **WHEN** a Starter Workspace's period closes
- **THEN** the summary has counts, missing people and blockers, status `ready`, and no call is made to any provider

### Requirement: Summaries respect role scope

A Head MUST read only summaries of Spaces they head. An Admin MUST read all of the Workspace. Staff MUST get 403. An outsider
MUST get 404.

#### Scenario: Staff asks

- **WHEN** a Staff member calls `GET /summaries`
- **THEN** the answer is 403

### Requirement: Generated text is untrusted

Report text MUST be passed to the provider as data under fixed system rules, the output MUST be stored and shown as plain text,
and a provider failure MUST leave the summary in `failed` with the rule-based part still readable.

#### Scenario: Provider down

- **WHEN** the provider errors during generation
- **THEN** the summary shows counts and blockers, a "Summary text unavailable" note, and an Admin can retry it

### Requirement: Regenerating is limited

Only an Admin MUST be able to regenerate a summary, at most 3 times per hour per Workspace.

#### Scenario: Fourth regenerate

- **WHEN** an Admin regenerates a fourth time within the hour
- **THEN** the answer is 429
