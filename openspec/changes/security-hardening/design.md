# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `secureHeaders` and `bodyLimit` from `hono`, no new dependency | Both ship in Hono 4. A dependency is a stop in AGENTS.md |
| D2 | Headers come from the app, not the load balancer or Amplify console | Works the same locally, on staging, on production and behind any future proxy. Nothing to forget in a console |
| D3 | HSTS `max-age=31536000; includeSubDomains`, no `preload` | One year is the usual floor. `preload` is nearly irreversible and the apex, `www`, `staging` and `api-*` hosts must all be HTTPS first. Revisit later |
| D4 | The API CSP is not needed. The API sends JSON | `X-Content-Type-Options: nosniff` and `Cross-Origin-Resource-Policy: same-site` cover it. A CSP on JSON adds nothing |
| D5 | Frontend CSP is Report-Only for one release, then enforced | A strict CSP on Next 16 with Tiptap, GSAP and Turbopack can break styles or hydration. Nonces for inline scripts need dynamic rendering, which the app limits with Cache Components. Report-only lets us find the real violations |
| D6 | The 1 MB JSON limit is global, and the multipart routes mount their own 10 MB limit before the global one | A Report save is at most about 100 KB. The only large bodies are the legacy file routes. Direct to S3 uploads (see `report-attachments-s3`) never reach the API |
| D7 | The limit middleware runs first, before auth and Zod | An anonymous 2 MB body must not cost a hash or a query |
| D8 | `Cache-Control: no-store` on every response that needed a token | Prevents a shared computer's back button or a proxy cache from showing another person's data |
| D9 | The frontend reads 413 as a plain message | The envelope already carries one. Add the case to the shared client error mapper |

## Backend

- Order in `app/server.ts`: request id and logger, `bodyLimit` (1 MB JSON; 10 MB on `POST /upload` and `PUT /user/avatar`
  by route), `secureHeaders`, CORS, then routers. The 413 handler returns the envelope `{ timestamp, status: 413, success:
  false, error: { message: "That request is too large." } }`.
- Headers config: `strictTransportSecurity: "max-age=31536000; includeSubDomains"`, `xContentTypeOptions: "nosniff"`,
  `xFrameOptions: "DENY"`, `referrerPolicy: "no-referrer"`, `crossOriginResourcePolicy: "same-site"`. Hono's default
  extras that do not suit a JSON API (`Cross-Origin-Opener-Policy`, `X-XSS-Protection`) are left as defaults.
- `no-store` is added in the same place the token is validated (`jwt.validateToken`), so no route can forget it.
- No change to any route, status or JSON shape except the new 413. Backward compatible.

## Data

No data change. No migration.

## Frontend

- `next.config.ts` `headers()` for `/:path*`, built by a pure function `securityHeaders(env)` in `src/lib/security-headers.ts`
  with tests, so the policy is testable without Next. The CSP allows only: `'self'`; the API origin from
  `NEXT_PUBLIC_API_URL` (no second constant); the storage bucket host and `cdn.reportlee.app`; the font host and image host
  already named in `next.config.ts`; `'unsafe-inline'` for styles only while Tailwind and Tiptap need it, with a comment.
  Script: `'self'` plus Next's required hashes or nonce, decided during the report-only run.
- `scripts/check-headers.mjs <baseUrl...>` fetches each URL, lists missing headers and exits 1. Used before release and in
  Gate 3 against staging.
- The shared client error mapper in `src/lib/api.ts` maps 413 to the message in the spec.
- Screens: none change. States: none.

## Rejected

- Enforcing the CSP straight away: see D5.
- HSTS preload: see D3.
- A WAF in front of the ALB: a bigger, paid change. The body limit and the login throttle cover the cases found.
- Setting headers in the Amplify console: not versioned, easy to lose.

## Order of work

Backend first (limit, headers, tests), deploy to staging, run `check-headers`. Then the frontend headers in report-only
mode, deploy to staging, use every screen as each role with the console open, fix violations, then flip to enforced.

## Acceptance checks

- AC1 `curl -D -` on any API route shows all five headers, including on a 401 and a 404.
- AC2 An authenticated response has `Cache-Control: no-store`.
- AC3 A 2 MB JSON login body answers 413 in the envelope without a database call (verified by a test that counts queries).
- AC4 A chunked body without a length is refused at 1 MB. A 9 MB multipart upload still works.
- AC5 The Report form saves a full report. The ALB health check still gets 200.
- AC6 Every frontend page has the baseline headers. Report-only violations list is empty for the allowed hosts across all
  roles and screens.
- AC7 `check-headers.mjs` fails on a host with a missing header and passes on staging after the change.
- AC8 The browser still allows geolocation in the Report form.

## Open questions

- Q1 Do you want HSTS preload later? Default: not now.
