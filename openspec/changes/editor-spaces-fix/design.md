# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The rule lives in a pure function with a test | The bug was a comparison in an effect. Node has no DOM here, so the logic is pulled out where `node --test` can hold it, and the component only calls it |
| D2 | The editor records its own output before calling `onChange` | The parent hands the value straight back; recording first means that echo is recognised |

## Backend

No backend change.

## Data

No backend change, no migration.

## Frontend

- Screens: every rich-text section (submit, edit).
- Calls: none. Types: `EditorSync`.

## Rejected

- Comparing against `editor.getHTML()` in the effect: it still re-parses on a mismatch and hides the cause.
- Replacing Tiptap: the library was never the problem.

## Order of work

Failing test for the sync rule, the helper, the component, browser check.

## Acceptance checks

- AC1 Typing "Hello world" keeps the space in both the submit and the edit form.
- AC2 A value changed outside the editor replaces its content once.
