# Tasks

- [x] 1.1 BE `tests/auth-enumeration.test.ts`, 6 tests. Written after the code; a mutation check (old 404 behaviour restored) failed 5 of them
- [x] 1.2 BE the service change (AC1 to AC4)
- [x] 1.3 Live check on the dev stack
- [x] 1.4 FE forgot-password sentence
- [ ] 2.1 Fresh-context review (auth). NOT DONE

## Validation

- `npx vitest run tests/auth-enumeration.test.ts tests/reset-password.test.ts tests/login-throttle.test.ts`: 3 files, 19 tests, 19 pass.
- Live: forgot-password for an unknown and a known email both 200; a wrong password for an unknown and a known email both 401 "Invalid email or password".
- `npx tsc --noEmit` exit 0 on both repos.
- Not exercised: the browser flow for an unknown email; timing differences between the paths.
