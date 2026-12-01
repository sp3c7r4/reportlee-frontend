# Review access parity

## Why

Audit F-07. `listForReview` scopes an Admin to the whole Workspace, but `ReportAccess.relation()` only lets
an Admin read a report when it has no Head or its author is a Head. The queue lists rows the Admin then
gets a 404 for.

## What changes

- One scope rule shared by `listForReview` and `relation`.
- A test that every row `listForReview` returns is readable by the same caller.

## Capabilities

- Modified: `reports`

## Impact

- BE only: `report-access.ts`, `report.service.ts`, tests. Permissions: needs fresh-context review.
- No response shape changes.
