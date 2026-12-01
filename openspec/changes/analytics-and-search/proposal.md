# Analytics and search

## Why

Audit F-12, F-13. My record says a submitting Staff member is missing; Search ignores `?q=` and searches samples;
no backend route exists.

## What changes

- My record computes from `GET /reports?workspaceId` and the current period.
- New `GET /workspaces/:wsId/search?q=` over reports the caller can read.
- Team analytics shows an honest "Not available yet" state until its endpoints exist; no invented figures.

## Capabilities

- New: `analytics`. New: `search`

## Impact

- BE: search route. FE: three screens. No migration. Read-only; self-review.
