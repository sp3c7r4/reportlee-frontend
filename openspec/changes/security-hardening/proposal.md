# Security hardening

## Why

The local end to end test found two gaps that matter before more customers arrive:

1. **No security headers.** Neither `api-staging.reportlee.app` nor the Amplify frontend sends HSTS, `X-Content-Type-Options`,
   frame protection, a referrer policy or a Content-Security-Policy. A page can be framed by another site (clickjacking),
   a downgraded first visit is not forced to HTTPS, and a script injection would run with no second line of defence. Tokens
   sit in browser storage, which raises the cost of a script injection.
2. **No request body size limit.** A 2 MB JSON login body was parsed and answered 401 instead of being refused. Every
   JSON route is an easy way to make a 2 vCPU instance burn CPU and memory.

## What changes

- **API:** Hono's built-in secure headers on every response, `Cache-Control: no-store` on authenticated responses, and a
  body limit of 1 MB for JSON that answers 413 in the normal error envelope. The legacy multipart upload route keeps its own
  10 MB limit.
- **Frontend:** the same headers from `next.config.ts` on every page, and a Content-Security-Policy that first runs in
  report-only mode and is then enforced.
- **Proof:** a script that fetches the real staging hosts and fails if a header is missing, run before each release.

## Capabilities

### New Capabilities
- `security-headers`: the response headers every Reportlee host must send.
- `request-limits`: the largest request the API will read.

### Modified Capabilities
- None.

## Impact

- **Backend:** `app/server.ts` or `src/routes/router.ts` (two middlewares from `hono`, no new dependency), tests.
- **Frontend:** `next.config.ts` `headers()`, a `scripts/headers.test.ts` for the policy builder, `docs/` note.
- **Infra:** none. HSTS is sent by the app so it applies on the ALB, on Amplify and locally. No Terraform change.
- No migration, no new dependency, no money. Not auth: it adds headers and a limit and changes no permission.
- **Risk:** a CSP that is too strict breaks the app. Hence report-only first (see D5).
