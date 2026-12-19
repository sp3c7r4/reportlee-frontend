# platform-admin-shell

## Purpose

The guarded operator area at `/admin`: one frame that every platform screen (the blog first) mounts inside.

## ADDED Requirements

### Requirement: Every `/admin` API route checks the platform role live

Every route under `/admin` MUST require a valid token and MUST read the platform role from the database on that request. A
role in the token MUST NOT be trusted. A person whose role was revoked MUST lose access on their next request.

#### Scenario: Signed out

- **WHEN** a request to any `/admin` route has no token
- **THEN** the answer is 401

#### Scenario: Not a platform admin

- **WHEN** a signed-in Workspace Admin (a Workspace role, not the platform role) calls an `/admin` route
- **THEN** the answer is 403 and an audit line is written

#### Scenario: Revoked mid-session

- **WHEN** an operator's platform role is revoked while they are signed in
- **THEN** their next `/admin` request answers 403

### Requirement: The operator area is isolated from the dashboard

The `/admin` pages MUST live in their own route group, MUST NOT import any module under the dashboard components, and MUST NOT
appear in any Workspace navigation. A test MUST fail when an admin module imports a dashboard module.

#### Scenario: Import graph

- **WHEN** the import graph is checked
- **THEN** no admin module imports a dashboard module, and the check fails if one does

#### Scenario: A signed-out visitor opens `/admin`

- **WHEN** someone with no operator session opens `/admin` or any page below it
- **THEN** they are sent to `/admin/login`, and the page itself renders no operator content before that

### Requirement: Frame and navigation

The frame MUST show the signed-in operator's name, a Sign out action, and a sidebar with Blog, Operators, and Workspaces. Blog and
Operators MUST work. Workspaces MUST be visible as "Next" and not clickable. Every screen MUST have loading, empty and error
states.

#### Scenario: Landing

- **WHEN** an operator signs in
- **THEN** they land on `/admin/blog`

### Requirement: Search engines and caches stay out

Every `/admin` page and every `/admin` API answer MUST send `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`.

#### Scenario: Headers

- **WHEN** any `/admin` page or API route answers
- **THEN** both headers are present
