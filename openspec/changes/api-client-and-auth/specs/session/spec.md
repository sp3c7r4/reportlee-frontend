# session

## Purpose

Who is signed in. The tokens, the person, and the memberships that put a role, a Workspace and
a Space behind the signed-in frame.

This capability replaces the placeholder in `src/lib/session.ts`, which today records an email
in `sessionStorage` and calls that a session. It does not replace the server's checks: a role
read here tidies the navigation and chooses the first screen. Whether a person may read or
write a record is decided by the backend.

## ADDED Requirements

### Requirement: Signing in establishes a real session

A successful `POST /auth/login` MUST persist the `accessToken` and `refreshToken` the API
returns, and MUST answer a greeting built from the returned `user.firstName` when there is one.

A failed sign-in MUST persist nothing, MUST leave an existing pair untouched, and MUST NOT
leave a half session behind.

The destination after a password sign-in is `/dashboard`. Choosing it by role, and reading the
person into the frame, are `workspace-and-people`'s; nothing here may claim them.

#### Scenario: Correct password

- **WHEN** a person signs in with a verified address and the right password
- **THEN** both tokens are stored, a greeting is returned, and the app navigates to
  `/dashboard`

#### Scenario: Wrong password

- **WHEN** the API answers 401 for a sign-in
- **THEN** the message is shown next to the form, an existing pair is unchanged, and the
  person stays on the sign-in screen

### Requirement: Code sign-in

`POST /auth/login` with `{ email, loginType: "otp" }` MUST be used to request a sign-in code.
The short-lived verification token it returns MUST be kept in the flow state, not in the token
store, until the code is verified.

`POST /auth/verify-email` with the code and that verification token MUST persist the tokens
`{ user, accessToken, refreshToken }` it returns.

#### Scenario: A code that works

- **WHEN** the person enters the right six digits
- **THEN** the session is established from the returned `user` and tokens, and the flow state
  is cleared

#### Scenario: A code that has expired

- **WHEN** the API rejects the code
- **THEN** the message is shown on the code screen, the flow token is kept so a resend can use
  it, and no session is created

### Requirement: Signing up verifies before it signs in

`POST /auth/signup` MUST be followed by `POST /auth/verify-email` with the verification token
the sign-up returned. Only the verified call establishes the session.

The destination after verification MUST come from the flow table in `src/lib/otp.ts` and MUST
NOT be read from the address bar.

#### Scenario: A new account

- **WHEN** a person completes sign-up and enters the code
- **THEN** the account is verified, the session is established, and the app lands on the route
  the flow table names

### Requirement: A reset proves the address, it does not sign in

`POST /auth/forgot-password` MUST start the reset. Verifying its code MUST capture the
`accessToken` the API returns and hold it as the flow token. `POST /auth/reset-password` MUST
be called with that token as the bearer and the new password in the body.

A reset MUST NOT write a token pair and MUST NOT sign anyone in. A session that already
existed on the device is left alone: resetting a password does not end a session, and the
person doing it may be signed in as themselves.

#### Scenario: The code is verified

- **WHEN** the reset code is accepted
- **THEN** the returned `accessToken` is held for the reset call only, and the person lands on
  the set-password screen

#### Scenario: The password is set

- **WHEN** the new password is accepted
- **THEN** the flow is cleared, no token pair is written, and the person is sent to sign in

#### Scenario: A signed-in person resets their password

- **WHEN** someone with a live session completes a reset on the same device
- **THEN** their existing pair is untouched and they remain signed in

### Requirement: The session survives a reload

On load with tokens present the frame MUST NOT treat the person as signed out, and MUST be
able to read `GET /auth/me` for the person and `GET /me/memberships` for their memberships
through `src/lib/me.ts`.

This change ships the calls and their tests. The frame still draws its sample person until
`workspace-and-people` reads them, and no screen may claim otherwise in the meantime.

A failure of either call MUST be handled as a failure: the store is cleared and the person is
sent to sign in, rather than rendering the frame with no person in it.

#### Scenario: A reload on a dashboard route

- **WHEN** the page is reloaded with a valid access token
- **THEN** the app does not bounce to the sign-in screen

#### Scenario: The person is read

- **WHEN** a caller asks `me.fetchMe()` with a valid token
- **THEN** it answers the user payload, which the backend returns flat in `data`

#### Scenario: An expired session on reload

- **WHEN** the stored refresh token is no longer valid
- **THEN** the store is cleared and the app shows the sign-in screen, with no error page

### Requirement: The role is not read from storage

The role shown in the frame MUST NOT be read from a query parameter, a cookie, or a value a
screen writes.

This change stores no role. Reading the role from `memberships`, the Workspace switcher and
`PUT /me/last-workspace` belong to `workspace-and-people`, and this capability MUST NOT be
read as if they shipped here.

#### Scenario: Nothing stored chooses a role

- **WHEN** the token pair is the only thing this change writes
- **THEN** no stored value names a role, a Workspace or a Space

### Requirement: Signing out ends it on the server

`signOut` MUST call `POST /auth/logout` with the refresh token and MUST clear the token store
and the flow state, whether the call succeeds or not.

#### Scenario: Sign out with the server down

- **WHEN** the logout call fails
- **THEN** the store is cleared and the app shows the sign-in screen anyway

## REMOVED Requirements

### Requirement: A simulated session

The `sessionStorage` record of an email address, written by `writeSession`, is removed. It
never identified anyone and nothing may read it.
