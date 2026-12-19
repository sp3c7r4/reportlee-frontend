# Tasks

- [ ] 1.1 BE Migration `0007_platform_audit.sql` and the model; apply to local only (AC8)
- [ ] 1.2 BE `src/modules/platform/` audit service with the action union, and a no-secrets test (AC8)
- [ ] 1.3 BE `POST /admin/auth/login`, `/verify`, `/refresh`, `/logout` with throttle, challenge token, OTP mail (AC1, AC2, AC6)
- [ ] 1.4 BE `requirePlatformAdmin` guard with the live role read and the idle clock; apply at the `/admin` router; a test that enumerates routes (AC3, AC4)
- [ ] 1.5 BE Operators: list, grant, revoke with the transaction and lock (AC4, AC5)
- [ ] 1.6 BE `GET /admin/audit` with cursor paging
- [ ] 1.7 BE `scripts/grant-platform-admin.ts` with the production refusal (AC10)
- [ ] 1.8 BE Tests on the real test Postgres: guard, wrong role, uniform answers, bad body, race on last operator
- [ ] 2.1 FE `src/lib/admin/client.ts` with its own token store, plus `scripts/admin-client.test.ts`
- [ ] 2.2 FE `/admin/login` two steps, states, notices (AC1, AC2, AC6)
- [ ] 2.3 FE `(admin)` layout, redirect before render, frame and sidebar (AC3)
- [ ] 2.4 FE Operators and Audit screens with loading, empty and error states
- [ ] 2.5 FE Headers, `robots.txt`, and `scripts/admin-isolation.test.ts` (AC7, AC9)
- [ ] 3.1 Browser pass: operator, Workspace Admin, Staff, signed out; console and network clean
- [ ] 4.1 Fresh-context review, three lanes (auth, permissions, schema; one lane runs commands)
- [ ] 5.1 Staging: apply `0007` and run the script for the first operator (needs approval)

## Validation

Not run. This is a spec.
