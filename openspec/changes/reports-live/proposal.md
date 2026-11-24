# Reports live

## Why

The Report screens and every screen that counts a Report (Home, Review, Spaces, Analytics,
Search, the Assistant, Settings, the Super Admin console) still draw `src/data/reports.ts` and
`src/data/members.ts` samples. The backend already stores reports, periods, revisions and events,
and its `ReportDto` mirrors the frontend's `Report` field for field, so the gap is the client plus
one missing read: an Admin has no endpoint that lists the Workspace's submitted reports, which is
what the Review screen, the Home counts and the Space page all need.

## What changes

- New `src/lib/reports.ts`: the period, the caller's draft, save, submit, the caller's own list,
  one Report, and the Workspace's review list. Plain functions, tested under `node --test`.
- New backend route `GET /workspaces/:wsId/reports`: the review list, scoped by the caller's role.
  Additive, no migration, no change to an existing response.
- `submit-report.tsx` saves and submits through the API instead of local state; the open period
  comes from the server, not `SAMPLE_PERIOD`.
- `report-view.tsx`, `home-screen.tsx`, `review-queue.tsx` and the Space page's Reports tab read
  the API.
- `src/data/reports.ts` keeps its types and loses its records, `SAMPLE_NOW`, `SAMPLE_PERIOD`,
  `COLLEAGUES` and the sample `Report` rows.

## Capabilities

- `reports`: submitting, reading and reviewing a Report.

## Impact

- Frontend: `src/lib/reports.ts` (new), `src/lib/report-shape.ts` (new, the screen shapes and
  mappers), five components, `src/data/reports.ts`, `scripts/reports.test.ts` (new).
- Backend: `report.dto.ts`, `report.repository.ts`, `report.service.ts`, `report.controller.ts`,
  `report.routes.ts`, `report.schema.ts`, `report.message.ts`, one route registered under the
  workspace router, plus its test file.
- No migration. No dependency. No auth change.
