# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Preferences stay in the existing `users.preferences` jsonb, under a new `categories` key | The column and the `PUT /user/profile` route exist; the audit's "needs a route" and "needs a column" were wrong |
| D2 | Own-user only: the id comes from the token, as `PUT /user/profile` already does | No ownership parameter to forge |
| D3 | The effective date shown is the server's `effectiveFrom` | Removes the stale hardcoded date |

## Backend

- `PUT /user/profile`: existing guards (`jwt.validateToken`, Zod `updateUserSchema`). New optional `preferences.categories { decisions, comments, tasks, summaries }`, all booleans; a non-boolean is 400; an unknown category is dropped by Zod. 200 `{ user }` as before.
- The controller now reads the validated body (`validatedBody`), not the raw JSON, so a key the schema does not know cannot reach the row. The service merges `notifications` and `categories` one level deep.
- `GET /user/profile`: unchanged; `user.preferences.categories` appears once set.
- `GET` and `PUT /workspaces/:wsId/schedule`: unchanged (jwt, caller, M, R(admin) for PUT, Z).

## Data

No migration. No column, enum value or index. `IUserPreferences` gains an optional `categories`.

## Frontend

- States: loading, ready, saving, saved, failed.
- Calls: `GET` and `PUT /workspaces/:id/schedule`, `GET` and `PUT /user/profile`.
- Types: `ServerSchedule`, `CategorySwitches`, `NotificationSwitch` in `src/lib/settings.ts`. The PUT body carries only the keys the cadence uses (`scheduleBody`).

## Rejected

- A new `PATCH /user/preferences` route and a column: both already exist in another form.
- A `user_preferences` table: overkill.
- Keeping localStorage as a cache.

## Order of work

Migration, backend with tests, client, screens.

## Acceptance checks

- AC1 Save schedule sends PUT and a reload shows it.
- AC2 A toggle persists across reload.
- AC3 Staff PUT schedule returns 403.
- AC4 A non-boolean switch returns 400, and an unknown category is not stored.
