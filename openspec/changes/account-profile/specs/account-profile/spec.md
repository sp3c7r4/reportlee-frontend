# Account profile capability

## Purpose

Lets a signed-in person manage their own details, photo, password, devices and account, and nobody else's.

## ADDED Requirements

### Requirement: A person edits their own details

A person MUST be able to change only their own name, title, phone and bio, with the caller taken from the token.

#### Scenario: Saving

- **WHEN** a person saves a first name, last name, title (up to 120 characters), phone and bio
- **THEN** the answer is 200 with the stored profile, and the sidebar and greeting show the new name without a reload

#### Scenario: Bad values

- **WHEN** the first name is empty, the title is over 120 characters, or the bio is over 1000 characters
- **THEN** the answer is 400 and the screen shows the message next to the field

#### Scenario: Someone else's profile

- **WHEN** the request carries another person's id in the body or the path
- **THEN** the id is ignored or refused, and only the caller's own row can change

#### Scenario: The email address

- **WHEN** the person looks for a way to change their email
- **THEN** the screen shows it read-only with the note that it cannot be changed here

### Requirement: The photo goes straight to storage

The photo MUST travel from the browser to storage with a signed URL, and the server MUST confirm the object before it is used.

#### Scenario: Uploading

- **WHEN** a person picks a JPEG, PNG or WebP of up to 2 MB
- **THEN** the browser uploads it to storage with a signed URL, the screen then saves its key, the server confirms the
  object, and the new photo shows

#### Scenario: A file that is not allowed

- **WHEN** the file is over 2 MB, or is not JPEG, PNG or WebP
- **THEN** the screen refuses it before any upload and says why, and the server also refuses it with 400

#### Scenario: Someone else's key

- **WHEN** the save names a key under another person's path
- **THEN** the answer is 400 and the photo does not change

#### Scenario: Replacing

- **WHEN** the person saves a new photo
- **THEN** the old object is deleted from storage

#### Scenario: Removing

- **WHEN** the person removes their photo
- **THEN** the profile shows initials and the object is deleted

### Requirement: Changing the password signs the other devices out

The server MUST check the current password, MUST throttle wrong tries, and MUST end every other session when the password changes.

#### Scenario: Success

- **WHEN** the person gives the right current password and a new one of 8 or more characters
- **THEN** the answer is 200, every other session is ended, and this device stays signed in

#### Scenario: Wrong current password

- **WHEN** the current password is wrong
- **THEN** the answer is 400 on `currentPassword`, nothing changes, and repeated tries are throttled like the sign in

#### Scenario: Weak or same password

- **WHEN** the new password is shorter than 8 characters or equals the current one
- **THEN** the answer is 400 on `newPassword`

### Requirement: A person sees and ends their own sessions

A person MUST be able to list and end only their own sessions.

#### Scenario: Listing

- **WHEN** the person opens Devices
- **THEN** each session shows a device label, an approximate place, the last used time and a mark on this device

#### Scenario: Ending one

- **WHEN** the person ends a session that is theirs
- **THEN** that device can no longer refresh, and the row disappears

#### Scenario: Someone else's session

- **WHEN** the id belongs to another person
- **THEN** the answer is 404

### Requirement: Deleting an account is deliberate and cannot strand a Workspace

The server MUST require the current password to delete an account and MUST refuse when the person is the last Admin of a Workspace that has other Members.

#### Scenario: Confirmation

- **WHEN** the person asks to delete their account
- **THEN** the screen asks for the current password and for the word DELETE, and sends nothing until both are right

#### Scenario: The last Admin

- **WHEN** the person is the only Admin of a Workspace that has other active Members
- **THEN** the answer is 409 with a message that names the Workspace and says to make another Member an Admin first

#### Scenario: A sole Member

- **WHEN** the person is the only Member of a Workspace
- **THEN** the account is deleted, the Workspace is closed with it, and all sessions end

#### Scenario: Deleted

- **WHEN** deletion succeeds
- **THEN** the person is sent to the sign in page, cannot sign in again, and their Reports stay for the Workspace with the author shown as "Former member"

### Requirement: The menu is honest

The account menu MUST open a real page for every item it shows.

#### Scenario: Items

- **WHEN** a person opens the account menu
- **THEN** Profile and Notification preferences both open their pages, and neither says "Soon"
