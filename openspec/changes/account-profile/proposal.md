## Why

The account menu shows "Profile" with the word "Soon", and on the deployed build "Notification preferences" says "Soon"
too. A person cannot change their name or photo, change their password, see where they are signed in, or leave. The backend
already has `GET` and `PUT /user/profile`, `PUT /user/avatar`, `PUT /user/password`, `GET /user/sessions`, `DELETE
/user/sessions/:id` and `DELETE /user/account`, so this is mostly a screen, plus three server rules that are missing and
matter:

- Account deletion lets the **only Admin** of a Workspace delete themselves and strand the Workspace.
- Changing a password does not make the other devices sign in again.
- The avatar goes through the API as a 5 MB multipart body. Files must go direct to S3.

## What changes

- New screen `/dashboard/account/profile`: name, title, phone, bio, photo, password, signed-in devices and delete account.
- The photo uploads direct to S3 using the shared upload route from `report-attachments-s3` (purpose `avatar`), then
  `PUT /user/avatar` with the key. The old multipart route keeps working for existing clients.
- Changing the password signs out every other device. Deleting the account needs the current password and is refused for the
  last Admin of a Workspace that still has other members.
- The account menu: "Profile" opens the screen, and "Notification preferences" opens its page on every build.

## Capabilities

### New Capabilities
- `account-profile`: a person managing their own details, photo, password, devices and account.

### Modified Capabilities
- None.

## Impact

- **STOP for approval: this touches auth and sessions** (`src/modules/user/*`, password, session revoke, account delete).
  AGENTS.md lists it under "Still stops me".
- **Backend:** `src/modules/user/user.routes.ts`, `user.service.ts`, `user.schema.ts`, messages. **No migration:** `users`
  already has `first_name`, `last_name`, `phone`, `bio`, `title`, avatar and `deleted_at`.
- **Frontend:** new `src/app/dashboard/account/profile/page.tsx`, `src/components/account/*`, `src/lib/account.ts` (new),
  `src/components/dashboard/sidebar-footer.tsx`. Touches no file in the "simulated auth" list, but reads the same session.
- **Depends on `report-attachments-s3`** for the photo upload. No new dependency. No money.
