# Tasks

- [x] 1.1 FE Home waits for its data (AC1)
- [x] 1.2 FE sign-up clears the password (AC2)
- [x] 1.3 FE Members no-access (AC3)
- [x] 1.4 FE copy: Head name, AI wording; overflow wrap
- [x] 1.5 FE branded 404 (AC4)
- [x] 1.6 FE Browser pass
- [ ] 2.1 Not done: hyphen in the Workspace URL (E-10), owner's files
- [ ] 3.1 Self-review

## Validation

- `npx tsc --noEmit`: exit 0. `npm test`: see the final run (drafting.test.ts changed as described). `biome check --write` on the touched files: clean.
- Browser: as Sam, sampling Home every 40 ms for 4 s after a reload saw only the final "Changes requested"; never "Submit your Report" or a not-submitted list. As Sam, /dashboard/members: "Members belong to Admins and Heads of Space. Ask your Workspace Admin...". /no-such-page: "This page does not exist", links /, /dashboard. Sign-up: typed a password, clicked Sign in, the hidden sign-up password input had length 0.
- Review items withdrawn after a closer look: E-16 (the Assistant composer is disabled; the enabled input was another element), E-14 second half (the tab bar already has bottom padding; the button was just below the visible area), E-17 (Deactivate is already disabled on your own row), E-18 and E-19 (dev console message, and a product question).
- Not exercised: phone width after the wrap change; the Head Settings sentence in a browser.
