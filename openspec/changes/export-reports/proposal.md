> **Status 2026-12-19: mostly built.** The export queue, worker, bucket file, signed download, formula neutralising, audit lines and the
> Settings panel exist (`export-audit-file`, backend `feat/tasks-exports`, not yet deployed). Check this spec against that code
> before building anything: the code allows one active export per Workspace and five a day, and gates the audit file to Enterprise.
> Decide whether to archive this change.

## Why

Settings shows "Export reports: Not available yet" for both CSV and JSON. An organisation that wants its reports in a
spreadsheet, for an audit or before leaving, has no way to get them. Data the customer put in must be able to leave.

## What changes

- A Workspace Admin asks for an export of a date range in CSV or JSON. The request returns at once and a worker builds the
  file in the background, so a large Workspace never ties up an API process.
- The file is stored in the shared bucket under an `exports/` prefix and downloaded with a short-lived signed link. It is
  deleted after seven days.
- The Settings screen shows the export's state (queued, building, ready, failed) and a Download button when it is ready.
- The export is safe to open in a spreadsheet: cells that start with `=`, `+`, `-` or `@` are neutralised.
- Every request writes an audit line.

## Capabilities

### New Capabilities
- `report-export`: getting a Workspace's Reports out as a file.

### Modified Capabilities
- None.

## Impact

- **Backend:** new `src/modules/export/*`, a BullMQ queue `export` in `src/services/queues`, a worker in
  `src/services/workers` registered in `app/init.workers.ts`, audit actions, notification kind `export.ready`.
- **No migration.** Export state lives in Redis for seven days. The durable record is the audit log.
- **Infra:** S3 lifecycle rule to expire `exports/` after 7 days (same Terraform file as `report-attachments-s3`).
- **Frontend:** `src/lib/exports.ts` (new), `src/components/settings/settings-screen.tsx`.
- **Uses `report-attachments-s3`** for the signed download. No new dependency.
- No money. Not a paid feature in this change; see Q2 in the design.
