# purchase-orders

## Purpose

How a need on site becomes an approved order to a supplier, with a clear record of who asked, who approved and what was sent.

## ADDED Requirements

### Requirement: Orders carry quantities, not prices

A purchase order MUST list materials and quantities and MUST NOT store or show a price, a total or a payment status.

#### Scenario: Price sent anyway

- **WHEN** a client posts a line with a `unitPrice`
- **THEN** the field is rejected with 400 and nothing is stored

### Requirement: States and who moves them

An order MUST move `draft`, `submitted`, `approved`, `sent`, `received` or `cancelled`. A Space member MUST be able to create and
submit. A Head of that Space or an Admin MUST be able to approve or return it. Nobody MUST approve an order they requested.
Sending MUST need `approved`. Moving backwards MUST be refused except `submitted` returned to `draft`.

#### Scenario: Self approval

- **WHEN** a Head approves an order they requested
- **THEN** the answer is 403 and the state is unchanged

#### Scenario: Skipping approval

- **WHEN** someone sends a `submitted` order
- **THEN** the answer is 409

### Requirement: Numbers are unique and ordered per Workspace

Each order MUST get a number `PO-0001` and up, unique in the Workspace, assigned by the server without gaps from retries.

#### Scenario: Two at once

- **WHEN** two orders are created at the same moment
- **THEN** they get different numbers

### Requirement: Sending emails the supplier through the queue

Sending MUST queue an email to the supplier's saved address with the order lines in the body and a CSV, MUST record who sent it
and when, and MUST NOT send inline in the request. A supplier with no email MUST make the send fail with a field error.

#### Scenario: No email on the supplier

- **WHEN** an Admin sends an order to a supplier with no email
- **THEN** the answer is 400 with an error on the supplier and the order stays `approved`

### Requirement: Emailing a record is limited

Emailing an order or delivery note MUST go only to the supplier's saved address or to an active Member of the Workspace. A
Workspace MUST be limited to 50 record emails a day. Each send MUST be written to the audit log.

#### Scenario: Arbitrary address

- **WHEN** a caller asks to email an order to `someone@example.com` who is not a supplier or Member
- **THEN** the answer is 400 and nothing is queued

### Requirement: Export and print

An order, a delivery note and a stock list MUST be exportable as CSV through the exports flow and viewable as a print page that
the browser can save as PDF.

#### Scenario: Print page

- **WHEN** an Admin opens the print view of an order
- **THEN** the page shows number, Space, supplier, lines, requester, approver and dates, with no navigation chrome

### Requirement: Every change is audited

Create, submit, approve, return, send, cancel, receive and dispute MUST write a Workspace audit entry with the actor and record.

#### Scenario: Approve

- **WHEN** an order is approved
- **THEN** an entry `order.approved` names the order and the approver
