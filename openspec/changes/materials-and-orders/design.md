# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Stock is derived from an append-only `material_movements` table | An audit trail for free, no drifting counter, a correction is a new row |
| D2 | No prices, totals or payment state anywhere | Money is a hard stop in the house rules. Q1 asks if you want prices |
| D3 | Receiving writes all movements in one transaction guarded by a status check (`WHERE status = 'draft'`) | Two parallel receives cannot double count |
| D4 | PO numbers come from a per-Workspace counter row updated with `UPDATE ... RETURNING` | Unique, ordered, no race, no reliance on `max()+1` |
| D5 | Approver must differ from requester | The point of an approval step. With a single Admin who raised it, the order waits for a Head of that Space. Q2 |
| D6 | PDF is the browser's "save as PDF" on a print page | Avoids a PDF dependency and a render service. Server PDFs later if asked. Q3 |
| D7 | Email goes through the existing queue, only to the supplier's address or a Member, 50 a day | Stops the feature becoming a mail relay |
| D8 | Negative stock is allowed with a flag | Paper records arrive late. Blocking would make staff stop recording |
| D9 | Delivery photos reuse the signed-upload path with a `delivery-notes` folder | Same pattern as attachments and attendance |
| D10 | Audit entries go to the Workspace `audit_logs` | Workspace actions, so the Workspace log is right |
| D11 | Reading a delivery note from a photo is a separate later change | It needs a vision model that `cloudflare-ai-provider` has not verified |

## Backend

All routes under `/workspaces/:wsId/...`. Guards on each: `jwt.validateToken`, `requireCaller`, Zod, `requireMembership`, then the
role and Space check in the service. A non-member gets 404, a wrong role 403.

| Route | Body or query | Success | Errors |
|---|---|---|---|
| `GET/POST /materials`, `PATCH /materials/:id`, `POST /materials/:id/archive` | `{ name, unit, sku? }` | 200/201 `Material` | 400, 403, 404, 409 (name) |
| `GET/POST /suppliers`, `PATCH /suppliers/:id` | `{ name, email?, phone? }` | 200/201 `Supplier` | 400, 403, 404 |
| `GET /stock?spaceId=` | | 200 `[ { materialId, name, unit, onHand, negative } ]` | 400, 403 |
| `POST /stock/use` | `{ spaceId, materialId, quantity, note? }` | 201 `Movement` | 400, 403, 404 |
| `POST /stock/adjust` | `{ spaceId, materialId, quantity, reason }` | 201 `Movement` | 400, 403 (Admin or Head) |
| `GET/POST /deliveries`, `GET/PATCH /deliveries/:id` | `{ spaceId, supplierId, ref?, orderId?, lines, photoKeys, note? }` | 200/201 `DeliveryNote` | 400, 403, 404, 409 (not draft) |
| `POST /deliveries/:id/receive`, `/dispute` | `{ reason }` for dispute | 200 | 403, 404, 409 |
| `GET /deliveries/:id/photos/:n` | | 200 `{ url, expiresInSeconds: 300 }` | 403, 404 |
| `GET/POST /orders`, `GET/PATCH /orders/:id` | `{ spaceId, supplierId, lines: [{ materialId, quantity }], note? }` | 200/201 `Order` | 400 (incl. `unitPrice`), 403, 404, 409 |
| `POST /orders/:id/submit`, `/approve`, `/return`, `/send`, `/cancel` | `{ reason }` for return and cancel | 200 `Order` | 403, 404, 409 |
| `POST /orders/:id/email`, `POST /deliveries/:id/email` | `{ to: "supplier" \| membershipId }` | 202 | 400, 403, 404, 429 |
| `GET /orders/:id/print`, `/deliveries/:id/print` | | 200 HTML data for the print page (JSON) | 403, 404 |
| `POST /exports` | existing route, `kind: "orders" \| "deliveries" \| "stock"` | 202 | 400, 403 |

Roles in the service: Staff create orders and deliveries and use stock in their own Space. A Head of the Space also approves,
returns, sends and adjusts. An Admin does all, in every Space.

Limits: name 2 to 80, unit 1 to 16, quantity above 0 and at most 1,000,000 with three decimals, 50 lines per record, 5 photos,
note 1,000.

## Data

Migration `0011_materials_orders.sql`, after `0010`. Tables (all with `workspace_id`, `created_at`, indexes on
`(workspace_id, ...)` for the list queries):

```sql
CREATE TABLE IF NOT EXISTS materials (id bigserial PRIMARY KEY, workspace_id bigint NOT NULL REFERENCES workspaces(id), name text NOT NULL, unit text NOT NULL, sku text, archived_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS materials_name ON materials (workspace_id, lower(name)) WHERE archived_at IS NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS suppliers (id bigserial PRIMARY KEY, workspace_id bigint NOT NULL REFERENCES workspaces(id), name text NOT NULL, email text, phone text, archived_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS delivery_notes (id bigserial PRIMARY KEY, workspace_id bigint NOT NULL REFERENCES workspaces(id), space_id bigint NOT NULL REFERENCES spaces(id), supplier_id bigint NOT NULL REFERENCES suppliers(id), order_id bigint, ref text, status text NOT NULL DEFAULT 'draft', photo_keys text[] NOT NULL DEFAULT '{}', note text, dispute_reason text, created_by bigint NOT NULL REFERENCES memberships(id), received_by bigint REFERENCES memberships(id), received_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS delivery_note_lines (id bigserial PRIMARY KEY, delivery_note_id bigint NOT NULL REFERENCES delivery_notes(id), material_id bigint NOT NULL REFERENCES materials(id), quantity numeric(14,3) NOT NULL CHECK (quantity > 0));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS purchase_orders (id bigserial PRIMARY KEY, workspace_id bigint NOT NULL REFERENCES workspaces(id), space_id bigint NOT NULL REFERENCES spaces(id), supplier_id bigint NOT NULL REFERENCES suppliers(id), number integer NOT NULL, status text NOT NULL DEFAULT 'draft', note text, requested_by bigint NOT NULL REFERENCES memberships(id), approved_by bigint REFERENCES memberships(id), approved_at timestamptz, sent_by bigint REFERENCES memberships(id), sent_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS purchase_orders_number ON purchase_orders (workspace_id, number);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS purchase_order_lines (id bigserial PRIMARY KEY, order_id bigint NOT NULL REFERENCES purchase_orders(id), material_id bigint NOT NULL REFERENCES materials(id), quantity numeric(14,3) NOT NULL CHECK (quantity > 0), received numeric(14,3) NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS material_movements (id bigserial PRIMARY KEY, workspace_id bigint NOT NULL REFERENCES workspaces(id), space_id bigint NOT NULL REFERENCES spaces(id), material_id bigint NOT NULL REFERENCES materials(id), kind text NOT NULL, quantity numeric(14,3) NOT NULL, delivery_note_id bigint REFERENCES delivery_notes(id), reason text, created_by bigint NOT NULL REFERENCES memberships(id), created_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS movements_stock ON material_movements (workspace_id, space_id, material_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS order_counters (workspace_id bigint PRIMARY KEY REFERENCES workspaces(id), last_number integer NOT NULL DEFAULT 0);
```

`delivery_notes.order_id` gets its foreign key to `purchase_orders` in the same migration, after both tables exist. Additive only.

## Frontend

- `/dashboard/materials`: stock table per Space, "Use material" and (Head or Admin) "Adjust", catalog and suppliers tabs.
- `/dashboard/deliveries`: list, new delivery form (supplier, lines, photos), receive and dispute actions, empty and error states.
- `/dashboard/orders`: list with state chips, new request, detail with the state actions allowed for the viewer (never a button
  the server will refuse), print view, Email dialog (supplier or a Member only).
- `src/lib/materials.ts`, `deliveries.ts`, `orders.ts` plain functions with `scripts/*.test.ts` (state rules for which actions
  show, quantity parsing, never-throw).
- Copy: no em dash, no "weekly". Empty values say "None" or "Not set".

## Rejected

- A stock counter column: drifts and loses history.
- Prices and totals: money, needs your approval.
- A PDF library in v1: a new dependency for something the browser does.
- Free-form email recipients: a spam relay.

## Open questions

- Q1: Do you want unit prices and totals on orders later? That is a money change and stops for approval.
- Q2: Self approval when a Space has one Head and one Admin. Default: strict, a different person approves.
- Q3: Server PDF later. Default: print page only.
- Q4: Which plans get materials and orders. Default: every plan.
- Q5: Do Heads see stock across Spaces. Default: own Spaces only.

## Order of work

Migration `0011`, then backend (catalog, stock, deliveries, orders, email, exports), then frontend. Additive. Delivery note
reading from a photo is a separate change.

## Acceptance checks

- AC1: Staff cannot create or edit a material or supplier; Heads and Admins can; an archived material is not offered but stays on old records.
- AC2: Stock equals received plus adjusted minus used, and a correction is a new row.
- AC3: Using more than on hand is saved with `negative_stock`.
- AC4: Receiving writes one movement per line, once; two parallel receives give one success and one 409.
- AC5: A disputed note changes no stock and shows its reason.
- AC6: A part delivery against an order records received quantities, and the order stays `sent` until every line is complete.
- AC7: A line with `unitPrice` is rejected with 400.
- AC8: Nobody approves their own order; sending needs `approved`; backwards moves are refused.
- AC9: Two simultaneous orders get different numbers, in order.
- AC10: Sending queues an email to the supplier, none inline; a supplier with no email gives 400.
- AC11: Emailing to an address that is neither supplier nor Member gives 400; the 51st in a day gives 429.
- AC12: A Staff member in another Space gets 403 on stock and 404 on another Workspace's records.
- AC13: Every state change has an audit entry.
- AC14: CSV exports neutralise formula cells; the print page has no navigation.
