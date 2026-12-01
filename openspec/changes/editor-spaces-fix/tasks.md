# Tasks

- [x] 1.1 FE `scripts/editor-sync.test.ts`, 5 tests, red first (module missing)
- [x] 1.2 FE `createEditorSync` and the component (AC1, AC2)
- [x] 1.3 FE Browser pass on the edit form
- [ ] 2.1 Self-review

## Validation

- `node --test scripts/editor-sync.test.ts`: 5 of 5 pass.
- `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean.
- Browser (Sam, Edit and resubmit): typed "now spaces work in every editor here" into Challenges and it stayed as typed; appended " Added the figures as asked." to Accomplishments with its spaces. Before the fix both lost every space.
- Not exercised: Next plans, paste, undo.
