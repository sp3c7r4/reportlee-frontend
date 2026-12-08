## 1. Tests first

- [x] 1.1 BE: `tests/job-lock.test.ts` covering AC1 to AC4 (red: module missing, then green)

## 2. Build

- [x] 2.1 BE: `src/helpers/job-lock.ts`
- [x] 2.2 BE: `idempotent-worker.ts` uses `runOnce`
- [x] 2.3 BE: `init.workers.ts` shutdown order; `base.worker.service.ts` drops its signal handlers
- [x] 2.4 BE: `ecosystem.config.cjs` cluster mode and `kill_timeout`

## Validation

Run 2026-12-03, in `backend/`.

- Red: `npx vitest run tests/job-lock.test.ts` failed to import `@/helpers/job-lock` before the module existed.
- Green: `tests/job-lock.test.ts` 6 of 6; with the mail suites, 4 files and 22 of 22.
- Mutation: changing the held-lock throw to a quiet return fails the "THROWS when another worker holds the lock" test.
- `npx tsc --noEmit`: no output (clean). `npx biome check --write` on the touched files: no diagnostics.
- `ecosystem.config.cjs` loads: `app-api cluster x2 kill=10000`, `app-workers fork x1 kill=30000`.
- Not run: the full backend suite, `npm run build`, and a real PM2 or Redis run. The shutdown order (AC5) is by reading, not by a test, because the entry point starts real connections.
- Fresh-context review (Gate 4) is owed: this changes data-write behaviour of a queue.
