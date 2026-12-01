# Review decisions

## Why

No route records an approve or request-changes decision. The review screen is honest ("Nothing was saved")
but cannot do its job.

## What changes

- New `POST /reports/:id/review { decision, comment? }`.
- The review queue calls it and the honesty banner is removed.

## Capabilities

- New: `review`

## Impact

- BE: route, service, audit row, notification. FE: review queue.
- Permissions: fresh-context review. No migration if `review_status` and events already hold the values (checked at build time; if not, stop).
