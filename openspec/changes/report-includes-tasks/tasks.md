# Tasks

- [ ] 0.1 Approval: migration `0006` and the additive `tasks` field on the Report JSON
- [ ] 1.1 BE Migration `0006_report_tasks_snapshot.sql`
- [ ] 1.2 BE Build the snapshot in `ReportService.submit` in the same transaction (AC1, AC2)
- [ ] 1.3 BE Return `tasks` on report reads, `[]` for old reports (AC5)
- [ ] 1.4 BE Tests against the real test Postgres: open, completed in cycle, completed before, none, later change
- [ ] 2.1 FE Mirror the type, with tests
- [ ] 2.2 FE Report form shows the included tasks (AC3)
- [ ] 2.3 FE Report page and review row show the Tasks section (AC4)
- [ ] 3.1 Browser pass as Staff and as a reviewer on the local stack, then staging
- [ ] 4.1 Fresh-context review (writes, reports)
