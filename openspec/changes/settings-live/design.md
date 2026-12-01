# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Preferences are a jsonb column on `users`, validated by a Zod allowlist of keys | No new table for a few booleans |
| D2 | Own-user only: the id comes from the token | No ownership parameter to forge |
| D3 | The effective date shown is the server's `effectiveFrom` | Removes the stale hardcoded date |

## Backend

- `GET /user/preferences`: `jwt.validateToken`; 200 `{ preferences }`; 401.
- `PATCH /user/preferences`: `jwt.validateToken`, Zod (allowlisted boolean keys, strict); 200 `{ preferences }`; 400 field errors; 401.
- `PUT /workspaces/:wsId/schedule`: unchanged (jwt, M, R(admin), Z).

## Data

- Table `users`, new nullable column `preferences jsonb`. Migration `0003_user_preferences.sql`
  (the number is checked against the highest file at build time), idempotent `ADD COLUMN IF NOT EXISTS`. No enum, no index.

## Frontend

- States: loading, ready, saving, saved, failed.
- Calls: `GET` and `PUT /workspaces/:id/schedule`, `GET` and `PATCH /user/preferences`.
- Types: `SchedulePolicy` and `NotificationPreferences` in `src/lib/settings.ts`.

## Rejected

- A `user_preferences` table: overkill.
- Keeping localStorage as a cache.

## Order of work

Migration, backend with tests, client, screens.

## Acceptance checks

- AC1 Save schedule sends PUT and a reload shows it.
- AC2 A toggle persists across reload.
- AC3 Staff PUT schedule returns 403.
- AC4 An unknown preference key returns 400.
