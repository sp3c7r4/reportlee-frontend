# api-client

## Purpose

The one way this app talks to the Reportlee API. Every call goes through `src/lib/api.ts`;
no component calls `fetch`. It owns the base URL, the envelope, the bearer token, the single
refresh attempt after a 401, and the shape a failure takes when it reaches a screen.

It does not decide who is signed in, what a screen shows, or whether a person may do
something. The server decides access. This module only carries the request and reports what
came back.

## ADDED Requirements

### Requirement: One client, no fetch in a component

Every request to the Reportlee API MUST be made through `src/lib/api.ts`. A component, a hook
and a screen MUST NOT call `fetch` directly.

The base URL MUST be read from `NEXT_PUBLIC_API_URL` with `http://localhost:5000/api/v1` as
the only fallback. A second constant, or a host written into a module, MUST NOT exist.

#### Scenario: A screen needs data

- **WHEN** a screen needs a record from the API
- **THEN** it calls a function in `src/lib/`, which calls the client, which builds the URL
  from the one base constant

#### Scenario: The environment points somewhere else

- **WHEN** `NEXT_PUBLIC_API_URL` is set at build time
- **THEN** every call uses it, with no other change

### Requirement: The token store

The client MUST send the access token as `Authorization: Bearer <token>` on every request
except the four that must not carry one: `/auth/login`, `/auth/signup`, `/auth/refresh` and
`/auth/forgot-password`.

The store MUST hold `accessToken` and `refreshToken` for the signed-in person and nothing
else. It MUST be written only after the API confirms a sign-in, and cleared by `signOut` and
by a failed refresh.

A token MUST NOT be written to a URL, a log line, a `data-` attribute or an error message.

#### Scenario: A signed-in call

- **WHEN** a request is made while a token is stored
- **THEN** the request carries it in the `Authorization` header and the token appears nowhere
  else

#### Scenario: A call with no token

- **WHEN** a request is made and the store is empty
- **THEN** the request is sent without an `Authorization` header, and the 401 that follows is
  handled as a failure, not as a crash

### Requirement: Refresh once, then give up

On a `401` the client MUST try `POST /auth/refresh` once with the stored refresh token, and
MUST retry the original request once with the new access token.

Two kinds of call are exempt, because their 401 is not a dead session. A call carrying a token
the caller supplied (a verification or reset token) MUST NOT refresh or clear anything: the
person's own session is not on the line. So MUST the four public paths: someone typing a wrong
password must not end the session they already had.

If the refresh fails, or the retry is also a `401`, the client MUST clear the token store and
report a failure that a screen can turn into a sign-in prompt. It MUST NOT retry a second
time.

Concurrent requests that all receive a 401 MUST share one refresh attempt, not one each.

#### Scenario: An expired access token

- **WHEN** a call returns 401 because the access token expired
- **THEN** one refresh happens, the new token is stored, the original call is retried once and
  its result is returned as if nothing happened

#### Scenario: The refresh token is dead

- **WHEN** the refresh call itself fails
- **THEN** the store is cleared, the original call reports `{ ok: false, message }`, and no
  further request is made

#### Scenario: The retry fails too

- **WHEN** the retried call also returns 401
- **THEN** the store is cleared, the unauthorized handler runs once, and no third attempt is
  made

#### Scenario: A wrong password while signed in

- **WHEN** a signed-in person submits a wrong password and the API answers 401
- **THEN** no refresh is attempted, the stored pair is untouched, and the person stays signed in

#### Scenario: Three calls fail at once

- **WHEN** three calls return 401 in the same tick
- **THEN** exactly one `POST /auth/refresh` is made and all three are retried with the result

### Requirement: One failure shape

A failure MUST be `{ ok: false, message: string, fieldErrors?: Record<string, string> }`.

The API answers a validation failure with a field map, `{ error: { email: "..." } }`, and
every other failure with `{ error: { message } }`. The client MUST read both: a field map
becomes `fieldErrors` and its first value becomes `message`, so a screen that shows only
`message` still says something true.

A network failure MUST answer with a message about the connection. A response body that is
not JSON MUST NOT throw.

#### Scenario: A field failure

- **WHEN** sign-up is rejected with `{ error: { email: "Invalid email address" } }`
- **THEN** the caller receives `fieldErrors.email` and a `message` equal to that text

#### Scenario: The server is down

- **WHEN** the request never reaches a server
- **THEN** the caller receives `{ ok: false, message }` about the connection, and the app does
  not crash

#### Scenario: A 500 with an HTML body

- **WHEN** a response is not JSON
- **THEN** the caller receives a failure with a generic message, not a parsing exception

### Requirement: The envelope is unwrapped in one place

The API answers success as `{ timestamp, status, success, data }`. The client MUST return
`data` to its caller and MUST NOT return the envelope.

`GET /auth/me` is the one endpoint that nests its payload as `data.data`. The backend fix
removes that, and until it lands the client MUST NOT special case it in three screens.

#### Scenario: A list call

- **WHEN** `GET /reports` answers `{ success: true, data: [ ... ] }`
- **THEN** the caller receives the array
