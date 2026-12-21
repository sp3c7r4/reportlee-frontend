# field-media

## Purpose

Photos and videos on a report, and what the system reads from a photo without ever treating it as proof.

## ADDED Requirements

### Requirement: Video can be attached

A report MUST accept attachments of type MP4, WebM and QuickTime up to 100 MB each, uploaded straight to the bucket through a
signed URL. The report's existing attachment count and total size limits MUST still apply. The server MUST refuse any other type.

#### Scenario: A short clip

- **WHEN** a member attaches a 40 MB MP4 to a draft report
- **THEN** it uploads, is listed with a video tile and a size, and downloads through a signed link

#### Scenario: A wrong type

- **WHEN** a member presigns an upload of type `application/x-msdownload`
- **THEN** the answer is 400 and no URL is issued

### Requirement: The photo's own time and place are read on the server

For each image attached to a submitted report the server MUST read the capture time and GPS from the file's metadata in a
background job, store them on the attachment as `capturedAt` and `gps`, and never trust a value the client sends. A file with no
metadata MUST be listed without them.

#### Scenario: Metadata present

- **WHEN** a photo with a capture time and GPS is submitted
- **THEN** after the job runs the attachment shows the time and place with the label "From the photo"

#### Scenario: Metadata stripped

- **WHEN** a photo has no metadata
- **THEN** it is listed with no time or place and no error

### Requirement: Disagreement is flagged, not decided

When a photo's capture time is more than 24 hours before the report's submission, or its GPS is more than 500 metres from the
report's captured location, the attachment MUST carry a flag the reviewer can see. A flag MUST NOT block submission or approval.

#### Scenario: Old photo

- **WHEN** a photo taken three days ago is attached to today's report
- **THEN** the reviewer sees "Photo is older than the report" beside it and the report is not blocked

### Requirement: Daily reports work

A Workspace set to the `daily` cadence MUST get one reporting period per day in its time zone, and the submit window, late rule
and review flow MUST work as for other cadences.

#### Scenario: Two days

- **WHEN** a Workspace on `daily` has submitted for Monday and Tuesday
- **THEN** the two reports are in two periods and neither is late
