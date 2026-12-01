# Tasks

- [x] 1.1 FE Grep for references to the console and its samples: only the console itself, `WORKSPACES` in `src/data/viewer.ts`, and `scripts/super-admin.test.ts`
- [x] 1.2 FE Delete `src/app/super-admin`, `src/components/console`, the `WORKSPACES` sample, and `scripts/super-admin.test.ts` (AC1, AC2)
- [ ] 1.3 FE Record the platform role as a Backlog item in ROADMAP (batched with the other Backlog lines at the end)

## Validation

- `npm run build`: exit 0, 33 s. No route named super-admin in the output.
- `npx tsc --noEmit`: exit 0 (after the build regenerated `.next/types`; before it, stale generated types still named the deleted routes).
- `npm test`: 269 of 269 pass. The count fell from 274 because `scripts/super-admin.test.ts` (5 tests: the console must not import dashboard modules) was deleted with the code it guarded. No other test was changed.
- `curl localhost:3002/super-admin`: 404 (signed out). Signed-in roles hit the same missing route.
- Not exercised: a signed-in browser pass, since the route no longer exists for any role.
- Review: permissions-adjacent, so a fresh-context review is still owed. NOT DONE.
