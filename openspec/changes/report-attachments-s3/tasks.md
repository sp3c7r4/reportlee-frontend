# Tasks

- [ ] 1.1 BE `StorageService`: `head`, `setTags`, `delete` helpers and a `presignPut` that signs `x-amz-tagging` (test against the local MiniStack S3 on :4566)
- [ ] 1.2 BE `POST /upload/presigned` with `purpose`, size and type allowlist, extension check, Redis throttle (AC3, AC6)
- [ ] 1.3 BE Report service: attachment verification on draft, edit and submit, with the key ownership check (AC3)
- [ ] 1.4 BE `GET /reports/:id/attachments/:attachmentId/download` using `ReportAccess` (AC4, AC9)
- [ ] 1.5 BE Ownership check on `GET` and `DELETE /upload/files/:key` (AC5)
- [ ] 1.6 BE Tests: service and HTTP route for each scenario in the spec, wrong role and other user's data included
- [ ] 2.1 INFRA Lifecycle rule for `state=pending` and CORS origin check (owner applies, targeted) (AC7)
- [ ] 3.1 FE `src/lib/attachments.ts` with `scripts/attachments.test.ts`
- [ ] 3.2 FE `submit-report.tsx`: file rows, progress, cancel, retry, remove, Submit disabled while uploading (AC1, AC8)
- [ ] 3.3 FE `report-view.tsx`: Download link and the legacy note (AC9)
- [ ] 3.4 FE Update the `Attachment` type in every copy
- [ ] 4.1 Local pass with the real MiniStack bucket as Staff, Head and Admin, then staging with the real bucket (AC1, AC2)
- [ ] 5.1 Fresh-context review (file upload and storage is on the review list in AGENTS.md)

## Validation

Not run. This is a spec.
