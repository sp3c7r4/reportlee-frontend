## Purpose

Let an Admin shape who can do what, without weakening the built-in roles.

## ADDED Requirements

### Requirement: Manage roles
An Admin SHALL be able to create, rename and delete custom roles with a permission set.

#### Scenario: Create
- **WHEN** an Admin saves a role with a new name and permissions
- **THEN** it can be assigned to Members

#### Scenario: Delete a role in use
- **WHEN** an Admin deletes a role that someone holds
- **THEN** it is not deleted and the screen says how many people hold it

#### Scenario: Built-in role
- **WHEN** anyone tries to change or delete Admin, Head or staff
- **THEN** the server refuses

### Requirement: Permissions are enforced by the server
The server SHALL allow an action only when the caller's role holds its permission, within the caller's scope.

#### Scenario: Without the permission
- **WHEN** a person without `attendance.view` asks for others' attendance
- **THEN** the answer is 403

#### Scenario: Another Space
- **WHEN** a custom role holder asks for another Space's records
- **THEN** the server refuses

### Requirement: No self promotion
Nobody SHALL gain or grant a permission they were not allowed to grant.

#### Scenario: Member manager
- **WHEN** a person with `users.manage` assigns a role holding permissions they lack
- **THEN** the server refuses with 403
