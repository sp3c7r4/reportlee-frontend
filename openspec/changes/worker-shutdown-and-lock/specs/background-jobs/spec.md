# background-jobs capability

## Purpose

Background jobs (the email queue) run exactly once in effect, across retries and across every instance, and are never reported as done when they did not run.

## ADDED Requirements

### Requirement: A job runs once across workers and retries

A worker MUST hold a lock for the job's idempotency key while it works, and MUST record the job as done after it succeeds.

#### Scenario: Two workers pick up the same job
- **WHEN** a second worker receives a job whose lock another worker holds
- **THEN** the second worker fails the attempt so the queue retries it, and does not report success

#### Scenario: A finished job is delivered again
- **WHEN** a job whose done marker exists is delivered again
- **THEN** it is skipped without running

#### Scenario: The work fails
- **WHEN** the work throws
- **THEN** the lock is released and no done marker is written, so the retry runs the work

#### Scenario: Another worker finishes while this one waits for the lock
- **WHEN** a worker takes the lock and the done marker now exists
- **THEN** it skips the work

### Requirement: A dead worker cannot starve its job

The lock MUST expire before the queue's last retry.

#### Scenario: A worker is killed mid-job
- **WHEN** a worker dies holding the lock
- **THEN** the lock expires within 60 seconds and a retry runs the job

### Requirement: Shutdown finishes running jobs first

On SIGTERM or SIGINT the worker process MUST stop taking jobs, wait for running jobs, then close Redis, and MUST exit anyway after 25 seconds.

#### Scenario: Scale-in or deploy during a send
- **WHEN** the process receives SIGTERM while a job is running
- **THEN** the job completes and releases its lock before Redis closes
