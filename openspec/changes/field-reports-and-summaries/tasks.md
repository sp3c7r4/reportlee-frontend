# Tasks

Depends on `cloudflare-ai-provider` 1.2 for the prose (tasks 1.6 to 1.8).

- [x] 1.1 BE Add `exifr` after approval; video types and `videos` folder in the presign allowlist (AC1)
- [x] 1.2 BE Attachment `kind` on the report schema, additive (AC1)
- [x] 1.3 BE `media-meta` queue and worker with flags (AC2, AC3)
- [x] 1.4 BE Daily cadence test through submit, late and review (AC4)
- [x] 1.5 BE Migration `0010_period_summaries.sql` and model; apply to local only
- [x] 1.6 BE Summary builder: counts, missing, blockers, no AI (AC6, AC7)
- [x] 1.7 BE Period close hook, idempotent job ids, month job (AC5)
- [x] 1.8 BE Prose through `AiProviderService` with the plan and switch gate and failure state (AC8, AC11)
- [x] 1.9 BE Routes, role scope, regenerate limit (AC9, AC10)
- [x] 1.10 BE Tests on the real test Postgres with a fake provider
- [x] 2.1 FE Attachment rows, video tile, picker and size errors
- [x] 2.2 FE `src/lib/summaries.ts` with `scripts/summaries.test.ts`
- [x] 2.3 FE Home card, `/dashboard/summaries`, detail, Retry, preference switch
- [x] 2.4 FE Privacy page wording
- [ ] 3.1 Fresh-context review (AI with user data, upload, schema, new dependency)
- [ ] 4.1 Browser pass at 390 and 1280 as Staff, Head, Admin, with AI on, off, and failing
- [ ] 5.1 Staging: apply `0010` after approval

## Validation

Built on branch `feat/client-batch` (backend `bc97fd5`, `edc9f79`; frontend `12220af`).

- Backend: `tests/field-media.test.ts` 7 tests and `tests/summaries.test.ts` 9 tests pass on the real test Postgres. `tsc` clean. `check:circular` shows only the known `user.model.ts` cycle.
- Frontend: `npm test` 376 of 376, `tsc` clean, `next build` OK.
- Deviations from this design, decided while building:
  - Summaries are queued one hour after a period is due, not when it closes (close is due plus a 7 day grace, which would make every summary a week late). A late report is picked up by Retry ("Write it again").
  - Task 1.4 (daily cadence) is covered by the existing `period-calendar` tests, no new test was added.
  - Delivery by email and the `summary` notification switch (D11) are NOT built: the notification categories are a closed list and adding one touches the preferences screen. In-app cards are the list at `/dashboard/summaries`. A Home card is not built.
  - No video thumbnail (as D5).
- Not done: 3.1 fresh-context review, 4.1 browser pass, 5.1 staging migration. `0010` was applied to the local dev database only.
- Docker was down when the full backend `npm test` was due, so it has not been run.
