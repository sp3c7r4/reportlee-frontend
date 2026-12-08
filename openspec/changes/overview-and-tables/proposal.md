## Why

Home and Analytics answered one question in two places, and Head and Admin had no real figures at all. My reports and Review were lists of cards. The product should read as a professional, data-first tool.

## What Changes

- One Overview screen replaces Home, My record, Space analytics and Analytics. The old addresses redirect to it.
- Overview shows what needs the viewer, this period's coverage, submissions by period, and review outcomes, each chart with a table view.
- My reports and Review become tables with status badges (tint plus icon), count filters, and card layouts on small screens.
- Backend (additive): `ReportDto.periodLabel`, so past periods have a name.
- New dependency: `recharts` (with `react-is` as its React 19 peer). Requested by the product owner. Charts are the one thing the UI cannot do with plain markup in a maintainable way.

## Capabilities

### New Capabilities
- `overview`: the merged screen and its figures.

## Impact

- Frontend: `src/lib/overview.ts`, `src/components/overview/*`, `src/components/data/*`, `report-view.tsx` (ReportList), `review-queue.tsx`, `nav.ts`, two redirect pages. Removed: `home-screen.tsx`, `analytics-screen.tsx`.
- Backend: `report.dto.ts`, `report.repository.ts`, `report.service.ts` (one extra query per page, no N+1).
- No migration, no change to an existing field.
