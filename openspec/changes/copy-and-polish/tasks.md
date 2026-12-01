# Tasks

- [x] 1.1 BE Test then fix the unknown-key error key (AC2): tests/validation-keys.test.ts, 3 tests, red first (`expected [ '' ] to deeply equal [ 'extra' ]`)
- [x] 1.2 BE Upload folder error names the allowed folders
- [x] 2.1 FE Pluralise, assistant copy, Spaces cap line (AC1), tests in scripts/polish.test.ts (red first: no export `memberCountLabel`)
- [x] 2.2 FE `expired` type and invitation row (F-21)
- [ ] 2.3 FE Onboarding invite Head with Space: NOT DONE, see proposal
- [x] 3.1 Update `AGENTS.md` (AC4)
- [ ] 3.2 Browser pass: NOT DONE (copy only, covered by unit tests)

## Validation

- Backend `npx vitest run tests/validation-keys.test.ts`: 3 of 3 pass. `npx tsc --noEmit`: exit 0.
- Frontend `npm test`: 296 of 296 pass (3 new in scripts/polish.test.ts). `npx tsc --noEmit`: exit 0.
- One existing assertion changed on purpose: scripts/settings.test.ts expected the starter reason to match /Team/ and now expects /not on this plan/i, because the wording is the thing F-23 asked to change. It still asserts the switch is off and a reason is given.
- Root `AGENTS.md`: folder names, "the backend exists", the build passing, the tests existing and the role vocabularies corrected. 46 changed lines; nothing in the gates, the hard rules or the communication rules was touched.
- Not exercised in a browser: the member count label, the Spaces line, the invitation row text.

## Self-review

AC1, AC2, AC4 met (tests and file diff). AC3 not done. The invitation row now says "Invitation sent" where it said "Invited, 7 day window", so no copy claims a window the code does not know. A test would still pass if the switcher used the old "members" string, since the switcher is not rendered in a test; the label function is.
