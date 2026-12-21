# delivery-notes

## Purpose

How a delivery is recorded on site, checked against an order, and turned into stock.

## ADDED Requirements

### Requirement: A member records a delivery

A member of a Space MUST be able to create a delivery note with a supplier, an optional supplier reference, optional purchase
order, one to 50 lines (material and quantity above zero), up to 5 photos of the paper note, and a note. It MUST start as `draft`.

#### Scenario: Draft

- **WHEN** a Staff member saves a delivery note
- **THEN** it is `draft`, stock is unchanged, and they can still edit it

### Requirement: Receiving writes stock once

Marking a delivery `received` MUST write one `received` movement per line in one transaction, set the time and the person from
the server, and make the note read only. Receiving the same note twice MUST be refused with 409 and MUST NOT write movements twice.

#### Scenario: Receive

- **WHEN** a draft with two lines is received
- **THEN** two movements exist and the note is `received`

#### Scenario: Double submit

- **WHEN** two parallel requests receive the same note
- **THEN** exactly one succeeds, the other gets 409, and there are two movements, not four

### Requirement: A dispute keeps the facts

A delivery MAY be marked `disputed` with a reason. A disputed note MUST NOT change stock. An Admin or Head MAY resolve it to
`received` (writing movements) or leave it.

#### Scenario: Short delivery

- **WHEN** a member marks a note disputed with "20 bags short"
- **THEN** stock is unchanged and the reason is shown to Heads and Admins

### Requirement: A delivery against an order updates the order

When a delivery names a purchase order, receiving it MUST record the received quantity on the order lines. The order MUST become
`received` when every line is fully received and stay `sent` otherwise.

#### Scenario: Part delivery

- **WHEN** 30 of 50 ordered bags arrive
- **THEN** the order stays `sent` with 30 of 50 received

### Requirement: Photos of the note are private

Photos MUST go to the bucket through a signed upload from the `delivery-notes` folder (images and PDF, 5 MB) and be read through
5 minute signed links by members who can see the note.

#### Scenario: Outsider

- **WHEN** a user outside the Workspace asks for a photo link
- **THEN** the answer is 404
