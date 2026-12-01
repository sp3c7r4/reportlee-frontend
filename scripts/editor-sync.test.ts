import assert from "node:assert/strict";
import { test } from "node:test";
import { createEditorSync } from "../src/lib/editor-sync.ts";

/* @info - The editor is controlled by its parent: what the person types goes up, comes back down
   as `value`, and must not be pushed into the editor again (that re-parse trims a trailing space). */

test("what the person just typed coming back as the value is not pushed into the editor", () => {
  const sync = createEditorSync("");
  sync.typed("<p>Hello </p>");
  assert.equal(sync.shouldReplace("<p>Hello </p>"), false);
});

test("every keystroke is covered, not only the first", () => {
  const sync = createEditorSync("");
  for (const html of [
    "<p>H</p>",
    "<p>He</p>",
    "<p>Hello </p>",
    "<p>Hello w</p>",
  ]) {
    sync.typed(html);
    assert.equal(sync.shouldReplace(html), false, html);
  }
});

test("a value that changed outside the editor, such as a loaded draft, does replace the content", () => {
  const sync = createEditorSync("");
  sync.typed("<p>Hello </p>");
  assert.equal(sync.shouldReplace("<p>A draft from the server</p>"), true);
});

test("the same external value is not applied twice", () => {
  const sync = createEditorSync("");
  assert.equal(sync.shouldReplace("<p>Loaded</p>"), true);
  assert.equal(sync.shouldReplace("<p>Loaded</p>"), false);
});

test("the starting value is already in the editor", () => {
  const sync = createEditorSync("<p>Start</p>");
  assert.equal(sync.shouldReplace("<p>Start</p>"), false);
});
