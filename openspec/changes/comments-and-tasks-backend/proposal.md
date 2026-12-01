# Comments and tasks backend

## Why

Audit F-04, F-27, F-29. A discussion comment renders as posted but is never sent and no table exists. Tasks live
in localStorage while the copy says they come from review comments. Authors show as "Former member".

## What changes

- New tables `report_comments` and `tasks`, two modules, routes.
- Discussion, the task board and the Home tasks column read and write them; authors resolve from the roster.
- Supersedes the unbuilt `comments-and-tasks` change; archive that one when this lands.

## Capabilities

- New: `comments`. New: `tasks`

## Impact

- BE: two modules, one migration. FE: discussion, task board, Home. Fresh-context review (schema, writes).
