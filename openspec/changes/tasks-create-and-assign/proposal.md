## Why

The Tasks page shows sample tasks from the browser (`SAMPLE_TASKS`, `localStorage`) in every view, "Everyone" included, and has no
way to create a task. QA asked for: create tasks on the Tasks page, a Self assigned option, and "Assigned by" and "Assigned
to" pickers that work in both directions ("I assign them" and "they assigned me"). 2026-12-14.

This change adds creation on top of `tasks-backend` (written, 0 of 11 tasks done), which only lets a Head or Admin raise a task
from a Report. The new product rules disagree with two of its decisions, so this change must be read with it:

| `tasks-backend` | New rule from QA | Effect |
|---|---|---|
| D1: a task always belongs to a Report (`report_id` not null) | A task can be created from the Tasks page with no Report | `report_id` becomes nullable |
| D3: Staff cannot create tasks, and Q1 left self-tasks open | Anyone can create a task for themselves, and record one a colleague gave them | Q1 is answered: yes |

## What changes

- A "New task" form on the Tasks page with three modes. Self assigned (one person, no pickers), or Assigned by + Assigned to.
- The two pickers list real Workspace members from `GET /workspaces/:id/members`, not the mock roster.
- The server decides who may create what. The pickers only narrow the choices.
- Every view of the board reads the server. The dummy rows, `localStorage` store and mock roster are deleted.
- Creation writes an audit line and notifies the assignee when someone else created it.

## Capabilities

### New Capabilities
- `task-creation`: who may create a task, in which mode, and what the pickers offer.

### Modified Capabilities
- None in `openspec/specs/`. `tasks-backend` is an unmerged change, so its D1 and D3 are amended in this change's design.

## Impact

- **STOP for approval: migration** (nullable `report_id`, soft delete column) and a **permission rule** (Staff may create).
- **Data finding:** the `tasks` table already exists on staging and production. `main`'s `0003_review.sql` created it, and our
  backend now carries that file. `tasks-backend`'s `0004_tasks.sql` (create table) is therefore not needed, only an `ALTER`.
- Backend: `src/modules/task/*` (from `tasks-backend`), routes, audit actions, notification kinds.
- Frontend: `src/lib/tasks.ts`, `src/components/tasks/*`, `src/data/tasks.ts` (sample data deleted).
- Fresh-context review required (permissions, writes).
- No new dependency. No money.
