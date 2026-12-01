# Auth enumeration

## Why

E2E review E-07. `forgot-password` answered 404 "No account found with this email." for an unknown email and 200 for a known one. Password sign-in answered 404 for an unknown email and 401 for a wrong password. Anyone could ask which emails have accounts.

## What changes

- Password sign-in for an unknown, deleted or password-less account answers 401 "Invalid email or password", the same as a wrong password, and counts toward the throttle.
- Code sign-in for such an account answers 200 "Login code sent" with a token that names no session.
- `forgot-password` answers 200 for every email; an unknown email gets a token that opens nothing (every call with it is 401).
- The forgot-password screen says "If it has one, we will send a code".

## Capabilities

- Modified: `security`

## Impact

- BE: `auth.service.ts`, `tests/auth-enumeration.test.ts`, `tests/helpers/auth.ts` (the fake cache gains `incrBy`). FE: one sentence in `forgot-password-form.tsx`.
- Existing response shapes are unchanged for a known account. An unknown email used to get 404 and now gets what a known one gets.
- Touches auth: fresh-context review required.
