# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Written from the code, not from a template | A policy that claims things the product does not do is worse than none. Each statement was checked against the data model, the sign-in rules, the plan rules and the settings copy |
| D2 | No governing law or jurisdiction is named | None was supplied. The clause says the operator's place of incorporation and defers to rights that cannot be waived |
| D3 | Content lives in data files, the layout in one component | Counsel will edit text, not JSX; the test keeps anchors unique and the dash rule honoured |
| D4 | No "draft" banner on the public page | The owner asked for the pages; the draft status is recorded here and in the hand-off |

## Backend

No backend change.

## Data

No backend change, no migration.

## Frontend

- Screens: `/privacy`, `/terms`. States: static. Calls: none.
- Files: `legal-document.tsx`, `privacy-content.ts`, `terms-content.ts`.

## Rejected

- Importing a generic SaaS template: it would assert practices (cookie banners, analytics, card processing) this product does not have.
- Hiding the documents until counsel signs off: the sign-up line already links to them.

## Order of work

Content, layout, pages, content test, browser check.

## Acceptance checks

- AC1 Both pages render with unique anchors and a contents list.
- AC2 Neither document uses an em or en dash.
- AC3 Plan facts match the product.
