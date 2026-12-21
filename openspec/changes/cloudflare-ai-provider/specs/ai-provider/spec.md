# ai-provider

## Purpose

Which model answers an AI request, how that choice is made once for the whole backend, and what is never exposed while it does.

## ADDED Requirements

### Requirement: One place chooses the model

Every AI call in the backend MUST obtain its model from `AiProviderService`. No other module MUST build a provider client.

#### Scenario: Assistant and summaries

- **WHEN** the assistant and the summary job both need a model
- **THEN** both receive it from `AiProviderService`, and a test with a fake provider covers both

### Requirement: The setting chooses the provider

`AI_PROVIDER` MUST accept `deepseek` or `cloudflare` and default to `deepseek`. An unknown value MUST fail the backend at start
with a clear message, not at the first request.

#### Scenario: Bad value

- **WHEN** `AI_PROVIDER` is `openai`
- **THEN** the backend refuses to start and says the allowed values

### Requirement: A missing credential means AI is unavailable, not a crash

When the chosen provider lacks its credentials, an AI request MUST return the existing "assistant is not available" answer and
MUST NOT call any other provider.

#### Scenario: Cloudflare chosen, token empty

- **WHEN** `AI_PROVIDER` is `cloudflare` and the token is empty
- **THEN** the assistant answers that it is unavailable, and DeepSeek is not called

### Requirement: No silent fallback between providers

A failure from the chosen provider MUST NOT be retried against the other. Report text MUST only go to the provider the privacy
page names.

#### Scenario: Cloudflare errors

- **WHEN** Cloudflare returns a 5xx
- **THEN** the caller gets the provider-failed answer and no request goes to DeepSeek

### Requirement: Gates run before the provider is built

The plan check and the Workspace AI switch MUST run before any provider client is created, so a plan or Workspace without AI
spends nothing.

#### Scenario: AI off

- **WHEN** a Workspace has the AI switch off and asks the assistant
- **THEN** the answer is the existing refusal and no provider client is built

### Requirement: Secrets and prompts stay out of logs

Credentials, prompts and model output MUST NOT be written to logs or error messages. A provider error MUST be logged with its
status and a short code only.

#### Scenario: Provider error

- **WHEN** the provider rejects a request
- **THEN** the log line holds the status and code, and holds no prompt text or token

### Requirement: Calls are bounded

A call MUST time out after 30 seconds, MUST cap output tokens, and MUST NOT be retried automatically.

#### Scenario: Slow provider

- **WHEN** the provider takes 40 seconds
- **THEN** the call ends at 30 seconds with the provider-failed answer
