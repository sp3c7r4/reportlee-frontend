# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Presigned `PUT`, not a presigned `POST` policy | A `POST` policy can cap the size inside S3, but it needs `@aws-sdk/s3-presigned-post`, a new dependency, and a stop for approval. The `PUT` plus a server `HeadObject` check gives the same guarantee for this size of file: the server deletes an object that is over the limit before it accepts the key |
| D2 | One route with a `purpose`: `report-attachment`, `task-completion`, `avatar`, `export` | The avatar and the export download reuse the same checks. Each purpose fixes its own prefix, size, types and who may ask. The caller never chooses a path |
| D3 | Key shape `<prefix>/uploads/<purpose>/<workspaceId or user>/<userId>/<nanoid>-<ts>.<ext>` | The caller's id sits in the path, so "is this key mine" is a string check done before any S3 call. `<prefix>` is `reportlee` plus `AWS_S3_KEY_PREFIX` on staging, already handled by `StorageService.k()` |
| D4 | Object tag `state=pending` at upload, `state=attached` once saved | A lifecycle rule can expire by tag. Nothing in the database needs to track orphans. The `PUT` is signed with `x-amz-tagging`, which the bucket CORS rule already allows (`x-amz-*`) |
| D5 | Attachment JSON becomes `{ id, key, name, size, type }`, no new table and no migration | The column is JSON and the change is additive. An old row without `key` stays readable and is shown as "not uploaded" |
| D6 | Verify at save, not at upload | The browser may never come back. The check that matters runs on draft save, edit and submit, in the report service, the single choke point that already validates content |
| D7 | Download is Report-scoped: `GET /reports/:id/attachments/:attachmentId/download` | Reuses `ReportAccess`, the rule that already decides who reads a Report. No key ever appears in a URL the client builds |
| D8 | `Content-Disposition: attachment` on every download | A file the browser would render (a PDF with script, an image with a payload) is saved, never opened inside the app origin |
| D9 | No malware scan in this change | Scanning needs GuardDuty Malware Protection for S3 or a worker. Recorded as a known limit; downloads are forced to save, and types are allowlisted |
| D10 | Upload progress uses `XMLHttpRequest` inside `src/lib/attachments.ts` | `fetch` cannot report upload progress. The component still never calls the network |

## Backend

All answers use the envelope `{ timestamp, status, success, data | error }`.

### `POST /upload/presigned`

- Guards: `jwt.validateToken`, then `requireCaller`, then Zod (`ZodEngine.validate.body`) before any database read, then
  for `report-attachment`: the caller is a Member of the Workspace that owns `periodId` and may author (Staff, Head,
  Admin). A non-member gets 404.
- Body: `{ purpose: "report-attachment" | "task-completion" | "avatar" | "export", filename: string (1..255),
  contentType: string, size: int (1..10485760), periodId?: string, taskId?: string }`. `periodId` is required for
  `report-attachment`, `taskId` for `task-completion` (the caller must be its assignee). `avatar` accepts images only and
  at most 2 MB. `export` is issued only by the export worker for its own result and is not callable by a browser (403).
- 201:

```json
{
  "uploadUrl": "https://<bucket>.s3.us-east-1.amazonaws.com/reportlee/uploads/report-attachment/3/6/abc-1796.pdf?X-Amz-...",
  "method": "PUT",
  "headers": { "Content-Type": "application/pdf", "x-amz-tagging": "state=pending" },
  "key": "reportlee/uploads/report-attachment/3/6/abc-1796.pdf",
  "expiresAt": "2026-12-08T10:45:00.000Z",
  "maxBytes": 10485760
}
```

- Errors: 400 (size, type, extension mismatch, missing `periodId`), 401, 404 (period not in the caller's Workspaces), 429
  (30 per hour per user, counted in Redis like the login throttle).
- Existing callers: none in the frontend. The old `{ url, key, bucket, publicUrl }` shape and `folder` field are replaced.

### Report writes

`PATCH /reports/draft`, `PATCH /reports/:id`, `POST /reports/:id/submit` accept `attachments: { key, name, size, type }[]`
(max 10). For each new key the report service runs `StorageService.head(key)` and checks: key starts with the caller's own
upload path for that Workspace; object exists; `ContentLength` equals `size` and is at most 10 MB; `ContentType` equals
`type`. A failure answers 400 `{ attachments: "<message>" }` and deletes an oversize object. A passing key gets
`state=attached` and an `id`. Keys already on the Report are kept without a new check.

### `GET /reports/:id/attachments/:attachmentId/download`

- Guards: `jwt.validateToken`, `requireCaller`, Zod params, then `ReportAccess` (author, Head of the Space, Admin).
- 200: `{ "url": "https://...?X-Amz-...&response-content-disposition=attachment...", "expiresAt": "..." }`, five minutes.
- Errors: 401, 404 (no access, no such attachment, or no `key`).

### `GET` and `DELETE /upload/files/:key`

Keep the routes, add an ownership check: the key must contain `/<callerUserId>/`. Anything else is 404.

## Data

No table, column, enum or index change, and no migration. `reports.attachments` stays a JSON column. The element shape
gains `id` and `key`. Reads treat a missing `key` as a legacy row.

## Frontend

- Screens: `submit-report.tsx` (add, progress, retry, remove), `report-view.tsx` (names with a Download link, or a note for
  a legacy row).
- States per file row: `queued`, `uploading` (percent), `uploaded`, `failed`, `removed`. Empty, loading and error states
  stay.
- `src/lib/attachments.ts`, plain functions with tests: `checkFile(file, existing)` (type, size, count, extension),
  `requestUpload(...)`, `putToStorage(url, headers, file, onProgress, signal)`, `downloadLink(reportId, attachmentId)`.
- Calls: `POST /upload/presigned`, the `PUT` to the returned URL, the existing report saves, `GET
  /reports/:id/attachments/:attachmentId/download`.
- Types that change: `Attachment` in `src/lib/reports.ts` and `src/data/reports.ts` gains `id` and `key`. Search for every
  copy before editing.
- Hosts: the bucket host is now called from the browser. Update the Gate 3 network check wording.

## Infra

`reportlee-infra/modules/storage/main.tf`: add `aws_s3_bucket_lifecycle_configuration` with a rule that expires objects
tagged `state=pending` after 1 day and aborts incomplete multipart uploads after 1 day. CORS already allows `PUT` and
`x-amz-*` from the app origins and `localhost:3000/3002`. Confirm `staging.reportlee.app` is in `allowed_origins`. Applied
by the owner with a targeted apply.

## Rejected

- Uploading through the API: holds bytes on 2 vCPU instances and adds 10 MB bodies to the ALB.
- Presigned `POST` with `content-length-range`: needs a new dependency (D1). Revisit if abuse appears.
- A separate `report_attachments` table: needs a migration and a stop. The JSON column is enough for 10 files.
- Making the bucket public or serving through the CDN: a Report is private. Downloads are signed.

## Order of work

Infra lifecycle rule (owner applies), then backend (storage helpers, presign route, report validation, download route,
ownership fix), then frontend. The backend is backward compatible: old Reports and old clients keep working.

## Acceptance checks

- AC1 A 2 MB PDF uploads straight to S3, the Report saves, reload still lists it, and its Download link saves the file.
- AC2 The API logs show no request carrying the file body.
- AC3 A key from another user, a missing key, a wrong size and a wrong type are each refused with 400 on `attachments`.
- AC4 Another Staff member and another Space's Head get 404 on download.
- AC5 `GET` and `DELETE /upload/files/<another user's key>` answer 404.
- AC6 The 31st upload URL in an hour answers 429.
- AC7 An abandoned upload carries `state=pending` and the lifecycle rule exists in Terraform.
- AC8 A failed upload shows Retry and Remove and never marks the file saved.
- AC9 A legacy attachment with no key shows its name and "not uploaded", with no link.
