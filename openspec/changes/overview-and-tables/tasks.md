## Tasks

- [x] 1. FE+BE: `periodLabel` on the report DTO (backend commit c2ed5dc)
- [x] 2. FE: `recharts` added
- [x] 3. FE: `src/lib/overview.ts` with 11 tests
- [x] 4. FE: Overview screen and charts
- [x] 5. FE: nav, redirects, remove Home and Analytics screens
- [x] 6. FE: My reports table
- [x] 7. FE: Review table

## Validation

- biome (touched files): no diagnostics. `tsc --noEmit`: clean. `npm test`: 316/316. `npm run build`: compiled. Total 43 s.
- Backend: `tests/reports.test.ts`, `workspace-reports`, `comments`, `review-decisions`: 99/99.
- em/en dash scan on touched files: no hits.
- Final gate (2026-12-02): biome clean on touched files (6 pre-existing diagnostics in untouched src/lib files); `tsc` clean; `npm test` 320/320; `npm run build` compiled; dash scan clean. 85 s.
- Browser, light mode, local QA accounts: Admin, Head and Staff Overview (no page scroll at 1440x900 and 1280x888; Admin ledger, charts); Chart and Table toggle clicked (numbers match, toggles back); 390px Overview (stacks, no horizontal overflow); My reports with a row (filter, empty filter, row click) at desktop and as cards at 390px; report page at 390px; submit form at 390px; Review as cards with scrolling tabs at 390px.
- Fixes found by the pass: chart headers wrapped at 1280 (toggle now icon-only below 2xl); ledger hid the review badge on mobile; mobile My reports had no Submit action; save bar sat under the tab bar; empty KPIs card; changes-requested was never an attention item (added, with a test).
- Not checked: dark mode on the final Overview, a window under 700px tall, Starter-plan hidden-report rows.
