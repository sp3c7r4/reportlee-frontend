## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Until `custom-roles` ships: Admins edit prices, Admins and Heads see them, staff do not | Safe default |
| D2 | The server leaves price fields out for callers who may not see them | Hiding in the screen is not a rule |
| D3 | Money is `numeric(14,2)`, sent as strings, totals computed on the server | No float drift, one source |
| D4 | No currency conversion. Totals are given per currency | Conversion needs rates we do not have |
| D5 | Price history is append only | Traceability |
| D6 | No prices on orders, deliveries, exports or emails | Not asked. Order lines keep rejecting `unitPrice` |

## Backend

Guards as the existing stock routes: `jwt.validateToken`, `requireCaller`, Zod, `requireMembership`, role in the service.

| Route | Body | Success | Errors |
|---|---|---|---|
| `PUT /workspaces/:wsId/materials/:id/price` | `{ unitPrice: "1250.00" or null, currency }` | 200 `Material` | 400, 403, 404 |
| `GET /workspaces/:wsId/materials/:id/price-history` | | 200 `[ { unitPrice, currency, byName, at } ]` | 403, 404 |
| `GET /materials`, `GET /stock` (existing) | | adds `unitPrice`, `currency`, `value`; `/stock` adds `totals: [{ currency, value }]` | only for permitted callers |

`GET /stock` returns an array today. Adding totals would change its shape, so totals go on a new
`GET /workspaces/:wsId/stock/value?spaceId=` (same guards). Negative stock counts as zero value.

## Data

Migration `0014_material_prices.sql` (next free number). `materials.unit_price numeric(14,2) NULL CHECK (>= 0)`,
`materials.currency char(3) NOT NULL DEFAULT 'NGN'`, `material_price_history(id, workspace_id, material_id,
unit_price, currency, changed_by, created_at)`.

## Frontend

`materials-screen.tsx`: price and value columns, section total, edit price form, history list. Nothing price related
renders when the server sends no price fields. A material with no price shows "Not set" and is left out of the total.

## Rejected

Price per delivery or weighted average cost (a bookkeeping feature); client-side totals.

## Order

Migration, backend, frontend. Additive.

## Open questions

- May Heads see prices? Default: yes.

## Acceptance

- AC1 Admin sets a price; value and total match quantity x price.
- AC2 Staff responses carry no price field at all.
- AC3 Head and staff get 403 on editing.
- AC4 Every change appears in history with who and when.
- AC5 A negative or three-decimal price is a 400.
