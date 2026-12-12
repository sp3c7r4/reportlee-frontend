## Why

The Assistant and "Draft with AI" are built and guarded on the server, but nobody can use them. Every Workspace is on the
Starter plan, the buttons say "Not on this plan." or "AI is off on this plan", and the sidebar "Upgrade" link goes to
Settings, which has nothing to upgrade. On top of that the provider key is not set on staging or production, so even a
Team Workspace would get a 503. There are also no usage limits, so one person could run up the AI bill.

This product has **no billing** (AGENTS.md: money stops the task). So the change is not a payment flow. It is the smallest
safe path to turn the Assistant on for a chosen Workspace, keep it from running away, and say plainly what is going on.

## What changes

- **Turning a Workspace on:** the plan is changed by the owner with a script (`scripts/set-plan.ts`, dev and staging first),
  not by an HTTP route. No payments, no checkout.
- **Provider key:** `DEEPSEEK_API_KEY` is added to the staging and production env secrets by the owner. Without it the
  Assistant says it is not available and everything else works.
- **Limits:** per person, 20 AI calls per hour. Per Workspace, a daily budget of calls. Over the limit the answer is 429
  with a clear message, never a silent failure.
- **Honest screens:** "Upgrade" becomes "Contact us about the Team plan" with the support address, and every disabled AI
  control says why (plan, switch, key, limit).
- **Safety tests:** prompt injection and data scope are tested, so a Head's Assistant never reads another Space.

## Capabilities

### New Capabilities
- `ai-plan-access`: when the Assistant is available, who can use it, and how its use is limited.

### Modified Capabilities
- None. The Assistant behaviour itself is in the existing `assistant-live` and `ai-drafting` changes.

## Impact

- **Backend:** `src/modules/assistant/assistant.service.ts` (limits, usage log), `src/config/env.ts` (limit settings),
  `scripts/set-plan.ts` (new, owner-run), tests.
- **No migration.** Counters live in Redis. Usage lines go to the audit log.
- **Frontend:** `src/lib/settings.ts` (`aiSwitch` gains a `limited` reason), the sidebar Upgrade control, the Assistant
  screen and Draft button messages.
- **Ops:** the owner sets `DEEPSEEK_API_KEY` in the `BACKEND_ENV` and `BACKEND_ENV_STAGING` GitHub secrets and redeploys.
- No new dependency (`ai` and `@ai-sdk/deepseek` came in with `assistant-live`). **Not a paid feature in code.** Pricing
  and trials need a product decision first (Q1).
