# Tasks

- [ ] 1.1 BE Service `reopen` in one transaction with a row lock (AC1, AC6)
- [ ] 1.2 BE Route `POST /reports/:id/reopen`, Zod schema, messages (AC2)
- [ ] 1.3 BE Reviewer check reuse and the 409 cases (AC3, AC4, AC5)
- [ ] 1.4 BE Notification `report.reopened` and audit action
- [ ] 1.5 BE Tests against the real test Postgres: guard, wrong role, other user's data, bad body, happy path, race
- [ ] 2.1 FE `src/lib/review.ts` `reopen` with `scripts/review.test.ts`; remove the "not available yet" branch
- [ ] 2.2 FE Approved tab dialog and Report page wording (AC7)
- [ ] 2.3 FE Mirror the notification kind and event kind
- [ ] 3.1 Browser pass as Head, Admin (with and without a Head) and Staff on the local stack
- [ ] 4.1 Fresh-context review (permissions, data writes)

## Validation

Not run. This is a spec.
