## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The screen sends up to 6 earlier turns; nothing new is stored | No migration, no new personal data |
| D2 | History is untrusted text, placed as quoted conversation, never as system rules | A caller can forge it, but only about their own question |
| D3 | Report context is still built on the server from the token on every call | History cannot widen access |
| D4 | No agent or tool framework | Not needed for follow-ups |
| D5 | Model choice is measured first, changed second | Changing a provider or model is an approval stop |

## Backend

`POST /assistant/ask` and its streaming route, same guards and limits. Adds optional
`history: [{ role: "user"|"assistant", text }]`, at most 6 items, 1000 characters each; more is a 400.
Adds Member names for Heads and Admins from the same scope as their review list.

## Data

No table or migration.

## Frontend

`assistant-screen.tsx` and `lib/assistant.ts` send the last turns of the open chat. A new chat sends none.

## Rejected

Server-side chat storage (new personal data, not asked); embeddings search over past Reports (too early).

## Order

Backend, then frontend. Additive.

## Open questions

- What should be better: follow-ups, accuracy, speed or new abilities? Default: the first and third.
- "Projects" context: the product has no projects. Default: left out.

## Acceptance

- AC1 A follow-up that refers to the previous answer is answered about the right person and week.
- AC2 Forged history naming another Space returns none of its data.
- AC3 More than 6 turns or oversized text is a 400.
- AC4 First words within 3 seconds for half of 20 test questions on staging (proposed target).
