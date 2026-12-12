# Direct uploads capability

## Purpose

Lets a signed-in person put a file in storage and get it back later without the file passing through the API, with the
server deciding who may upload, who may read and what is accepted.

## ADDED Requirements

### Requirement: The API signs one upload and never receives the bytes

The server MUST answer an upload request with a short-lived URL for a single file. The browser MUST send the file to that
URL, and the API MUST NOT receive the file.

#### Scenario: A valid request

- **WHEN** a person who may add files to a Report asks to upload `notes.pdf` of 2 MB, type `application/pdf`
- **THEN** the server answers 201 with the URL, the headers the browser must send, the storage key, the expiry (15
  minutes) and the size limit

#### Scenario: The file is too large

- **WHEN** the declared size is over 10 MB
- **THEN** the answer is 400 with a message that names the limit, and no URL is issued

#### Scenario: A type that is not allowed

- **WHEN** the declared type is `image/svg+xml` or `text/html`, or the file name has an extension that does not match the type
- **THEN** the answer is 400 and no URL is issued

#### Scenario: Too many requests

- **WHEN** one person asks for more than 30 upload URLs in an hour
- **THEN** the answer is 429 and says when to try again

#### Scenario: A stranger

- **WHEN** a person who is not a Member of the Workspace that owns the period asks
- **THEN** the answer is 404, so the response does not reveal that the period exists

### Requirement: A file counts only after the server has checked it

A Report MUST accept an attachment only when the server has confirmed that the object exists, has the declared size and
type, sits under the caller's own upload path for that Workspace, and is within the limits.

#### Scenario: A real upload is saved

- **WHEN** the browser finished the upload and saves the Report with the key, name, size and type
- **THEN** the server confirms the object, stores the attachment with an id, and marks the object as attached

#### Scenario: A key that was never uploaded

- **WHEN** the Report is saved with a key that has no object
- **THEN** the answer is 400 with an error on the `attachments` field and nothing is saved

#### Scenario: Someone else's key

- **WHEN** the Report is saved with a key under another person's path
- **THEN** the answer is 400 on `attachments` and the response does not say whether the object exists

#### Scenario: The size or type differs from the declaration

- **WHEN** the stored object is larger than declared or has another type
- **THEN** the answer is 400 on `attachments`, and the server deletes the object

#### Scenario: More than 10 files

- **WHEN** the Report would hold 11 attachments
- **THEN** the answer is 400 on `attachments`

### Requirement: Only people who can read a Report can download its files

The server MUST sign a download only after it has checked that the caller can read the Report, and the link MUST expire
within five minutes.

#### Scenario: The author, the Head of the Space, or an Admin

- **WHEN** they ask for an attachment of a Report they can read
- **THEN** the answer is 200 with a link that forces a download and expires in five minutes

#### Scenario: Another Space's Head or another Staff member

- **WHEN** they ask for the same attachment
- **THEN** the answer is 404

#### Scenario: An old attachment with no stored file

- **WHEN** the attachment was saved before uploads existed and has no key
- **THEN** the answer is 404 with a message that the file was never uploaded, and the screen shows the name without a link

### Requirement: The generic file routes serve no one else's object

`GET /upload/files/:key/download` and `DELETE /upload/files/:key` MUST act only on an object the caller uploaded.

#### Scenario: Another person's key

- **WHEN** a signed-in person sends another person's key to either route
- **THEN** the answer is 404 and nothing is returned or deleted

### Requirement: An upload that is never attached disappears

An object that was uploaded and never attached to a saved Report MUST be deleted by storage within two days.

#### Scenario: Abandoned upload

- **WHEN** a person uploads a file and closes the page without saving
- **THEN** the object carries the tag `state=pending` and a lifecycle rule expires it after one day

### Requirement: The screen shows what happened to each file

The Report form MUST show a state for every file and MUST never show a file as saved before the server accepted it.

#### Scenario: Progress

- **WHEN** a file is uploading
- **THEN** the row shows a percentage and a Cancel control, and Submit report is disabled until every row is uploaded or removed

#### Scenario: Upload failure

- **WHEN** the browser cannot reach storage, or storage answers an error
- **THEN** the row says what failed ("Upload failed. Check your connection and try again.") and offers Retry and Remove

#### Scenario: An expired link

- **WHEN** the signed URL has expired when the upload starts
- **THEN** the screen asks the API for a new one once, without losing the file

#### Scenario: A file the browser rejects first

- **WHEN** the person picks a file over 10 MB or of an unsupported type
- **THEN** the row is not created and a message next to the control says why
