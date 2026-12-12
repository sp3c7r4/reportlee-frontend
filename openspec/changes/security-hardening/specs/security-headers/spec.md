# Security headers capability

## Purpose

Every Reportlee host tells the browser how to treat its responses, so a framing, sniffing, downgrade or script injection
attack has less room.

## ADDED Requirements

### Requirement: The API sends the baseline headers on every response

Every answer from the API, including errors and 404s, MUST carry the headers below.

#### Scenario: A normal answer

- **WHEN** a client calls any API route
- **THEN** the response has `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` and `Cross-Origin-Resource-Policy: same-site`

#### Scenario: An error answer

- **WHEN** the route answers 401, 404 or 500
- **THEN** the same headers are present

#### Scenario: Authenticated data is not cached

- **WHEN** a route needs a token
- **THEN** the response has `Cache-Control: no-store`

#### Scenario: The health check

- **WHEN** the load balancer calls `/`
- **THEN** it still answers 200 and the extra headers do not change the status

#### Scenario: Local development

- **WHEN** the API runs over plain HTTP on localhost
- **THEN** it still sends the headers, and the browser ignores HSTS on HTTP

### Requirement: The frontend sends the baseline headers on every page

Every page response from the frontend MUST carry the baseline headers.

#### Scenario: A page

- **WHEN** a browser loads any page of the app
- **THEN** the response has `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin` and `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`

#### Scenario: Location still works

- **WHEN** a Report asks for the person's location
- **THEN** the browser allows it because the policy lets the app itself use geolocation

### Requirement: A Content-Security-Policy limits where code and data come from

The frontend MUST send a Content-Security-Policy that lists only the hosts it needs, introduced first in report-only mode.

#### Scenario: Report-only first

- **WHEN** the policy is introduced
- **THEN** it is sent as `Content-Security-Policy-Report-Only` for one release, and the app is used on every screen with
  the console open to find violations

#### Scenario: Enforced

- **WHEN** no violation remains for the allowed hosts
- **THEN** it is sent as `Content-Security-Policy` with `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`,
  `base-uri 'self'`, `form-action 'self'`, and the exact hosts the app needs for the API, the storage bucket, the image
  CDN and the font host

#### Scenario: A host that is not listed

- **WHEN** a page tries to load a script from a host that is not listed
- **THEN** the browser blocks it

### Requirement: A release is checked against the real hosts

A release MUST NOT go out unless a script has confirmed the required headers on the live hosts.

#### Scenario: The header check

- **WHEN** the release script runs `scripts/check-headers.mjs` against a base URL
- **THEN** it exits non-zero and names the host and the missing header if any required header is absent
