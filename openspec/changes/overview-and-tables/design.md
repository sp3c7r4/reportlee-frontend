## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Charts use `recharts@3.11.3` (+ `react-is@19.2.8`) | Requested; supports React 19 |
| D2 | Figures use existing endpoints (`myReports`, `reviewList`, limit 100) | No new aggregate endpoint; the screen says when it is capped |
| D3 | `periodLabel` added to `ReportDto` | Past periods need a name; additive |
| D4 | Series colours are the status tokens | Green here means what green means in a table |
| D5 | Pure logic in `src/lib/overview.ts`, tested in `scripts/overview.test.ts` | Project rule: logic outside React |

## Backend

`GET /reports`, `GET /reports/:id` and submit/draft responses gain `periodLabel: string` (read in one query per page). Guards unchanged. No new endpoint.

## Data

No migration. No table or column change.

## Frontend

Overview with skeleton, error with retry, empty states per panel. My reports and Review keep their logic and dialogs. Mirrored type: `Report.periodLabel?` in `src/data/reports.ts`.

## Rejected

- A new analytics endpoint: more surface, not needed for 100 rows.
- A chart library other than recharts: the owner asked for it.

## Order of work

Backend `periodLabel` (done, backward compatible), then frontend.

## Acceptance checks

- AC1 Staff coverage is one expected report. AC2 Head coverage is their Space. AC3 Admin coverage is all active non-Admins. AC4 Drafts are excluded. AC5 Charts have a Table view. AC6 Old addresses redirect. AC7 Tables on desktop, cards under 768px.
