## Why

The assistant calls one provider, DeepSeek, from one function. We want Cloudflare Workers AI as an option: it keeps traffic on a
platform we already use, offers many models, and may offer vision models later. Summaries and the assistant must not each grow
their own provider code.

## What changes

- One backend seam, `AiProviderService`, returns the model to use. The assistant and the summaries call it.
- A setting chooses `deepseek` or `cloudflare`. DeepSeek stays the default until you approve changing it.
- Cloudflare is reached with `createAI({ accountId, apiToken })` from the `agents` package, through the AI SDK (`ai` v7, already
  installed). The two credentials are read through `config`, never `process.env`.
- A short spike first: one real call to prove the route works outside a Worker, and a test of whether any model accepts an image.

## Capabilities

### New Capabilities

- `ai-provider`: how the backend picks a provider, what it refuses to do, and what never reaches logs.

### Modified Capabilities

None.

## Impact

- BE: new `src/modules/assistant/ai-provider.service.ts`, `EnvSchema` gains `AI_PROVIDER`, `AI_CF_MODEL`, `CLOUDFLARE_ACCOUNT_ID`,
  `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_AI_GATEWAY`; `assistant.service.ts` calls the seam. No migration, no endpoint change.
- FE: privacy page names the provider that is in use. No screen change.
- **New dependency: `agents`** (Cloudflare's SDK, which holds `createAI`). Its peers `ai@^7` and `@ai-sdk/provider@^4.0.22` are
  optional peers. Why this one: Cloudflare marks `workers-ai-provider` deprecated and points to `createAI`. Risk: `agents` is a
  large package for a thin REST call, and the docs show `createAI` going through AI Gateway when called from outside a Worker
  (so it needs a gateway and a token with Workers AI Read and AI Gateway Run). The spike decides. If it fails twice, stop and fall
  back to `workers-ai-provider` (Option A) only with your approval.
- Changing a provider switch and sending report text to a provider need your approval and a fresh-context review.
- Staging and production need the two credentials added to their env secrets by you. I never read or print them.
- Production is not touched until you say "go prod".
