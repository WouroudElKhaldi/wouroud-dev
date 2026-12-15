import assert from "node:assert/strict";
import { test } from "node:test";
// @ts-expect-error plain JavaScript, no types
import { addIdea, caption, csvRow, linkedinPosts, parseCsv, replacePost, tableRows } from "../app/files.mjs";

const MD = "# Posts\n\n## 1 · Mon\n**Picture:** you\n\nHello\n\nWorld [YOU: x]\n\n## 2 · Wed\n**Picture:** a PDF\n\nSecond\n";

test("saving one LinkedIn post leaves the others untouched", () => {
  const next = replacePost(MD, "1 · Mon", "New $& text");
  const [a, b] = linkedinPosts(next);
  assert.equal(a.text, "New $& text");
  assert.equal(a.picture, "you");
  assert.equal(b.text, "Second");
  assert.equal(replacePost(next, "1 · Mon", "Hello\n\nWorld [YOU: x]"), MD);
});

test("blanks and characters are counted", () => {
  const [a] = linkedinPosts(MD);
  assert.deepEqual([a.blanks, a.characters], [1, 21]);
});

test("the caption stops at the next label", () => {
  assert.equal(caption("# T\n\n**Caption (both):**\nLine 1\n\n#tag\n\n**Cover:** x"), "Line 1\n\n#tag");
  assert.equal(caption("**Caption:** one line"), "one line");
  assert.equal(caption("nothing"), "");
});

test("ideas go under their kind, unknown kinds are refused", () => {
  assert.equal(addIdea("# B\n\n## A\n- 1\n\n## C\n- 2\n", "A", "new"), "# B\n\n## A\n- 1\n- new\n\n## C\n- 2\n");
  assert.equal(addIdea("# B\n", "A", "new"), null);
});

test("numbers survive commas and quotes", () => {
  const head = ["date", "piece", "likes"];
  const line = csvRow(head, { date: "2026-12-21", piece: 'a, "b"', likes: "" });
  assert.deepEqual(parseCsv(`date,piece,likes\n${line}`).rows, [["2026-12-21", 'a, "b"', ""]]);
});

test("table rows skip the header", () => {
  assert.deepEqual(tableRows("x\n| A | B |\n|---|---|\n| 1 | 2 |\n"), [["1", "2"]]);
});
