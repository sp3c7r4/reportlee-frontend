# Tasks

- [x] 1.1 BE Migration `0011_materials_orders.sql` and models; apply to local only
- [x] 1.2 BE Materials and suppliers with role rules (AC1)
- [x] 1.3 BE Movements, stock, use and adjust (AC2, AC3)
- [x] 1.4 BE Delivery notes, receive in one transaction, dispute, photos (AC4, AC5)
- [x] 1.5 BE Purchase orders: states, numbers, no price, approver rule (AC7, AC8, AC9)
- [x] 1.6 BE Delivery against an order updates received quantities (AC6)
- [x] 1.7 BE Email through the queue with recipient rules and the daily cap (AC10, AC11)
- [x] 1.8 BE Export kinds and print data (AC14)
- [x] 1.9 BE Audit entries and the Space and Workspace scope (AC12, AC13)
- [x] 1.10 BE Tests on the real test Postgres: guard, wrong role, other Space, parallel receive, parallel numbers, bad body
- [x] 2.1 FE `src/lib/materials.ts`, `deliveries.ts`, `orders.ts` with tests
- [x] 2.2 FE Materials screen, stock, use and adjust
- [x] 2.3 FE Deliveries screen and form
- [x] 2.4 FE Orders screen, actions by role, print view, email dialog
- [ ] 3.1 Fresh-context review (schema, permissions, email, upload)
- [ ] 4.1 Browser pass at 390 and 1280 as Staff, Head, Admin including every failure state
- [ ] 5.1 Staging: apply `0011` after approval

## Validation

Built on branch `feat/client-batch` (backend `1b2498f`; frontend `12220af`).

- Backend: `tests/stock.test.ts` 13 tests pass on the real test Postgres (AC1 to AC14). A mutation check (self approval guard removed, receive lock removed) made 3 tests fail. `tsc` clean, `check:circular` clean apart from the known cycle.
- Frontend: `npm test` 376 of 376, `tsc` clean, `next build` OK.
- Deviations from this design, decided while building:
  - Lines are `quantity` strings with up to 3 decimals. Stock movements store a signed quantity.
  - The column `purchase_orders.cancel_reason` is named `reason` (it also holds the reason for sending back).
  - One module `src/modules/stock/` and one frontend lib `src/lib/stock.ts` instead of three of each.
  - Email carries the lines in the body, with no CSV attachment (the email queue has no attachments). If the daily cap of 50 is hit while sending an order, the order still moves to `sent` and the email is skipped.
  - The print page is `/print/orders/:id?ws=` and `/print/deliveries/:id?ws=`, outside the dashboard shell, so it has no navigation.
  - Sidebar icons are reused from existing ones.
- Not done: 3.1 fresh-context review, 4.1 browser pass, 5.1 staging migration. `0011` is NOT yet applied to the local dev database (Docker was down).

## Review round 1 (fresh context, 2026-12-22)

Three reviewers (permissions and schema; personal data, uploads and AI; test honesty and frontend) returned CHANGES REQUESTED. Fixed in backend `5dd2c3a` and the frontend commit after `de630d5`: lines-only edits, duplicate material lines refused, empty edits, a Head with no Space refused on attendance review, summary prompt fence escape, signed upload length on report attachments, stream error logging, Staff asking for another Space's stock gets 403, orders cannot be emailed while draft or cancelled, `emailQueued` on send, control characters refused in `ref`, summaries re-queued when a row never got its job, a failed rewrite keeps the old text, invalid photo dates skipped, open attendance shift found over 3 days, "Show older" on orders, deliveries and summaries, honest tests for signed link expiry, audit actor and target, the 50 and 51st email, and API paths.

Known gaps left open (not bugs, recorded so nothing is silent):
- Attendance review list has no "Show older" (50 rows) and no Space filter or Admin Export button on the page (the Admin export is in Settings).
- Summaries list has no Space filter.
- Delivery form cannot link an order or email a delivery, and there is no archive button for materials, so the part-delivery flow (AC6) is API only.
- The report page has no "Checking photo details" state.
- Attendance photo input uses the rear camera.
- The Space of a delivery photo upload for an Admin is checked at save, not at presign.
- Home cards for summaries and check-in, summary emails and the `summary` switch are not built.
- Spec drift to fix in the docs: `attendance-checkin/design.md` still names a `spaceId` in check-in and `/upload/presigned`; the code derives the Space from the Membership and uses `/photo/presign`.
- Browser pass NOT done: the Chrome DevTools tool would not connect.
