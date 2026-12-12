# Auth screens capability

## Purpose

The sign in, verification and invitation screens never keep another person's details and always say what went wrong.

## ADDED Requirements

### Requirement: Sign out leaves nothing behind

Signing out MUST remove the person's details from every screen, form and cache on the device.

#### Scenario: The login form after sign out

- **WHEN** a person signs out and the sign in page opens
- **THEN** the email and password fields are empty, and pressing the browser Back button does not bring the old values back

#### Scenario: The next person

- **WHEN** a second person signs in on the same browser
- **THEN** they see their own Overview, and no draft, filter or form text of the first person

#### Scenario: Sign out with no network

- **WHEN** the sign out request fails
- **THEN** the device is still signed out locally and the form is still empty

### Requirement: A wrong or expired code says so

The verification screen MUST show a text message for every failure, announced to assistive technology, and MUST NOT rely on colour alone.

#### Scenario: A wrong code

- **WHEN** a person enters a 6-digit code that the server rejects as wrong
- **THEN** a message beside the boxes reads "That code did not match. Check the email and try again.", it is announced by a
  screen reader, the boxes are cleared and the first box has focus

#### Scenario: An expired code

- **WHEN** the server says the code expired
- **THEN** the message reads "That code has expired. Send a new one." and the Resend button is available

#### Scenario: Too many tries

- **WHEN** the server answers 429
- **THEN** the message reads "Too many tries. Wait a few minutes and try again." and the Verify button is disabled for that time

#### Scenario: A network failure

- **WHEN** the request does not reach the server
- **THEN** the message reads "We could not reach the server. Check your connection and try again." and the code is kept

#### Scenario: Colour is not the only signal

- **WHEN** an error shows
- **THEN** the boxes are marked `aria-invalid` and tied to the message with `aria-describedby`, and the message is shown as text

### Requirement: A failed invitation offers a way forward

The invitation screen MUST offer a next step for every failure, including switching account.

#### Scenario: The invitation is for another address

- **WHEN** a signed-in person opens an invitation sent to a different email
- **THEN** the screen says which masked address it was sent to and offers "Sign out and use another account" and "Go to the dashboard"

#### Scenario: Switching account

- **WHEN** the person chooses "Sign out and use another account"
- **THEN** they are signed out, and after they sign in with the invited address they return to the same invitation

#### Scenario: An expired or used invitation

- **WHEN** the invitation is expired or already accepted
- **THEN** the screen says so, and tells them to ask the Admin for a new one, with "Go to the dashboard"

#### Scenario: The token is not kept

- **WHEN** the screen has read the token
- **THEN** the address bar shows `/invite` without the token, as today
