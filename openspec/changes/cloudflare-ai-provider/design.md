# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | One `AiProviderService.model()` returning an AI SDK `LanguageModel` | One seam for key, provider and bounds. Features never see a provider |
| D2 | `AI_PROVIDER` default `deepseek` | Changing the default is a provider switch and needs your approval |
| D3 | `createAI` from `agents/models/ai-sdk`, with `accountId` and `apiToken` | Cloudflare's current route. `workers-ai-provider` is marked deprecated |
| D4 | Built per call, as the DeepSeek client is today | A changed key needs no restart |
| D5 | No fallback to another provider | Data would go somewhere the privacy page did not promise |
| D6 | Spike before wiring | The docs say outside a Worker the call goes through AI Gateway, mention both `gateway` and `id` options, and say nothing on image input to a text model |
| D7 | Vision is out of scope until the spike proves a model that takes an image | Reading a delivery note from a photo is a separate change |
| D8 | Tests use the `ai/test` mock model, never the network | Tests must be fast and free, and must not need credentials |
| D9 | Model id comes from `AI_CF_MODEL`, with a default from the docs example | The model list changes. Picking one is a config change, not a code change. Q1 |

## Backend

No new route. Files:

- `src/modules/assistant/ai-provider.service.ts`: `model(): LanguageModel | null`, `isConfigured(): boolean`, `name: "deepseek" |
  "cloudflare"`. Returns `null` when the chosen provider lacks credentials.
- `src/config/env.ts`: `AI_PROVIDER` (enum, default `deepseek`), `AI_CF_MODEL` (default empty, required when cloudflare is chosen),
  `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_AI_GATEWAY` (all default empty). A refine check fails start when
  the provider is `cloudflare` and `AI_CF_MODEL` is empty.
- `assistant.service.ts`: `ask()` calls `AiProviderService.model()` and passes `abortSignal: AbortSignal.timeout(30_000)`,
  `maxRetries: 0`, `maxOutputTokens`. The plan and switch checks stay where they are, before `model()`.
- `package.json`: adds `agents`. If the peers are not already satisfied, the install is `agents` only, and `ai` is already `^7`.

Credentials: token needs Workers AI Read and AI Gateway Run (per the docs). The names live in `EnvSchema` and `.env.example`
(names only, no values). You add values to staging and production env secrets.

## Data

No backend data change and no migration. Privacy page text in the frontend names the provider.

## Frontend

Privacy page: one sentence naming the provider in use and that report text is sent to it only when AI is on. The build reads the
provider name from a static line, not from the backend.

## Spike (task 1.0, before any wiring)

A throwaway script in the scratchpad, run locally with the dev credentials, that:

1. Calls `generateText` with `createAI({ accountId, apiToken })` and a small model, two short prompts.
2. Records: which gateway or option names were required, the exact token permissions needed, the install size of `agents`, and
   whether the call works under plain Node 20 with no Worker globals.
3. Tries one image input against a listed vision-capable model and records whether the SDK accepts it.

Fail the same way twice means stop and ask. The result is pasted into the Validation section.

## Rejected

- `workers-ai-provider` as the base: deprecated.
- Calling the Cloudflare REST API by hand: reimplements streaming and tool parts the SDK already handles. Reconsider only if the
  spike shows `agents` cannot run outside a Worker.
- Falling back to the other provider on error: breaks the privacy promise.

## Open questions

- Q1: Which Cloudflare model for summaries and the assistant. Default: the docs example model, to be confirmed in the spike.
- Q2: When to make `cloudflare` the default. Default: never without your say.
- Q3: Whether the AI Gateway should be one gateway per environment. Default: one per environment, named in env.

## Order of work

Spike, config, seam, assistant switched to the seam, tests, then the privacy sentence. Backward compatible: with no setting
changed the assistant behaves as today.

## Acceptance checks

- AC1: With no new env set, assistant behaviour and tests are unchanged.
- AC2: A bad `AI_PROVIDER` stops start with a clear message; `cloudflare` without `AI_CF_MODEL` stops start.
- AC3: Cloudflare chosen with an empty token answers "unavailable" and calls nothing.
- AC4: A provider error is not retried and does not reach the other provider (a fake records zero calls).
- AC5: Plan or switch off means no client is built (a spy on `model()` is not called).
- AC6: No prompt, output or credential appears in log output in a failing call (a log capture test).
- AC7: A 40 second provider is cut at 30 seconds.
- AC8: A real call from the spike returns text through `createAI` under plain Node.
