## Why

There is no way for Reportlee's own staff to sign in and run the product. `/super-admin` was removed (`platform-console-gate`)
because no platform role could be checked. The database already has the role: `user_roles.role = 'admin'` is the platform
role (a Workspace role lives on the Membership and is a different thing), and the API already has `requireAdmin` and
`PATCH /user/:id/role`. What is missing is a sign-in page for it, a guarded API surface, a platform audit trail, and a
shell for the screens that follow. The first screen it hosts is the blog (`blog-cms`).

## What changes

- A separate sign-in at `/admin/login`, outside the Workspace dashboard, for platform admins only. Password, then a
  one-time code by email.
- New API prefix `/admin` with its own guard: a valid token AND a live check of the platform role in the database on every
  request (never read from the token).
- A shell at `/admin` with a sidebar (Blog now; Workspaces and Operators listed as "Next"), a sign out, and a session that
  ends after 30 minutes idle.
- A platform audit log (`platform_audit_logs`) for every admin sign-in, sign-out, failed sign-in and privileged action.
- A command-line script to grant the first platform admin, run by the owner. No screen can create the first one.
- Operators screen: list platform admins, grant and revoke by email, never remove the last one.

## Capabilities

### New Capabilities

- `platform-admin-sign-in`: who may sign in at `/admin/login`, the second step, sessions, and what an outsider learns.
- `platform-admin-shell`: the guarded `/admin` area, navigation, idle timeout and isolation from the dashboard.
- `platform-operators`: granting and revoking the platform role, the last-admin rule, and the platform audit log.

### Modified Capabilities

None. `platform-console-gate` stays true: `/super-admin` stays removed. The Workspace list and plan screens in
`platform-and-polish/super-admin-console` are a later change that mounts inside this shell.

## Impact

- BE: new `src/modules/platform/` (auth, operators, audit), guard `requirePlatformAdmin`, migration `0007_platform_audit.sql`,
  script `scripts/grant-platform-admin.ts`.
- FE: new route group `src/app/(admin)/admin/`, `src/lib/admin/`, `src/components/admin/`. Imports nothing from
  `src/components/dashboard`.
- Touches auth and permissions and adds a table: needs your approval and a fresh-context review. No new dependency.
- Production is not touched until you say "go prod". The first admin on staging and production is granted by you running
  the script.
