# Assistant live

## Why

`src/components/assistant/assistant-screen.tsx` is the last screen with no server behind it: it
draws sample answers and sample conversations, and the Report form offers no help. The Assistant is
what people open when the week is over and they cannot remember what they did, so a fake one is
worse than none.

## What changes

- Backend module `src/modules/assistant/` in the project's usual shape, with two routes:
  `POST /api/v1/assistant/draft` and `POST /api/v1/assistant/ask`.
- DeepSeek through the Vercel AI SDK. New dependencies, named here before adding: `ai` and
  `@ai-sdk/deepseek`.
- `DEEPSEEK_API_KEY` joins `EnvSchema` and is read through `config`. Empty means the feature says
  so instead of failing at the first request.
- The prompt is built in the backend from the caller's own data: their open draft, their Space, and
  nothing belonging to another Membership.
- A per-person rate limit in Redis, so one person cannot spend the Workspace's budget.
- The Assistant screen and the Report form's draft help read it, with loading, ready, empty and
  failed states. `src/components/assistant/assistant-screen.tsx` loses its sample data.

## Capabilities

- `assistant`: drafting help and questions, with the model called on the server.

## Impact

- Frontend: `src/lib/assistant.ts` (new) and its test, the Assistant screen, `submit-report.tsx`.
- Backend: `src/modules/assistant/*` (new), `src/config/env.ts`, `src/routes/router.ts`, one test
  file. No migration: nothing is stored.
- Dependencies: `ai`, `@ai-sdk/deepseek`. A provider, which you have approved.
- Cost: every call spends money. The rate limit and the token cap are the only guards in this
  change.
