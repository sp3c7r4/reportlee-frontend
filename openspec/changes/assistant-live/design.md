# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `ai` and `@ai-sdk/deepseek`, called from `src/modules/assistant/assistant.service.ts` | It is the provider you approved. The prompt and the key stay in one file, so no screen can leak either |
| D2 | Plain JSON responses, not streaming | The editor takes a finished draft. Streaming is a second transport, a second error path and a second test, for a sentence that arrives in under two seconds |
| D3 | `DEEPSEEK_API_KEY` in `EnvSchema`, optional, read through `config` | An installation without a key must boot and say the Assistant is unavailable, not fail at startup |
| D4 | Two routes, not one with a mode flag | `draft` is shaped by a section and a period; `ask` is shaped by a question. One schema for both would be mostly optional fields and a branch on which half is set |
| D5 | The prompt is built from the caller's own rows, fetched with the caller's Membership | The rule that matters most. The request body cannot name a person or a Workspace |
| D6 | Rate limit in Redis: 20 calls an hour per Membership, and `maxOutputTokens` 600 | Every call costs money. The limit is per person, so one person cannot spend the Workspace's budget |
| D7 | Output is inserted as plain text into the editor | The one path that cannot execute anything. Sanitizing HTML and then trusting it is the path this project already rejected for Report bodies |
| D8 | Provider failure, timeout and missing key all become one message plus a reason | Three states the person cannot act on differently. The screen shows that the Assistant is unavailable and they write by hand |
| D9 | The prompt says what it is: a drafting aid, not the Report | The model must not be asked to approve, decide or invent counts. It is asked to help write, from the person's own words |

## Backend

Module layout follows the project: `assistant.model.ts` is not needed (nothing is stored), so
`assistant.service.ts`, `assistant.controller.ts`, `assistant.routes.ts`, `assistant.schema.ts`,
`assistant.message.ts`, `index.ts`.

**`POST /api/v1/assistant/draft`**
- Guards: `jwtService.validateToken`, `requireCaller`, Zod body, then the service resolves the
  caller's Membership and period from the token's Workspace.
- Request: `{ workspaceId, periodId, section: "accomplishments" | "challenges" | "plans", notes: string (max 2000), tone?: "plain" | "formal" }`
- The service reads the caller's own draft for that period, builds the system prompt from the
  section, and calls DeepSeek.
- 200 → `{ text: string, model: string, tokensUsed?: number }`
- 400 bad body, 401 dead token, 404 a period the caller cannot see, 429 rate limited,
  503 no key or provider failure.

**`POST /api/v1/assistant/ask`**
- Same guards.
- Request: `{ workspaceId, question: string (max 500), periodId?: string }`
- The service selects the caller's own submitted Reports in that Workspace, capped at 20 rows and
  8,000 characters of plain text extracted with the existing `htmlToText`, and asks the model to
  answer only from them.
- 200 → `{ text: string, model: string, sources: string[] }` where `sources` are Report ids the
  answer used, so the screen can link them.
- Same error statuses as above.

Errors use `ASSISTANT_MESSAGES`; no provider message is passed through to the client, because it can
carry the key or the quota details.

## Data

No migration. Nothing is stored. The rate limit lives in Redis under
`assistant:rate:<membershipId>` with a one hour expiry, the same Redis the sessions use.

## Frontend

- `src/lib/assistant.ts`: `createAssistant(client)` with `draft` and `ask`, plus a singleton, and
  `scripts/assistant.test.ts` asserting path, body and the failure passthrough.
- `src/components/assistant/assistant-screen.tsx`: a conversation from state, with loading, ready,
  empty and failed. Sample conversations and sample answers are deleted.
- `src/components/reports/submit-report.tsx`: a "Help me write this" control beside each section,
  which posts the section and the person's own notes and inserts the answer as text.
- Types: `AssistantMessage { role, text, at, pending?, failed? }` lives in `src/lib/assistant.ts`.
  Nothing in `src/data/` is touched.

## Rejected

- **Streaming.** See D2.
- **Letting the browser hold the key and call DeepSeek directly.** It would be in the bundle and in
  every user's devtools.
- **Storing the conversations.** They are a drafting aid, and storing them would mean a retention
  rule, a delete path and a migration for something that is not a record.
- **Extending the prompt with the whole Workspace.** Cheaper to build, and it hands one person's
  Report to another person's question.

## Order of work

1. `EnvSchema`, the two dependencies, the module skeleton with the missing-key path.
2. `draft`, then `ask`, each with its prompt builder and its tests against a fake provider.
3. The rate limit, with a test that the twentieth is allowed and the twenty-first is 429.
4. `src/lib/assistant.ts` and its tests.
5. The Assistant screen, then the form's help control.
6. The browser pass: a draft, a question, a failed call with the key removed, and a 429.

## Acceptance checks

- **AC1** With no key, both routes answer 503 and the screen says the Assistant is unavailable.
- **AC2** A draft request returns text built from the caller's own draft; the Report row is
  unchanged after the call.
- **AC3** A request naming another Membership or Workspace uses only the caller's rows, proved by a
  test that seeds a second person's Report and asserts it is absent from the prompt.
- **AC4** The 21st call in an hour is 429 and the provider is not called.
- **AC5** A body over the limit is 400 with a field error.
- **AC6** Output containing `<script>` reaches the editor as text and nothing executes.
- **AC7** The screen draws loading, ready, empty and failed, and a failed call is not an empty
  conversation.
- **AC8** `npm test`, `npx tsc --noEmit`, `npx biome check` on touched files, backend
  `npx vitest run` for the assistant suite, and `openspec validate assistant-live --strict` pass,
  pasted into `tasks.md`.
