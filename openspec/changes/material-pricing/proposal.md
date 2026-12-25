## Why

Stock is tracked in quantities only, so nobody can say what it is worth. Source: "Reportlee: Refined Feature List", item 4.1.

This reverses `materials-and-orders` D2 ("no prices"). Money is a hard stop in this product: nothing is built until the
owner approves this change. No payments are involved, only recorded prices.

## What Changes

- A unit price and currency (NGN by default) on each material.
- Value per item (quantity on hand x unit price) and a section total.
- Only permitted roles see or edit prices. Every change is kept.

## Capabilities

### New Capabilities
- `material-pricing`: recording prices, showing value, who sees them, and their history.

### Modified Capabilities

None.

## Impact

Backend: one migration, material and stock responses gain price fields for permitted callers. Frontend: Materials screen.
No new dependency.
