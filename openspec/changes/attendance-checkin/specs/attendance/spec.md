# attendance

## Purpose

How a staff member records that they are on site, and what the server keeps true while they do.

## ADDED Requirements

### Requirement: A member checks in with a photo and a place

A signed-in Membership MUST be able to check in to one Space of its Workspace it belongs to. The request MUST include a photo key
and SHOULD include a location (latitude, longitude, accuracy in metres). The server MUST set the check-in time itself and MUST NOT
accept a time from the client.

#### Scenario: Happy path

- **WHEN** a Staff member in the Engineering Space checks in with a photo and a location
- **THEN** the answer is 201 with the record, `checkInAt` is the server time, and the record is open

#### Scenario: Location refused by the phone

- **WHEN** the person denies location access and checks in with no location
- **THEN** the check-in is saved, the record carries the flag `no_location`, and the answer is 201

#### Scenario: Weak location

- **WHEN** the reported accuracy is worse than 100 metres
- **THEN** the check-in is saved with the flag `weak_location`

### Requirement: Only one open check-in at a time

A Membership MUST NOT have two open records. A second check-in while one is open MUST be refused with 409.

#### Scenario: Double check-in

- **WHEN** a member with an open record checks in again
- **THEN** the answer is 409 and nothing is created

### Requirement: A member checks out of their open record

Checking out MUST close the caller's own open record with a photo and a location, and the server MUST set the time. It MUST be
refused with 409 when there is no open record. Checking out MUST work even when the Space was archived after check-in.

#### Scenario: Check out

- **WHEN** a member with an open record checks out
- **THEN** the record gets `checkOutAt` from the server, its own photo and flags, and the answer is 200

#### Scenario: Nothing open

- **WHEN** a member with no open record checks out
- **THEN** the answer is 409

### Requirement: A member sees only their own records

`GET /attendance/me` MUST return the caller's records. Another member's record MUST NOT be readable through it.

#### Scenario: Another person's day

- **WHEN** a Staff member asks for a record id that belongs to a colleague
- **THEN** the answer is 404

### Requirement: Photos are private and signed

A photo MUST be uploaded straight to the bucket through a signed URL from the `attendance` folder (images only, 5 MB at most) and
MUST be read only through a short-lived signed link. The server MUST refuse a photo key that the caller's own signed upload did
not produce.

#### Scenario: Someone else's key

- **WHEN** a member submits a photo key from another user's folder
- **THEN** the answer is 400 with a field error on the photo and no record is created

### Requirement: Check-in is for members in good standing

A user who is not an active Member of the Workspace, or whose Membership is suspended, MUST get 403 and no record.

#### Scenario: Removed member

- **WHEN** a removed member calls check-in with an old token
- **THEN** the answer is 403 or 404 and nothing is written
