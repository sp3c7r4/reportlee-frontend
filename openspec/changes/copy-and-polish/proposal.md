# Copy and polish

## Why

Audit F-17, F-21, F-23, F-26, F-28, F-30, F-31, F-32, F-33, F-35. A set of small copy, type and consistency faults.

## What changes

- F-17 the Spaces screen says a Workspace can have up to 50 Spaces (the only cap in code).
- F-21 the invitation type follows the API: `expired` is the server's answer, and the "7 day window" guess is gone.
- F-23 the assistant switch says "Not on this plan." instead of listing AI drafting as included.
- F-26 an unknown key in a strict body is reported under its own name, not under an empty string.
- F-28 "1 member", not "1 members".
- F-31 the upload folder error names the folders that are allowed.
- F-32 the root `AGENTS.md` is corrected where the tree proves it wrong.
- F-33 was fixed inside `submit-report-live` (the form shows the Space template, or no KPI rows).
- F-30 (onboarding can invite a Head) is NOT done: the onboarding files carry another in-flight change by the owner, and the rules say to stop on a second change touching the same file. Backlog.
- F-35 stays Backlog (dev-only, unverified in a production build).

## Capabilities

- New: `polish`

## Impact

- FE and BE small edits. No migration. Self-review.
