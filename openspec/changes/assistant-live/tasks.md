# Tasks

## 1. Backend: dependency, config, skeleton

- [ ] 1.1 BE Add `ai` and `@ai-sdk/deepseek` to `package.json` (named in the proposal)
- [ ] 1.2 BE `DEEPSEEK_API_KEY` in `EnvSchema` as optional, read through `config`
- [ ] 1.3 BE `src/modules/assistant/` with `message.ts`, `schema.ts`, `service.ts`,
      `controller.ts`, `routes.ts`, `index.ts`; register in `src/routes/router.ts`
- [ ] 1.4 BE The missing-key path: both routes answer 503 with
      `ASSISTANT_MESSAGES.UNAVAILABLE`, and a test proves the provider is never called

## 2. Backend: draft

- [ ] 2.1 BE `assistant.prompt.ts` builds the system prompt per section from the caller's own draft
- [ ] 2.2 BE `POST /assistant/draft` with guards, the Zod body and `maxOutputTokens`
- [ ] 2.3 BE Tests: a successful draft from a seeded draft; the Report row unchanged; a body over
      2,000 characters is 400; another person's draft never reaches the prompt

## 3. Backend: ask

- [ ] 3.1 BE `POST /assistant/ask`, selecting the caller's own submitted Reports, capped at 20 rows
      and 8,000 characters of `htmlToText`
- [ ] 3.2 BE Tests: an answer with `sources`; a second person's Report absent from the prompt; a
      question over 500 characters is 400

## 4. Backend: budget

- [ ] 4.1 BE Redis rate limit `assistant:rate:<membershipId>`, 20 an hour, with the message
- [ ] 4.2 BE Tests: the twentieth call is allowed, the twenty-first is 429, and the provider stub
      records no call for it

## 5. Frontend

- [ ] 5.1 FE `src/lib/assistant.ts` plus `scripts/assistant.test.ts` (path, body, failure
      passthrough, 503 and 429 surfaced as messages)
- [ ] 5.2 FE Assistant screen: a conversation from state with loading, ready, empty and failed;
      samples deleted
- [ ] 5.3 FE The form's "Help me write this" control per section, inserting plain text
- [ ] 5.4 FE The unavailable state, so the screen never looks broken on an installation with no key

## 6. Validation

- [ ] 6.1 `npm test`, `npx tsc --noEmit`, `npx biome check` on the touched files
- [ ] 6.2 Backend `tsc` and `npx vitest run tests/assistant.test.ts`
- [ ] 6.3 `npx openspec validate assistant-live --strict`
- [ ] 6.4 Browser: a draft, a question with sources, a failed call with the key removed, and a 429
- [ ] 6.5 A `## Validation` section at the end of this file with the output pasted
