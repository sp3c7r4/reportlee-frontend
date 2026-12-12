# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Plan change is an owner-run script, not an HTTP route | An HTTP route that changes a plan is a permission surface (who is allowed) and a path to money. A script has no attack surface, leaves an audit line and is enough while there is no billing |
| D2 | Availability stays one function on the server, `assistantAllowed(workspaceId)` | It already exists in `assistant.service.ts` (`plan` and `aiFeatures`). Add the key check and the limit check there, the single choke point |
| D3 | Limits live in Redis counters, not a table | Cheap, expiring, no migration. Same pattern as the login throttle. Loss of Redis only resets the counters |
| D4 | Defaults: 20 calls per person per hour, 500 per Workspace per day | Enough for a team of 25 to use it daily. Env settings `AI_CALLS_PER_HOUR` and `AI_CALLS_PER_DAY` in `EnvSchema` so the owner can tune them without a deploy of code |
| D5 | Every call writes an audit line `ai.call` with the route and the Workspace, never the prompt or the answer | Spend can be traced and personal data is not stored. AGENTS: never log personal data |
| D6 | Messages come from `assistant.message.ts` and are mirrored in `src/lib/settings.ts` | One wording per reason. No em dashes |
| D7 | "Upgrade" becomes a support mail link | There is no checkout. The label must not promise one. The address is a constant `SUPPORT_EMAIL` in `src/lib/constants.ts`, set to `info@reportlee.app` |
| D8 | The context builder stays the scope boundary | Already built on `resolveOrNotFound` and `ReportAccess`. This change adds tests that pin it, including an injection case |

## Backend

No new route. The existing routes (`GET /assistant`, `POST /assistant/draft`, `POST /assistant/ask`, `POST
/assistant/chat`) keep their guards (`jwt.validateToken`, `requireCaller`, Zod). Added inside the service, in order:

1. Plan and switch check, 403 with `ASSISTANT_MESSAGES.PLAN` or `.SWITCHED_OFF`.
2. Key check, 503 `NOT_CONFIGURED`.
3. Limit check (person, then Workspace), 429 with `{ retryAfterSeconds }`.
4. Provider call with a 20 second timeout. A timeout or error answers 502 and still counts.

429 body: `{ "error": { "message": "You have used your AI calls for this hour. Try again in 14 minutes." },
"retryAfterSeconds": 840 }`. The `Retry-After` header carries the same number.

`scripts/set-plan.ts`: `node --import tsx scripts/set-plan.ts <slug> <starter|team|enterprise> [--confirm-production]`.
Prints `NODE_ENV` and the database host first. Uses `config.db.uri`. Refuses production without the flag (and AGENTS.md
forbids running it against production without approval). Writes one `workspace.plan` audit line.

`config`: `ai.callsPerHour`, `ai.callsPerDay`, `ai.timeoutMs`, read through `config`, never `process.env`.

## Data

No table, column, enum or index change, and no migration. The `workspace_plan` enum and `workspaces.ai_features` already
exist. Redis keys: `ai:hour:<userId>:<yyyymmddhh>` (TTL 2 hours), `ai:day:<workspaceId>:<yyyymmdd>` (TTL 2 days).

## Frontend

- `aiSwitch()` in `src/lib/settings.ts` gains the reasons `unavailable` (503) and `limited` (429) next to `plan` and
  `switch`. Tested.
- Sidebar: the Upgrade item becomes the support mail link for Admins on Starter and disappears for everyone else.
- Assistant screen and the Draft button read the reason from the server answer, not only from the plan, so a 429 or 503 is
  shown where the person acts.
- States: loading, ready, unavailable (with the reason), limited (with the time), failed (retry).
- Types: `AiSwitchState` gains `reason` variants. Search for every copy.

## Rejected

- A plan change route for Admins: money and permissions, needs approval and a payment design.
- Per-token billing: out of scope.
- Storing prompts for abuse review: personal data. Audit lines carry counts only.
- Turning it on for every Workspace: the provider bill is real and unbounded without a product decision.

## Order of work

Owner sets the key and, for the first Workspace, runs the script on staging. Backend limits and tests, then the frontend
messages. Backward compatible: no response shape changes except the added 429 and 502 cases.

## Acceptance checks

- AC1 A Starter Workspace gets 403, a Team Workspace with the switch off gets 403, a Team Workspace with an empty key gets 503.
- AC2 After `set-plan` to `team` and the switch on, a draft returns text and the buttons enable.
- AC3 The 21st call in an hour is 429 with `retryAfterSeconds`. The next hour works.
- AC4 The 501st call in a Workspace in a day is 429 for everyone in it.
- AC5 A Head's context holds only their Space. A Report containing an injection string changes nothing about scope.
- AC6 The script refuses production without the flag, refuses a bad plan and a bad slug, and prints the host.
- AC7 No audit line, log or response holds a prompt, an answer or the key.
- AC8 The sidebar says "Contact us about the Team plan" for an Admin on Starter, and shows no price anywhere.

## Open questions

- Q1 Is there a trial or a price? The pricing page promises a 30 day trial. Default: build none, and the owner turns on
  Workspaces by hand.
- Q2 Is `info@reportlee.app` the right support address? Default: yes.
