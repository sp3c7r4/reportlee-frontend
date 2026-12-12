# Tasks

- [ ] 0.1 OWNER Set `DEEPSEEK_API_KEY` in the staging and production env secrets (never pasted into chat or a spec)
- [ ] 1.1 BE `config.ai` settings in `EnvSchema` (calls per hour, per day, timeout)
- [ ] 1.2 BE Limit checks and Redis counters in the assistant service, `Retry-After` header (AC3, AC4)
- [ ] 1.3 BE 502 path for provider errors and timeouts, no provider text leaked (AC7)
- [ ] 1.4 BE Audit line `ai.call` with counts only (AC7)
- [ ] 1.5 BE `scripts/set-plan.ts` with the host print and the production refusal (AC6)
- [ ] 1.6 BE Tests: 403, 503, 429 per person and per Workspace, Head and Staff scope, injection string (AC1, AC5)
- [ ] 2.1 FE `aiSwitch` reasons with `scripts/settings.test.ts`
- [ ] 2.2 FE Sidebar support link, Assistant and Draft messages (AC8)
- [ ] 3.1 Staging: run `set-plan` for the QA Workspace, then a browser pass as Admin, Head and Staff (AC2)
- [ ] 4.1 Fresh-context review (AI features that take user data)

## Validation

Not run. This is a spec.
