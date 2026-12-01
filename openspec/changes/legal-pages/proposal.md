# Legal pages

## Why

`public-pages` shipped /privacy and /terms as stand-ins because no legal text existed. The owner asked for the documents to be written.

## What changes

- A Privacy Policy (13 sections) and Terms of Service (14 sections), written from what the product actually does: the data it holds, who sees it by role, the optional AI and location features, the plan and trial rules, the retention it really has, and the sign-in protections.
- A shared `LegalDocument` layout: a 70 character reading column, numbered headings with stable anchors, and a contents list that stays beside the text on wide screens.
- The stand-in `LegalPage` component is removed.

## Capabilities

- Modified: `public-site`

## Impact

- FE only: `src/components/legal/*`, `src/app/privacy`, `src/app/terms`, `scripts/legal.test.ts`.
- **These are drafts written by an assistant. They have not been reviewed by a lawyer and are not legal advice.** The governing law clause names no country because none was supplied. Have counsel read both before launch.
- Self-review.
