# Invite accept page

## Why

Audit F-08, F-15, F-37. The invitation email links to `/invite/<token>`, which does not exist. A person who
closes the tab mid-verification cannot get a new code.

## What changes

- New `/invite/[token]` page: preview (`POST /invitations/preview`) then accept (`POST /invitations/accept`).
- Signed-out visitors are sent to login or signup and return to the link.
- OTP login for an unverified account issues a verify token instead of 404.
- The token stays in the path (the link is the invitation); the page drops it from history once read.

## Capabilities

- New: `invitations`. Modified: none.

## Impact

- FE: new route, `src/lib/members.ts` calls. BE: `auth.service` OTP login for unverified accounts.
- Touches auth and tokens: fresh-context review.
