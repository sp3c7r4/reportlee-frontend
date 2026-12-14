# Tasks

- [ ] 0.1 Approval: migration `0005` and the Staff-may-create rule
- [ ] 0.2 Answer Q1 (picker rule for Admins)
- [ ] 1.1 BE Migration `0005_tasks_personal.sql` (nullable `report_id`, `deleted_at`), hand written, idempotent
- [ ] 1.2 BE Task module from `tasks-backend` (model, repository, `TaskAccess`, list, patch), reusing the existing table
- [ ] 1.3 BE `POST /tasks` with both modes, Zod, party rule, audit and notification (AC1 to AC3, AC6)
- [ ] 1.4 BE Tests against the real test Postgres: each scenario, wrong role, outsider, bad body
- [ ] 2.1 FE `src/lib/tasks.ts` against the API, delete sample data and `localStorage` store, with tests
- [ ] 2.2 FE New task dialog: mode switch, pickers from the real roster (AC4)
- [ ] 2.3 FE Every board view reads the server, empty and error states (AC5)
- [ ] 3.1 Browser pass as Admin, Head, Staff on the local stack, then staging
- [ ] 4.1 Fresh-context review (permissions, writes)
