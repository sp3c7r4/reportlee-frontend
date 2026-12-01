# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Search is SQL `ILIKE` over the three report sections, scoped in the query: Staff their own, a Head their own and their Space, an Admin every submitted report. Drafts only to their author | The scope is one rule, the same as a read, and a report outside it is never read |
| D2 | The query is parameterized and `%` and `_` are escaped | Injection and wildcard abuse |
| D3 | Team analytics (Head, Admin) shows an honest "not available yet" state; only the personal record has data behind it | Inventing figures is the bug being fixed. Server totals are their own change |
| D4 | Members and Spaces are no longer searched from the panel | The API searches reports only; the samples that stood in for the rest are gone |
| D5 | A match inside markup (a tag name) is dropped after the text is read, so "strong" does not find every bold word | The stored text is sanitised HTML; matching it in SQL is cheap, the exact check is in code |

## Backend

`GET /workspaces/:wsId/search?q&limit`: `jwt.validateToken`, `requireCaller`, Zod params, `requireMembership` (404 for a stranger), Zod query (`q` 2 to 100 characters after trimming, `limit` 1 to 50, default 20); 200 `data: SearchHitDto[]` with `{reportId, periodLabel, authorName, snippet, submittedAt}`; 400 with a field error; 401. `%`, `_` and `\` in `q` are escaped. The query text is kept out of the logs.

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
- AC4 Head and Admin analytics say they are not available and show no figures.
