# Tasks

- [x] 1.1 BE Limiter tests, then implementation (AC1, AC4): `tests/login-throttle.test.ts`, 6 tests
- [x] 1.2 BE Queue dashboard guard, development loopback only, with tests (AC2): 3 new tests, red first ("refuses another machine", "fails closed")
- [ ] 1.3 Test environment key (AC3): NOT DONE, handed to the owner, see design
- [x] 2.1 FE The login form shows the 429 message (browser check)
- [x] 3.1 Token-storage design note written into design.md (not built)
- [ ] 4.1 Fresh-context review (auth). NOT DONE

## Validation

- Backend `npx vitest run tests/login-throttle.test.ts tests/queue-dashboard.test.ts tests/notifications.test.ts tests/role-guards.test.ts tests/signup-member-role.test.ts`: 5 files, 35 tests, 35 pass. The throttle tests were written with the code (not red first).
- Backend `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- Live, local stack, one QA account with wrong passwords: statuses 401, 401, 401, 401, 401, 429; then the correct password also answers 429 with `Retry-After: 900` and code LOGIN_THROTTLED. In the browser the form shows "Too many sign-in attempts. Wait a few minutes and try again." beside the form.
- `GET /queue` from this machine: 200. A connection from another machine could not be exercised here (the unit tests cover it with a faked address).
- Not exercised: the reset of the count after a good sign-in on the live route (unit tested), the OTP login (unchanged), a user behind a shared address (many people on one address each have their own email key).
- Known effect: the QA account used for the lock-out check stays locked for 15 minutes from this address.
