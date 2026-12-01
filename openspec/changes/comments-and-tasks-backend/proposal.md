# Comments and tasks backend

## Why

Audit F-04, F-27, F-29. A discussion comment renders as posted but is never sent and no table exists.
Authors show as "Former member". The Tasks screen says follow-ups come from a review comment, but
tasks live in localStorage.

## What changes

- New table `report_comments`, a `comment` module, and `GET` and `POST /reports/:id/comments`.
- The Report page reads and writes the thread through the API; authors are named by the server.
- Scope cut, recorded here: the **tasks** table and routes are NOT built in this change. The
  "Raise a task from this" button, which created a device-only task and said it was on the board,
  is removed, and the Tasks screen says plainly that follow-ups are kept on this device. Tasks go
  to the Backlog as their own change, because the task board, Home column and the Report page all
  need rewiring together.
- Supersedes the unbuilt `comments-and-tasks` change for the comments half.

## Capabilities

- New: `comments`

## Impact

- BE: one module, migration `0003_report_comments.sql` (new table only). FE: discussion, report view, task board copy.
- Fresh-context review (schema, writes).
