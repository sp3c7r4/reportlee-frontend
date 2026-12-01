# polish capability

## ADDED Requirements

### Requirement: A screen does not show a conclusion before it has the data

Home MUST NOT show a call to action or a list of people derived from data that has not arrived.

#### Scenario: Loading Home

- **WHEN** Home is loading its reports
- **THEN** it shows a loading state and neither "Submit your Report" nor a not-submitted list

### Requirement: A typed password does not outlive its page

The sign-up page MUST NOT keep the typed password after the person leaves it.

#### Scenario: Leaving sign-up

- **WHEN** a person types a password and navigates to another page
- **THEN** no password input in the document holds a value

### Requirement: A screen a role cannot use says so

A screen the server refuses for a role MUST say who it belongs to instead of showing empty totals and a retry.

#### Scenario: Staff on Members

- **WHEN** a Staff member opens Members
- **THEN** they are told it belongs to Admins and Heads, and no roster request is made

### Requirement: An unknown address has a page of its own

A path that does not exist MUST show a page with the product name and a link home.

#### Scenario: 404

- **WHEN** a visitor opens a path that does not exist
- **THEN** the page says so and links to the home page and the dashboard
