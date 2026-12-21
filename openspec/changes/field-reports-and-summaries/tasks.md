# Tasks

Depends on `cloudflare-ai-provider` 1.2 for the prose (tasks 1.6 to 1.8).

- [ ] 1.1 BE Add `exifr` after approval; video types and `videos` folder in the presign allowlist (AC1)
- [ ] 1.2 BE Attachment `kind` on the report schema, additive (AC1)
- [ ] 1.3 BE `media-meta` queue and worker with flags (AC2, AC3)
- [ ] 1.4 BE Daily cadence test through submit, late and review (AC4)
- [ ] 1.5 BE Migration `0010_period_summaries.sql` and model; apply to local only
- [ ] 1.6 BE Summary builder: counts, missing, blockers, no AI (AC6, AC7)
- [ ] 1.7 BE Period close hook, idempotent job ids, month job (AC5)
- [ ] 1.8 BE Prose through `AiProviderService` with the plan and switch gate and failure state (AC8, AC11)
- [ ] 1.9 BE Routes, role scope, regenerate limit (AC9, AC10)
- [ ] 1.10 BE Tests on the real test Postgres with a fake provider
- [ ] 2.1 FE Attachment rows, video tile, picker and size errors
- [ ] 2.2 FE `src/lib/summaries.ts` with `scripts/summaries.test.ts`
- [ ] 2.3 FE Home card, `/dashboard/summaries`, detail, Retry, preference switch
- [ ] 2.4 FE Privacy page wording
- [ ] 3.1 Fresh-context review (AI with user data, upload, schema, new dependency)
- [ ] 4.1 Browser pass at 390 and 1280 as Staff, Head, Admin, with AI on, off, and failing
- [ ] 5.1 Staging: apply `0010` after approval

## Validation

Not run. This is a spec.
