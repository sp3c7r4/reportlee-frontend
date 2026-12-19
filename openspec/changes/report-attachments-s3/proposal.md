> **Status 2026-12-19: partly built, simpler than this spec.** Built (backend commit 728c79d and the checksum fix 9611c3b, frontend
> 33304b6): a signed upload under `reportlee/report-files/<userId>/`, a type and 10 MB check, the key stored on the report with an
> ownership check, a guarded `GET /reports/:id/attachments/download`, and the progress bar. **Still open from this spec:** the old
> `/upload/files/:key` download and delete routes still do not check the owner (a real hole), no `head` check that the object
> exists before submit, no tag and lifecycle cleanup for abandoned uploads, no cancel and retry, and the bucket CORS rule on
> staging and production. Re-cut this change to those items.

## Why

The Report form says "Files are not uploaded in this build". An attachment is stored as `{ name, size, type }` and the
bytes go nowhere, so the control promises something it cannot do. The backend already has `POST /upload/presigned`, but it
checks nothing: no size, no file type, no link to a Report, and `GET /upload/files/:key/download` and
`DELETE /upload/files/:key` do not check who owns the object, so any signed-in person who guesses a key can read or delete
another person's file.

Files must go from the browser straight to S3. The API signs a short-lived upload and never holds the bytes. That keeps
large files off the API instances (2 vCPU, 2 PM2 processes) and off the ALB.

## What changes

- **Direct upload:** the API issues a presigned `PUT` for one file. The browser uploads to S3 with progress, then saves the
  Report with the file's key. The server confirms the object exists, is the declared size and type, and belongs to the
  caller before it accepts the key.
- **Guarded download:** a new Report-scoped route returns a short-lived presigned `GET`. Only people who can read the Report
  can ask for it.
- **Closes the hole in the old routes:** `GET` and `DELETE /upload/files/:key` stop serving arbitrary keys.
- **Rules:** images (PNG, JPEG, WebP, GIF), PDF, Word, Excel, CSV and plain text. Up to 10 files per Report, 10 MB each.
  No SVG and no HTML.
- **Cleanup:** an uploaded file that is never attached to a saved Report expires on its own after one day (S3 lifecycle
  rule on an object tag).
- **Shared:** the same presign route serves the avatar upload in `account-profile` and the download of an export in
  `export-reports`, selected by a `purpose`.

## Capabilities

### New Capabilities
- `direct-uploads`: how a person uploads and downloads a file without the bytes passing through the API.

### Modified Capabilities
- None.

## Impact

- **Backend:** `src/modules/upload/*`, `src/modules/report/*` (attachment validation on draft, edit and submit),
  `src/services/storage.service.ts` (object checks, tagging). No migration: attachments already live in a JSON column and
  the new fields are additive.
- **Frontend:** `src/lib/attachments.ts` (new), `src/components/reports/submit-report.tsx`,
  `src/components/reports/report-view.tsx`, `src/lib/reports.ts` (attachment type).
- **Infra (`reportlee-infra`, modules/storage):** one S3 lifecycle rule. The bucket CORS rule already allows `PUT` from the
  app origins. Applied locally by the owner, targeted, never by CI.
- **Hosts:** the browser now talks to the bucket host. The Gate 3 network check must list it beside the API.
- **No new dependency.** No money.
