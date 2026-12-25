## Why

Three fixed roles (Admin, Head, staff) do not fit every organisation. Source: "Reportlee: Refined Feature List", item 6.1.

## What Changes

- Admins create, rename and delete roles, each with a permission set, and assign them to Members.
- Admin, Head and staff remain as built-in roles that behave as today.
- A role cannot be deleted while someone holds it.

## Capabilities

### New Capabilities
- `custom-roles`: defining, assigning and enforcing roles.

### Modified Capabilities

None.

## Impact

The largest change in the list. Permission checks change in the attendance, report, review, search, summary, stock,
export, member, invitation, Space, task and Assistant services. One migration. No new dependency.
