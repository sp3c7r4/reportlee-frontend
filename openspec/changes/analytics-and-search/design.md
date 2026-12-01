# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Search is SQL `ILIKE` over the sanitized section text, scoped by the same rule as the review list | No new infra; scope is one rule |
| D2 | The query is parameterized and `%` and `_` are escaped | Injection and wildcard abuse |
| D3 | Team analytics shows an honest empty state | Inventing figures is the bug being fixed |

## Backend

`GET /workspaces/:wsId/search?q&limit`: jwt, caller, M, Zod (`q` 2 to 100 chars); 200 `data: SearchHitDto[]`
with `{reportId, periodLabel, authorName, snippet}`; 400, 401, 404.

## Data

No migration. No index (revisit at volume).

## Frontend

- States: idle, loading, results, empty, failed. Calls: the route above and `GET /reports?workspaceId`.
- Types: `SearchHit`.

## Rejected

- A full-text index now: no volume to justify it.

## Order of work

Backend tests and route, client, screens.

## Acceptance checks

- AC1 `?q=` triggers a search.
- AC2 A Staff member never sees another person's report.
- AC3 My record shows 1 of 1.
