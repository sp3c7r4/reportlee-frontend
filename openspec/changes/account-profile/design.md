# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | One screen with sections, not five pages | The tasks are small. A single page with anchors is faster to build and to use |
| D2 | Photo: presigned `PUT` to S3, then `PUT /user/avatar` with `{ key }` | Files must go direct to S3. The old multipart route stays (additive) so nothing that calls it breaks |
| D3 | Avatar limits: JPEG, PNG, WebP, 2 MB | Smaller than the old 5 MB and no GIF or SVG. The sidebar shows it at 32 px |
| D4 | Replacing or removing a photo deletes the old object | Orphaned personal photos are a privacy cost |
| D5 | Password change ends other sessions | A stolen device must not survive a password change. Reuses `invalidateAllTokens`, keeping the caller's own `authId` |
| D6 | Delete needs the password, and is refused for the last Admin of a Workspace with other Members | The existing route soft deletes in one line and strands the Workspace. The guard goes in the one service method |
| D7 | Delete closes a Workspace only when the person is its sole Member | Never delete other people's Reports with a person's account. Reports keep the author as "Former member", the label comments already use |
| D8 | The email is read-only | Changing it needs a verified flow (OTP to the new address). Out of scope, Q1 |
| D9 | Throttle wrong-password tries on password change and on delete | Same Redis throttle as login. The screen is otherwise a way to test a stolen session's password |
| D10 | No change to the simulated-auth files | The change adds a screen and server rules. It does not touch `auth.ts`, `session.ts`, `cookies.ts` or `otp.ts` |

## Backend

Guards on every route: `jwt.validateToken`, then Zod before any database read. The caller id always comes from the token.

| Route | Body | Answers |
|---|---|---|
| `GET /user/profile` | none | 200, 401 |
| `PUT /user/profile` | `{ firstName?, lastName?, title?, phone?, bio? }` | 200, 400, 401 |
| `PUT /user/avatar` (new JSON form) | `{ key }` | 200, 400, 401 |
| `PUT /user/avatar` (existing multipart) | form | unchanged |
| `DELETE /user/avatar` (new) | none | 200, 401 |
| `PUT /user/password` | `{ currentPassword, newPassword }` | 200, 400, 401, 429 |
| `GET /user/sessions` | none | 200, 401 |
| `DELETE /user/sessions/:refreshId` | none | 200, 401, 404 |
| `DELETE /user/account` | `{ password }` | 200, 400, 401, 409, 429 |

The avatar JSON form is told apart from the multipart form by `Content-Type`. The presigned upload is issued by `POST
/upload/presigned` with `purpose: "avatar"` (see `report-attachments-s3`). The `{ key }` save runs the same object checks:
under `<prefix>/uploads/avatar/<userId>/`, exists, at most 2 MB, type is JPEG, PNG or WebP.

Profile JSON the frontend receives:

```json
{ "id": "6", "email": "qa-staff@example.com", "firstName": "Qa", "lastName": "Staff", "title": "Operations",
  "phone": null, "bio": null, "avatarUrl": "https://cdn.reportlee.app/reportlee/uploads/avatar/6/abc.png",
  "emailVerified": true }
```

Delete answers 409 with `{ "error": { "message": "You are the only Admin of QA Workspace. Make another Member an Admin first.",
"code": "LAST_ADMIN" } }`. Audit lines: `user.profile`, `user.password`, `user.session.revoked`, `user.deleted` (ids only).

## Data

No table, column, enum or index change and no migration. Uses `users` columns that exist. Soft delete stays `deleted_at`.

## Frontend

- Screen `/dashboard/account/profile`: sections Details, Photo, Password, Devices, Delete account (a danger zone, closed by
  default).
- `src/lib/account.ts`: calls (`getProfile`, `saveProfile`, `uploadAvatar` via `src/lib/attachments.ts` helpers,
  `changePassword`, `sessions`, `endSession`, `deleteAccount`) each returning `{ ok: true, data } | { ok: false, message,
  fields? }`, plus pure validators with tests. No `fetch` in components.
- States per section: loading, ready, saving, saved, field error, server error. Devices: empty (only this device).
- Sidebar menu: Profile and Notification preferences become links. Mirror the new `LAST_ADMIN` code.
- Types: `CurrentUser` in `src/data/auth.ts` already carries name fields. Add `title`, `phone`, `bio`, `avatarUrl` and
  update every copy.

## Rejected

- Email change: Q1.
- Deleting the account's Workspace Reports: other people's work.
- A second avatar store (a gravatar lookup): sends the email to a third party.

## Order of work

Backend (service rules and tests), then the frontend screen. Backward compatible: the multipart avatar route and all
existing answers keep their shape. **Approval needed before building (auth, sessions).**

## Acceptance checks

- AC1 Saving a name updates the sidebar without a reload. Another person's id in the body changes nothing.
- AC2 A 1.5 MB PNG goes browser to S3 (no file body in API logs), the photo shows after reload, and the old object is gone.
- AC3 Changing the password ends the other device's session, and the old password no longer signs in.
- AC4 A wrong current password is 400, and the sixth try in a window is 429.
- AC5 Ending a session works for mine and returns 404 for another person's.
- AC6 The last Admin of a Workspace with other Members gets 409 `LAST_ADMIN`. A sole Member is deleted with the Workspace.
- AC7 After deletion the person cannot sign in, and their Reports show "Former member".
- AC8 The menu items open pages and say nothing about "Soon".

## Open questions

- Q1 Do you want email change now? Default: no.
- Q2 Should deletion wait 14 days (recoverable)? Default: immediate soft delete, as built.
