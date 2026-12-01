# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Space cap: show "up to 50 Spaces" because `MAX_SPACES = 50` is the only rule in code | The "4" in the audit brief has no source; product question recorded in the report |
| D2 | `expired: boolean` replaces `expiresAt` in the client type; the "7 day window" copy is removed | The API is the truth |
| D3 | `AGENTS.md` edits are limited to facts the tree proves | Cannot invent policy |

## Backend

- F-26: the Zod error mapper keys an `unrecognized_keys` issue by the key name. Response shape is unchanged (`error` map), only the key changes.
- F-31: a comment and message listing the allowed folders. No route change.

## Data

No migration.

## Frontend

- Files: `shell.tsx`, `assistant-screen.tsx`, `invite-step.tsx`, `submit-report.tsx`, `src/lib/members.ts`, spaces screen.
- Types: `InvitationDto.expired`.

## Rejected

- Enforcing a 4-space cap: no product source.

## Order of work

Backend mapper with test, frontend copy and types, `AGENTS.md`.

## Acceptance checks

- AC1 "1 member" renders.
- AC2 `{name, extra}` returns an error keyed `extra`.
- AC3 Head can be invited from onboarding with a Space.
- AC4 `AGENTS.md` names `frontend/` and `backend/` and no longer says the backend does not exist.
