# Editor spaces fix

## Why

E2E review E-01. The report editor drops every space: typing "Hello world" saved "Helloworld". The editor is controlled by its parent, and the value that came back after each keystroke was pushed into the editor again, which re-parsed the HTML and trimmed the trailing space.

## What changes

- New `src/lib/editor-sync.ts`: `createEditorSync` records what the editor itself produced and answers whether a value came from outside.
- `rich-text-section.tsx` uses it, so only a value that changed outside the editor replaces its content.

## Capabilities

- Modified: `reports`

## Impact

- FE only: `src/lib/editor-sync.ts`, `src/components/reports/rich-text-section.tsx`, `scripts/editor-sync.test.ts`.
- Reports already saved without spaces are not repaired: the text was never stored.
