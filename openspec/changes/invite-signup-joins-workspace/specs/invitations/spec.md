## ADDED Requirements

### Requirement: A saved invitation outranks onboarding

When an invitation link is saved on this browser, a completed sign-up or sign-in MUST send the person to that invitation
before any other destination.

#### Scenario: New account from an invitation link

- **WHEN** a signed-out person opens `/invite/<token>`, creates an account and verifies the code
- **THEN** they are sent to `/invite/<token>` and the onboarding flow is not shown
- **AND** accepting joins them to the invited Workspace as the invited role and opens its dashboard

#### Scenario: OTP sign-in

- **WHEN** a person with a saved invitation completes an OTP sign-in
- **THEN** they are sent to the saved invitation, as a password sign-in already does

#### Scenario: The invitation is used up

- **WHEN** the saved invitation is accepted, fails, or is older than seven days
- **THEN** it is removed, and the next sign-in goes to the dashboard

### Requirement: A person with a Membership never creates a Workspace by accident

The onboarding flow MUST NOT offer to create a Workspace to a person who already holds a Membership.

#### Scenario: Onboarding opened with a Membership

- **WHEN** a person who holds any Membership opens `/onboarding`
- **THEN** they are sent to the dashboard, unless they are the Admin of a Workspace whose setup is unfinished

### Requirement: The invitee sees the Workspace and the Admin sees them join

Accepting an invitation MUST make the Workspace appear for the invitee and the invitee appear in the roster.

#### Scenario: After accepting

- **WHEN** an invitee accepts
- **THEN** the Workspace is in their Workspace list, selected
- **AND** the Admin's Members screen shows them in the roster and no longer shows a pending invitation for them

### Requirement: Sign-up says it is from an invitation

The sign-up screen MUST tell a person with a saved invitation to use the address the invitation was sent to.

#### Scenario: Invitation saved

- **WHEN** an invitation is saved and the person opens the sign-up screen
- **THEN** the screen says they are signing up from an invitation and should use the invited email address
