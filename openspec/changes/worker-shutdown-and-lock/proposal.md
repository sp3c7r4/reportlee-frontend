## Why

The email worker can mark an email as sent when nothing was sent. A worker killed mid-send leaves its job lock behind for 5 minutes, BullMQ re-queues the job, the next worker sees the lock and returns success, and the job is counted as done. Scaling in to a fleet of 1 to 3 instances and deploying with PM2 both kill workers routinely, and the worker entry point closes Redis before in-flight jobs finish, which makes it more likely.

## What Changes

- A job another worker holds is retried, never counted as done.
- A finished job leaves a 24-hour done marker, so a re-delivered job is not sent twice.
- The lock lasts 60 seconds, shorter than the email queue's 75-second retry window.
- The worker entry point stops the workers and lets running jobs finish before it closes Redis; the base worker no longer registers a competing signal handler.
- PM2: the API runs in cluster mode (two fork processes cannot share a port), and both apps get a `kill_timeout`.

## Capabilities

- New: `background-jobs`.

## Impact

Backend only (`backend/`): `src/helpers/job-lock.ts` (new), `src/bases/services/idempotent-worker.ts`, `src/bases/services/base.worker.service.ts`, `app/init.workers.ts`, `ecosystem.config.cjs`, `tests/job-lock.test.ts`. No schema, no API, no dependency, no frontend change. Backward compatible: a job already in the queue is handled the same way.
