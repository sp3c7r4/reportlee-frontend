## Why

A person who creates an account from an invitation link is sent to `/onboarding` and asked to create their own Workspace.
The invitation is never accepted, so: the invited Workspace is missing from their Workspace list, the Admin still sees the
invitee as a pending invitation (with a Revoke button) and the seat stays taken. Found on staging QA, 2026-12-14.

Cause, from the code: `rememberInvite` saves the token, but only `login-form.tsx` reads it back (`takePendingInvitePath`).
Sign-up, the verify step and OTP sign-in ignore it, and the verify step always goes to `/onboarding` (`src/lib/otp.ts`).
`/invite/<token>` itself works (see `invite-accept-page`).

## What changes

- After a verified sign-up or OTP sign-in, a saved invitation takes priority: the person goes to `/invite/<token>`, accepts,
  and lands on the dashboard of that Workspace. No onboarding step is shown.
- A person who already holds any Membership is never shown the "create a Workspace" step. They go to the dashboard.
- The sign-up screen says, when an invitation is saved, which address it was sent to, so the wrong address is caught early.
- A saved invitation is cleared once it is used, once it fails, or after seven days, so it cannot fire on a later sign-in.

## Capabilities

### Modified Capabilities
- `invitations`: the return path after sign-in also covers sign-up, the verify step and OTP sign-in.

## Impact

- **STOP for approval: touches the sign-in and verify flow** (`src/lib/otp.ts`, `verify-form.tsx`, `login-form.tsx`,
  `otp-login-form.tsx`). No change to tokens, sessions, cookies or `auth.ts` contracts.
- Frontend: `src/lib/invitations.ts`, the four files above, `onboarding-flow.tsx`, `signup-form.tsx`.
- Backend: none. No migration, no dependency.
- Fresh-context review required (invitation token handling).
