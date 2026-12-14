# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Same endpoint and worker as `export-reports`, with `kind: "reports" or "audit"` | One pipeline, one signed download, one cleanup rule |
| D2 | Admin only | Audit rows name people and actions across every Space. Same reason as `export-reports` D6 |
| D3 | Audit rows are read through the existing audit reader with cursor paging, never one big query | A large log must not tie up an API process |
| D4 | The plan gate is read from `entitlements.ts` on the server too, not only hidden in the UI | Hiding a button is not a rule |
| D5 | A requested audit export writes the audit action `export.requested` | Exports are themselves sensitive events |
| D6 | The buttons render by state: working, plan upgrade, or not an Admin, never a bare disabled button | QA's complaint was a grey button with no reason |

## Backend

`POST /workspaces/:wsId/exports` from `export-reports` gains `kind`. Guards: `jwt.validateToken`, Admin role guard, plan check for
`kind: "audit"`, Zod. Answers as in `export-reports`, plus 403 with the message "Audit export is not on this plan".

## Data

No migration. Export state stays in Redis for seven days.

## Frontend

`settings-screen.tsx`: replace the hard `disabled` buttons with the three states. `src/lib/exports.ts` gains `kind`. The existing
"Exports are not available yet" copy is removed.

## Rejected

- Enabling the buttons first and building later. A button that does nothing is worse than a grey one.
- Exporting the audit log in the browser from the 50 rows the screen holds. It would be incomplete.

## Order of work

`export-reports` backend, then the audit kind, then the Settings buttons.

## Acceptance checks

- AC1 An Admin on a qualifying plan gets a downloadable audit file for a date range.
- AC2 A Head or Staff member sees no export buttons and the reason.
- AC3 An Admin on a lower plan sees the Audit file button name the plan, and the API refuses with 403.
- AC4 No secret or one time code appears in the file.
- AC5 A request writes `export.requested`.

## Open questions

- **Q1:** is the audit file really Enterprise only? `entitlements.ts` and the landing page say yes, and the product has no billing yet.
  Default taken: gate it as the code says. Tell me if QA expects it for everyone.
