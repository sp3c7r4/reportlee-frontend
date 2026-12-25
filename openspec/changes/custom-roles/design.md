## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | A custom role has a base (`staff` or `head`) plus a permission list. `memberships.role` stays and holds the base | Existing data and scope rules keep working |
| D2 | Custom roles are scoped to the holder's own Space. Only built-in Admin spans the Workspace | No new scope model |
| D3 | One server helper `can(caller, permission)` replaces capability checks | One choke point |
| D4 | Built-in roles cannot be edited or deleted | Nobody can lock the Workspace out |
| D5 | Managing roles is Admin only and is not a permission | Stops self promotion |
| D6 | A person with `users.manage` cannot give a role with permissions they lack | Same reason |

## Permissions

| Permission | Allows | Admin | Head | Staff |
|---|---|---|---|---|
| `reports.submit` | write own Reports | no | yes | yes |
| `reports.view` | read others' submitted Reports | yes | yes | no |
| `reports.review` | approve or return | yes | yes | no |
| `attendance.view` | others' attendance | yes | yes | no |
| `materials.manage` | adjust stock, approve and send orders | yes | yes | no |
| `prices.view` | see prices | yes | yes | no |
| `prices.edit` | change prices | yes | no | no |
| `users.manage` | invite and change Members | yes | yes | no |

The built-in columns must be checked against each service before building: today's behaviour wins.

## Backend

Guards: `jwt.validateToken`, `requireCaller`, Zod, `requireMembership`, Admin check.

| Route | Body | Success | Errors |
|---|---|---|---|
| `GET /workspaces/:wsId/roles` | | 200 list with member counts | 403, 404 |
| `POST /workspaces/:wsId/roles` | `{ name, base, permissions }` | 201 | 400, 403, 409 name |
| `PATCH /workspaces/:wsId/roles/:id` | `{ name?, permissions? }` | 200 | 400, 403, 404, 409 |
| `DELETE /workspaces/:wsId/roles/:id` | | 204 | 403, 404, 409 in use |
| existing Member update | adds `customRoleId` | 200 | 400, 403 |

`GET /me/memberships` adds `permissions` and `roleName`. Changes are audited.

## Data

Migration `0016_custom_roles.sql` (next free number). `workspace_roles(id, workspace_id, name, base, permissions
text[], created_at)`, unique `(workspace_id, lower(name))`; `memberships.custom_role_id` nullable.

## Frontend

A Roles section under Members (Admin): list, form with permission switches, assign on a Member, "in use" error.
Navigation and buttons read `permissions` instead of the role name.

## Rejected

Fully free-form roles with their own scope; a policy library (a dependency for eight permissions).

## Order

Migration; `can()` with built-ins only and no behaviour change (tests prove it); role routes; frontend.

## Open questions

- Should Head stay built in? The list names only Admin and staff. Default: yes.
- "Edit reports" is read as writing your own. Should a role edit other people's Reports? Default: no.

## Acceptance

- AC1 Built-in roles behave exactly as before.
- AC2 A custom role grants only its permissions, in its holder's Space.
- AC3 Deleting a role in use is a 409.
- AC4 A non-Admin cannot manage roles or grant permissions they lack.
- AC5 A permission change applies on the next request.
