# Reset password guard

## Why

E2E review E-02. `POST /auth/reset-password` accepted an ordinary access token: any signed-in session could set a new password with no code and no current password, and all other sessions were revoked. The same call with the forgot-password session issued before the code was entered answered 500, so the code step was protected only by a missing user id.

## What changes

- `AuthService.resetPassword` refuses (403) unless the session is the one issued after the emailed code was verified: action `forgot_password`, a user id, and no unspent code.
- The reset session is deleted on use, so the token cannot be replayed.
- A new message `RESET_NOT_VERIFIED`. The tests' session helper can now create reset-flow sessions.

## Capabilities

- Modified: `security`

## Impact

- BE: `auth.service.ts`, `auth.message.ts`, `tests/reset-password.test.ts`, `tests/helpers/auth.ts`. No migration, no route change.
- A normal user who wants to change a password while signed in uses `PUT /user/password`, which asks for the current one.
- Touches auth: fresh-context review required.
