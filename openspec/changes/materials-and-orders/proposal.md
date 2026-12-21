## Why

Site teams receive goods and use materials every day, and today that lives on paper and in chat. A client asked for material and
goods tracking, delivery notes and purchase orders as digital records that can be exported or emailed.

## What changes

- A materials list per Workspace (name, unit) and suppliers (name, email), with a running stock figure per material per Space.
- Delivery notes: staff record what arrived, with lines and photos of the paper note, and mark it received or disputed.
- Purchase orders: staff request, a Head or Admin approves, then it is sent to the supplier. Lines carry quantities only.
- Staff log material used on site. Stock is the sum of received, used and adjusted movements.
- Every record can be exported (CSV and a print page) and emailed to the supplier or a Workspace member.

## Capabilities

### New Capabilities

- `materials-catalog`: materials, suppliers, movements and stock.
- `delivery-notes`: recording and receiving a delivery.
- `purchase-orders`: requesting, approving, sending and receiving an order.

### Modified Capabilities

None.

## Impact

- BE: new `src/modules/material/`, `supplier/`, `delivery-note/`, `purchase-order/`, migration `0011_materials_orders.sql`, a
  `delivery-notes` presign folder, an email template and an `order` export kind.
- FE: `/dashboard/materials`, `/dashboard/deliveries`, `/dashboard/orders`, `src/lib/materials.ts`, `deliveries.ts`, `orders.ts`.
- Six new tables and a new approval flow: needs your approval and a fresh-context review.
- **No prices, totals or payments.** A purchase order here is a request for quantities. Adding a unit price or a total is money
  under the house rules and stops for your approval (Q1). No new dependency: print is a styled page, not a PDF library.
- Production is not touched until you say "go prod".
