# Tasks

- [x] 1.1 BE Envelope for `/`, `/auth/health` and the notification list (AC4)
- [x] 1.2 BE `GET /workspaces/:wsId/audit`, Admin only, with tests (AC1)
- [x] 1.3 BE Notification writers: submit, invite, accept, role change (AC2). The decision writer moves to `review-decisions`
- [x] 2.1 FE `createNotificationsApi` and `createAuditApi` with `scripts/notifications-api.test.ts` (red first: no export `createAuditApi`)
- [x] 2.2 FE Audit screen, notifications screen, bell (AC1, AC3)
- [x] 3.1 FE Browser pass as Admin and as Head
- [ ] 4.1 Fresh-context review (schema-adjacent, writes). NOT DONE

## Validation

- Backend `npx vitest run` on notifications, invitation, members, membership, reports, workspace-reports, schedule, role-guards: 8 files, 184 tests, 184 pass. New: tests/notifications.test.ts, 13 tests. The tests were written after the code, so there is no red run; they were not mutation-checked.
- Backend `npx tsc --noEmit`: exit 0. `biome check --write` on touched files: clean.
- Frontend `npm test`: see the final run. 8 new tests in scripts/notifications-api.test.ts.
- Browser, local stack:
  - Admin /dashboard/settings/audit: the server rows (schedule change, joins, invitations, report submitted, workspace and space created) with the actor named, newest first. The old "1 audit entry on this device" line is gone from Settings.
  - Admin bell: "nothing unread" (was "3 unread" from samples).
  - A Staff member submitted through the API; the Head's bell showed "1 unread" and /dashboard/notifications listed "A report is waiting for you" linking to /dashboard/reports/5. Mark all read, reload: "Everything is read", the row stays, the bell shows nothing unread.
  - Not exercised: a failed list, the Admin notified for a headless Space (covered by a backend test), 390px.
- Found, not in scope (Backlog): for a Head, Home lists people who have submitted as "not submitted".
