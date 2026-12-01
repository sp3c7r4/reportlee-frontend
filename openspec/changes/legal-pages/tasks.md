# Tasks

- [x] 1.1 FE `LegalDocument` layout
- [x] 1.2 FE privacy and terms content
- [x] 1.3 FE pages and `scripts/legal.test.ts` (4 tests)
- [x] 1.4 FE Browser check, desktop
- [ ] 2.1 Owner: legal review of both documents
- [ ] 3.1 Self-review

## Validation

- `node --test scripts/legal.test.ts`: 4 of 4 pass (anchors unique, no em or en dash, plan facts present, operator and contact named). They were written with the content, not red first.
- `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- Browser, desktop: /privacy renders 13 sections and 13 contents links; the layout reads as one column with the contents list beside it.
- Not exercised: phone width (the contents list is hidden below the large breakpoint by design), /terms visually.
