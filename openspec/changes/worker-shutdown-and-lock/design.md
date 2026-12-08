## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `runOnce(redis, key, work)` in `src/helpers/job-lock.ts`, taking a minimal Redis interface | The behaviour is testable without a worker or a Redis server |
| D2 | A held lock throws `JobLockHeldError` | Returning quietly counted the job as done though nothing was sent |
| D3 | Lock TTL 60s, done marker 24h | Retries back off 5+10+20+40s (75s); the lock must expire inside that. 24h covers any stalled re-delivery |
| D4 | The entry point (`init.workers.ts`) owns shutdown; the base worker registers no handlers | Two SIGTERM handlers raced: one closed Redis and exited while jobs ran |
| D5 | `app-api` cluster mode, `kill_timeout` 10s (API) and 30s (worker) | Fork mode with 2 instances makes both bind port 5000; 30s sits above the 25s guard |

## Backend

No endpoint. Worker process only.

## Data

No backend table change. Redis keys: `job:lock:<key>` (60s), `job:done:<key>` (24h).

## Frontend

No frontend change.

## Rejected

- Extending the lock while a job runs: email sends take seconds; add a heartbeat only for a long job.
- Deleting the lock only on failure and keeping it on success: the done marker is clearer and expires.

## Order of work

Tests (red), `job-lock.ts`, wire the worker, shutdown, PM2 config.

## Acceptance checks

- AC1: a held lock is retried, not counted done.
- AC2: a finished job is skipped.
- AC3: a failed job releases the lock and runs again on retry.
- AC4: the lock outlives no retry window.
- AC5: shutdown stops the worker before Redis closes.
