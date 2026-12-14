## Why

Settings, Exports shows "Export reports" and "Audit file" as grey buttons: `disabled` with "Not available yet" in
`settings-screen.tsx`, whatever the plan or role. The backend has no export route. QA asked why they are greyed. 2026-12-14.

`export-reports` is already specced (0 of 12 tasks done) and covers the reports file. It says nothing about the audit file, and it
does not say the Settings buttons come alive.

## What changes

- Build `export-reports` as written. This change does not repeat it.
- Add the audit file to the same export pipeline: an Admin asks for the audit log of a date range in CSV or JSON.
- Enable the two Settings buttons for an Admin. A person who may not export sees the reason on the button, never a silent grey.
- The audit file is plan gated as the product already says (`auditExport` needs Enterprise in `entitlements.ts`, and the landing page
  lists it on the top plan only). The reports file stays on every plan.

## Capabilities

### New Capabilities
- `audit-export`: getting a Workspace's audit log out as a file.

### Modified Capabilities
- None. `report-export` is an unmerged change.

## Impact

- **Depends on `export-reports`** (queue, worker, signed download, Settings dialog). Build that first.
- **No migration.** Same Redis state as `export-reports`.
- Backend: audit rows reader, one more `kind` on the export request, audit action `export.requested` for kind `audit`.
- Frontend: `settings-screen.tsx` (buttons), `src/lib/exports.ts`.
- Fresh-context review required (personal data leaving the system, plan gate).
- No new dependency. No money. **A plan gate is a product decision, see Q1.**
