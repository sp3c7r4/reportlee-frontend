# Public pages

## Why

E2E review E-03. The landing footer linked to 17 pages that return 404 (including Privacy and Terms) and 7 buttons did nothing. Sign-up had no consent line and nowhere to point it.

## What changes

- Every landing button is a real link: demo and sales buttons open an email to `hello@reportlee.app`; "Create a workspace" and "Get Started" go to `/signup`.
- "Watch Demo" (no video exists) becomes "Create a workspace"; "See All FAQs" is removed (every question is already shown).
- The footer links only to pages that exist; the static "System Operational" badge is removed.
- New `/privacy` and `/terms` pages. They are stand-ins that say the full text is being finalised and name where to ask, because no legal text was supplied.
- Sign-up shows "By creating an account you agree to the Terms of Service and the Privacy Policy", with both links.

## Capabilities

- New: `public-site`

## Impact

- FE only: the landing sections, `site-footer.tsx`, `signup-form.tsx`, `src/components/legal/legal-page.tsx`, `src/app/privacy`, `src/app/terms`.
- Needs the owner: the real Privacy Policy and Terms of Service text. Nothing here is legal advice and nothing here is a policy.
- Self-review (public, read-only).
