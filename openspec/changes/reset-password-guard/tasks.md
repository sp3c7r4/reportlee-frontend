# Tasks

- [x] 1.1 BE `tests/reset-password.test.ts`, 7 tests, 4 red first
- [x] 1.2 BE the guard and the spent session (AC1 to AC3)
- [x] 1.3 Live flow on the dev stack (AC4)
- [ ] 2.1 Fresh-context review (auth). NOT DONE

## Validation

- `npx vitest run tests/reset-password.test.ts`: 7 of 7 pass. Before the guard 4 failed.
- Live, local stack: forgot-password 200; reset with the pre-code token 403; verify-email with the emailed code 200; reset with the verified session 200; the same token again 401; login with the (unchanged) password 200.
- Not exercised: the browser reset screens; the 30 minute expiry; two resets racing.
