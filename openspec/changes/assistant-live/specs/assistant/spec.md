## Purpose

The Assistant drafts a Report section or answers a question about the person's own reporting,
using what the Workspace already stores.

## ADDED Requirements

### Requirement: The model is called by the server, never the browser

The prompt MUST be built and the provider called in the backend, with the key there and nowhere
else. The browser MUST NOT talk to a provider, MUST NOT receive the key, and MUST NOT be able to
choose the model or the system prompt.

#### Scenario: Drafting a section

- **WHEN** a signed-in person asks for help with their accomplishments
- **THEN** the server builds a prompt from their own open draft and answers with text the person
  can edit, and nothing is written to the Report by the Assistant

#### Scenario: Asking a question

- **WHEN** a person asks what they reported last month
- **THEN** the answer is built from their own submitted Reports in that Workspace

#### Scenario: The kernel of the request is somebody else's data

- **WHEN** a request names another Membership or another Workspace
- **THEN** the server ignores those fields and uses only the caller's own data

### Requirement: The key missing is a state, not a crash

When `DEEPSEEK_API_KEY` is empty the routes MUST answer with a message saying the Assistant is not
configured, and the screen MUST draw that message instead of an empty answer.

#### Scenario: No key configured

- **WHEN** a person asks for a draft on an installation with no key
- **THEN** the answer is 503 with a plain message, and the screen says the Assistant is unavailable

#### Scenario: The provider fails or times out

- **WHEN** DeepSeek returns an error or the request passes its timeout
- **THEN** the message says the Assistant is unavailable, and the person can still write by hand

### Requirement: One person cannot spend the Workspace's budget

Every route MUST be rate limited per person in Redis, and MUST cap the size of the answer.

#### Scenario: Too many requests

- **WHEN** a person makes more requests than the limit allows in the window
- **THEN** the server answers 429 with a message and nothing is sent to the provider

#### Scenario: A very long prompt

- **WHEN** a request body is larger than the schema allows
- **THEN** the server answers 400 with a field error and nothing is sent

### Requirement: Assistant output is untrusted text

Model output MUST be treated as untrusted: it is inserted as plain text, or sanitized before it
can reach the editor, and MUST NOT be rendered as raw HTML.

#### Scenario: Output containing markup

- **WHEN** the model returns a script tag or an image that points elsewhere
- **THEN** it is shown as text or stripped, and nothing executes

#### Scenario: Output that names a person

- **WHEN** the model returns a sentence about a colleague who was not part of the prompt
- **THEN** nothing in the response came from outside the caller's own rows, and the screen still
  shows it as model text rather than as fact

### Requirement: The screen says which state it is in

The Assistant screen MUST draw loading, ready, empty and failed. A failed call MUST NOT be drawn as
an empty conversation.

#### Scenario: A first question

- **WHEN** the person sends their first message
- **THEN** a loading state shows, then the answer, then the input accepts another

#### Scenario: A failed call

- **WHEN** the call fails
- **THEN** the message and its reason are shown in the conversation, with a way to try again
