# Tasks

- [x] 1.0 BE Spike: one real call through `createAI` from plain Node, record gateway and token needs, size, and one image test (AC8)
- [x] 1.1 BE Add `agents` after the spike passes; env schema, `.env.example` names only (AC2)
- [x] 1.2 BE `AiProviderService` and the assistant switched to it with timeout and no retry (AC1, AC3, AC4, AC5, AC7)
- [x] 1.3 BE Tests with the `ai/test` mock: gates, no fallback, no secrets in logs (AC4 to AC6)
- [x] 2.1 FE Privacy page sentence naming the provider
- [ ] 3.1 Fresh-context review (AI with user data, new dependency, provider switch)
- [ ] 4.1 You add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` to the staging env secret
- [ ] 5.1 Staging: set `AI_PROVIDER=cloudflare` there only, after approval

## Validation

Run 2026-12-22 on branch `feat/cloudflare-ai` (backend). Nothing pushed, staging untouched.

Spike (task 1.0, plain Node 24, `agents` 0.37.1, `createAI({ accountId, apiToken })`, no gateway option):

| Check | Result |
|---|---|
| Call outside a Worker | works: `@cf/meta/llama-3.1-8b-instruct` answered in about 3 s |
| Gateway needed for a model id string | no |
| `@cf/zai-org/glm-4.7-flash` (docs example model) | reasoning model: 400 output tokens, empty text, `finish: length`. Not used as the default |
| `@cf/meta/llama-3.2-11b-vision-instruct` | 403 until the account owner submits the model licence agreement. Not accepted by us. Vision stays out of scope |
| Option A `workers-ai-provider@3.3.1` | cannot install: peer `ai@^6`, backend is on `ai@^7`. Option A is not available |
| Weight of `agents` | about 75 extra packages, about 100 MB unpacked with its dependencies |

Backend: `npx tsc --noEmit` clean; `npx vitest run tests/ai-provider.test.ts tests/assistant.test.ts` 15 of 15; `npm run build` complete; `agents/models/ai-sdk` imports at runtime; `check:circular` shows only the known `user.model.ts` cycle. Mutation: removing `maxRetries: 0` fails the no-retry test.

Not done: a real call through the assistant endpoint with `AI_PROVIDER=cloudflare`, staging credentials, a fresh-context review.
