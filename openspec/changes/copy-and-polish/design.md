# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Space cap: show "up to 50 Spaces" because `MAX_SPACES = 50` is the only rule in code | The "4" in the audit brief has no source; product question recorded in the report |
| D2 | `expired: boolean` replaces `expiresAt` in the client type; the "7 day window" copy is removed | The API is the truth |
| D3 | `AGENTS.md` edits are limited to facts the tree proves | Cannot invent policy |

## Backend

- F-26: `ZodEngine` reports each key of an `unrecognized_keys` issue under its own name. The error body is the same map of field to message; only the key changes. Every strict body benefits (spaces, invitations, schedule uses its own helper).
- F-31: the folder error reads "Unknown upload folder. Use documents or images." The allowlist itself is unchanged.

## Data

No migration.

## Frontend

- Files: `workspace-switcher.tsx` and `src/lib/frame.ts` (`memberCountLabel`), `src/lib/settings.ts` (`aiSwitch` reason), `src/lib/members.ts` and `people-screens.tsx` (invitation `expired`), the Spaces screen copy.
- Types: `InvitationDto.expired?: boolean` replaces `expiresAt`.

## Rejected

- Enforcing a 4-space cap: no product source.

## Order of work

Backend mapper with test, frontend copy and types, `AGENTS.md`.

## Acceptance checks

- AC1 "1 member" renders.
- AC2 `{name, extra}` returns an error keyed `extra`.
- AC3 Not done: Head in onboarding (see proposal).
- AC4 The root `AGENTS.md` names `frontend/` and `backend/`, says the backend exists, and lists the three role vocabularies. A copy of the file as it was is kept by the person who made the change.
