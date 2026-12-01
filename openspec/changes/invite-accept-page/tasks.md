# Tasks

- [x] 1.1 FE `src/lib/invitations.ts`: preview, accept, remember and take the pending invite, with `scripts/invitations.test.ts`
- [x] 2.1 FE `/invite/[token]` page with loading, signed-out, ready, accepting and failed states (AC1 to AC3)
- [x] 2.2 FE `login-form.tsx` returns to a pending invite
- [x] 3.1 FE Browser pass
- [x] 4.1 Dropped: BE unverified OTP login (AC4), see design D4
- [ ] 5.1 Fresh-context review (tokens). NOT DONE

## Validation

- `npm test`: see below. New file scripts/invitations.test.ts, 5 tests (logic written with its tests in one pass, not red first).
- Browser, local stack, fake accounts:
  - Signed in as the wrong person, opened the link: "This invitation was sent to q***@example.com. Sign in with that address." The address bar showed /invite, not the token.
  - Signed out, opened the link: "You are invited", Sign in. Signed in as the invitee: returned to the page, "Join QA Workspace, You are invited as Staff in QA Team".
  - Accept: POST /invitations/accept [200], PUT /me/last-workspace [200], dashboard shows "QA Workspace 4 members".
  - Not exercised: expired or revoked token, 390px layout.
- Side note: the dev server on :3002 had died after `npm run build` ran in the same folder. Restarted with `npx next dev -p 3002`.
