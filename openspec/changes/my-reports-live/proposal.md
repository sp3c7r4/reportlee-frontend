# My reports live

## Why

Audit F-09, F-34. `/dashboard/reports` reads `localStorage`, so a Staff member with a submitted report sees
"No reports yet". The detail panel tells a Head "Reviewed by: Your Head of Space".

## What changes

- `report-view.tsx` lists through `reportsApi.myReports`.
- The detail panel names the reviewer correctly for the Head's own report.

## Capabilities

- Modified: `reports`

## Impact

- FE only, read-only screens. Self-review.
