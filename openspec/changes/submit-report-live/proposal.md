# Submit report live

## Why

Audit F-01, F-02, F-14, F-20. The submit screen sends no request, says "Saved just now" and
"Submitted. Your reviewer sees it in Review." while only `localStorage` changes, and is bound to the
frozen `SAMPLE_PERIOD`. The three client calls it needs (`draft`, `saveDraft`, `submit`) exist in
`src/lib/reports.ts` and have no caller. The backend also drops KPI rows it does not know.

## What changes

- `submit-report.tsx` reads the open period from `GET /reporting-periods/current`, loads and saves the
  draft through `GET`/`PATCH /reports/draft`, and submits through `POST /reports/:id/submit`.
- The local `submitReport` stub and the `writeDraft` path are deleted.
- Backend `mergeKpis` rejects a KPI name the Space template does not list, with a field error.
- This change finishes the unfinished submit tasks of `reports-live`.

## Capabilities

- Modified: `reports`

## Impact

- FE: `src/components/reports/submit-report.tsx`, `src/lib/reports.ts`, `scripts/reports.test.ts`.
- BE: `report.service.ts` (`mergeKpis`) and its tests. A request that was silently trimmed now fails with 400.
- Needs fresh-context review (data writes).
