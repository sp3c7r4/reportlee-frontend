# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Stand-in pages, not drafted policies | Legal text is not something to invent. The pages say what is true, and one component holds the place for the real text |
| D2 | Demo and sales open an email, not a form | No form backend or CRM exists; an email address is real and costs nothing to keep honest |
| D3 | Footer links to missing pages are removed, not built | Docs, blog, careers, status, security, DPA and cookie pages are content someone has to write; a link to nothing is the bug |
| D4 | "Watch Demo" is replaced by "Create a workspace" | There is no demo video |

## Backend

No backend change.

## Data

No backend change, no migration.

## Frontend

- Screens: landing, `/privacy`, `/terms`, sign-up. States: static.
- Calls: none. The Base UI button renders a `Link` through `render` with `nativeButton={false}`, so the styling stays.

## Rejected

- Building 15 placeholder pages: each would be a dead end with a nicer wrapper.
- Writing a privacy policy and terms: not mine to author.

## Order of work

Pages and component, landing sections, footer, sign-up line, browser check.

## Acceptance checks

- AC1 All internal landing links return 200.
- AC2 No landing button is left without a destination.
- AC3 Sign-up shows the consent line with both links.
- AC4 /privacy and /terms say the text is being finalised.
