# Tasks

- [ ] 0.1 STOP for approval: touches auth, sessions and account deletion
- [ ] 1.1 BE Profile update validation and caller-only rule (AC1)
- [ ] 1.2 BE Avatar JSON form with key checks, delete of the old object, `DELETE /user/avatar` (AC2)
- [ ] 1.3 BE Password change ends other sessions and throttles wrong tries (AC3, AC4)
- [ ] 1.4 BE Session revoke ownership check (AC5)
- [ ] 1.5 BE Account delete: password, last-Admin 409, sole-Member Workspace close, session wipe (AC6, AC7)
- [ ] 1.6 BE Tests against the real test Postgres: guard, wrong user's data, bad body, happy path for every route
- [ ] 2.1 FE `src/lib/account.ts` with `scripts/account.test.ts`
- [ ] 2.2 FE Profile screen with the five sections and their states
- [ ] 2.3 FE Menu links, mirrored `LAST_ADMIN` code and extended `CurrentUser` (AC8)
- [ ] 3.1 Browser pass as Admin, Head and Staff on the local stack, including a second device for AC3 and AC5
- [ ] 4.1 Fresh-context review (auth, sessions, data deletes, file upload)

## Validation

Not run. This is a spec.
