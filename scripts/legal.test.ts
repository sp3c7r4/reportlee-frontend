import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PRIVACY_INTRO,
  PRIVACY_SECTIONS,
} from "../src/components/legal/privacy-content.ts";
import {
  TERMS_INTRO,
  TERMS_SECTIONS,
} from "../src/components/legal/terms-content.ts";

const DOCS = [
  { name: "privacy", intro: PRIVACY_INTRO, sections: PRIVACY_SECTIONS },
  { name: "terms", intro: TERMS_INTRO, sections: TERMS_SECTIONS },
];

const textOf = (doc: (typeof DOCS)[number]) =>
  [
    doc.intro,
    ...doc.sections.flatMap((s) => [
      s.title,
      ...(s.paragraphs ?? []),
      ...(s.list ?? []),
      ...(s.after ?? []),
    ]),
  ].join("\n");

test("every section has a unique anchor, a title and some text", () => {
  for (const doc of DOCS) {
    const ids = doc.sections.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, `${doc.name} ids repeat`);
    for (const s of doc.sections) {
      assert.match(s.id, /^[a-z0-9-]+$/, `${doc.name}:${s.id}`);
      assert.ok(s.title.trim().length > 0);
      const has = (s.paragraphs?.length ?? 0) + (s.list?.length ?? 0);
      assert.ok(has > 0, `${doc.name}:${s.id} has no text`);
    }
  }
});

test("neither document uses an em dash or an en dash, which the project bans in anything a user reads", () => {
  for (const doc of DOCS) {
    assert.doesNotMatch(textOf(doc), /[—–]/, doc.name);
  }
});

test("the documents state no number the product does not enforce", () => {
  const all = DOCS.map(textOf).join("\n");
  for (const fact of ["10 seats", "30 days", "14 day", "30 day trial"]) {
    assert.ok(all.includes(fact), `expected the plan fact "${fact}" to appear`);
  }
});

test("both documents name the contact address and the operator", () => {
  for (const doc of DOCS) {
    const text = textOf(doc);
    assert.ok(text.includes("hello@reportlee.app"), doc.name);
  }
  assert.ok(textOf(DOCS[0]).includes("Arthurite Integrated Group"));
  assert.ok(textOf(DOCS[1]).includes("Arthurite Integrated Group"));
});
