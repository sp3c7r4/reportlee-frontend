# Security hygiene

## Why

Audit F-06, F-18, F-19, F-36. Tokens persist in `localStorage`; login has no throttle; the BullMQ dashboard is
anonymous; a JWT private key is committed in `.env.test`.

## What changes

- Login rate limit per IP and email (429 with `Retry-After`).
- The queue dashboard binds to localhost in development and requires basic auth always.
- The `.env.test` key (F-36) is handed to the owner: it needs an edit to an `.env` file, which is not read here.
- Tokens: move to memory plus an HttpOnly refresh cookie. This is an auth redesign across both apps. Autopilot
  does not build it: it is written up as a design and stopped.

## Capabilities

- New: `security`

## Impact

- BE: auth route, queue mount, env. FE: nothing for the first three. Fresh-context review (auth).
- Never read or print `.env*` values; checks print names or yes/no only.
