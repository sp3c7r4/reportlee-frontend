# signed-in-frame

## Purpose

The frame around every dashboard screen: who is signed in, which Workspace they are looking at,
and what the frame shows while it does not know yet.

The person, the role, the Workspace and the Space come from the API on every load. None of it is
access control: the server decides what a person may read or write on each request, and the frame
only decides what to draw.

## ADDED Requirements

### Requirement: The person is the one the API authenticated

The frame MUST take its person, its memberships and its Workspaces from `GET /auth/me` and
`GET /me/memberships`. It MUST NOT render a name, an email, a role or a Workspace from a sample
record.

A field the API does not return MUST be blank rather than invented.

#### Scenario: A real sign-in

- **WHEN** a person signs in and lands on a dashboard route
- **THEN** the frame shows their own name, their own Workspaces, and the role from their
  Membership, and no sample record appears anywhere in it

#### Scenario: A person with no Space

- **WHEN** an Admin belongs to a Workspace but to no Space
- **THEN** the frame renders with no Space name, and no placeholder is invented for it

### Requirement: Five states, and the frame knows which one it is in

On load the frame MUST be in exactly one of: `loading`, `ready`, `no-membership`, `signed-out`,
`failed`.

`loading` MUST show a reserved placeholder, not an empty page and not a half-drawn layout.
`no-membership` MUST send the person to `/onboarding`, and MUST only be reached when the
membership list is empty. `signed-out` MUST send them to `/login`. `failed` MUST say what went
wrong and offer a retry, because a failure with the tokens still in place is not a sign-out.
`ready` MUST render the frame with the person in it.

The decision MUST be a pure function of the two calls' results, so it can be tested without a
browser.

#### Scenario: While the two calls are in flight

- **WHEN** the dashboard is opened and the session is not known yet
- **THEN** the frame shows its reserved placeholder, and no screen content is drawn as if the
  person were known

#### Scenario: Verified, but in no Workspace

- **WHEN** a verified person's membership list is empty
- **THEN** the frame sends them to `/onboarding` rather than drawing a dashboard with no
  Workspace

#### Scenario: A membership with no Workspace in the payload

- **WHEN** the membership list is not empty but no membership resolves to a Workspace
- **THEN** the frame reports a failure and offers a retry, and does not send the person to
  setup as if they had just joined

#### Scenario: The API cannot be reached

- **WHEN** either call fails while the token pair is still stored
- **THEN** the frame shows the message and a Try again control, and the person stays signed in

#### Scenario: The session is gone

- **WHEN** a call fails and no token pair is left, or the pair is cleared in another tab
- **THEN** the frame sends the person to `/login` and shows no error page

### Requirement: The active Workspace is the last one used

With more than one membership the active Workspace MUST be the one named by `lastWorkspaceId`
when it is still one of theirs, and otherwise the first membership.

Switching MUST change the frame immediately and MUST record the choice with
`PUT /me/last-workspace`. Choosing the Workspace that is already active MUST NOT send a request.
A failed or unknown Workspace id MUST fall back to the first membership rather than leaving the
frame with no Workspace.

#### Scenario: Two Workspaces, one remembered

- **WHEN** the person belongs to two Workspaces and `lastWorkspaceId` names the second
- **THEN** the frame opens in the second

#### Scenario: A remembered Workspace they have left

- **WHEN** `lastWorkspaceId` names a Workspace that is no longer in the membership list
- **THEN** the frame opens in the first membership

#### Scenario: Switching

- **WHEN** the person picks another Workspace in the switcher
- **THEN** the frame redraws for it at once, and one `PUT /me/last-workspace` follows

### Requirement: The role is never read from storage

The role shown in the frame MUST come from the active Membership's `role`. It MUST NOT be read
from a query parameter, a cookie, `localStorage`, or any value a screen can write.

#### Scenario: Nothing stored chooses a role

- **WHEN** a request arrives with a `role` parameter or a cookie of that name
- **THEN** the frame ignores it and renders the role from the membership

### Requirement: Signing out is reachable at every width

The account menu MUST be reachable at every width the frame supports, and choosing Sign out MUST
end the session through `POST /auth/logout` and return to `/login`.

#### Scenario: On a phone

- **WHEN** the frame is too narrow for the rail and the drawer is the only navigation
- **THEN** the drawer carries the account menu and Sign out
