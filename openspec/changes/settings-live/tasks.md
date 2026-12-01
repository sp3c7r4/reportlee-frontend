# Tasks

- [x] 1.1 BE Dropped: no migration needed, `users.preferences` exists
- [x] 1.2 BE Tests then category switches on `PUT /user/profile` (AC2, AC4), red first: "Cannot read properties of undefined (reading 'categories')"
- [x] 2.1 FE `src/lib/settings.ts` calls and `scheduleBody`, with `scripts/settings-api.test.ts` (red first: no export `createSettings`)
- [x] 2.2 FE Settings screen: load, save, server date, error and retry (AC1, AC3)
- [x] 2.3 FE Notification preferences screen (AC2)
- [x] 3.1 FE Browser pass as Admin
- [ ] 4.1 Fresh-context review (writes). NOT DONE

## Validation

- Backend `npx vitest run tests/user-preferences.test.ts tests/user-sanitize.test.ts tests/user-role-grant.test.ts tests/signup-member-role.test.ts`: 4 files, 26 tests, 26 pass (4 new).
- Backend `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean, diff 25 lines.
- Frontend `npm test`: see the final run below. 7 new tests in scripts/settings-api.test.ts.
- Browser as Admin (qa-staff@example.com), local stack:
  - Settings loaded Weekly, Monday 17:00 UTC from GET /workspaces/3/schedule.
  - Changed the day to Friday, Save schedule: PUT /workspaces/3/schedule [200], notice "Saved. It takes effect from Mon, 7 Dec 2026." Reload showed Friday and "Fridays at 17:00".
  - Notification preferences: switched Decisions off, reloaded, still off; Comments and Tasks still on.
  - Not exercised: a refused save (a Head cannot see the screen), an offline failure, 390px.
- The local "schedule.change" audit write is gone from the screen. The server writes the audit row.
