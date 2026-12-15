import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
// @ts-expect-error plain JavaScript, no types
import { setup } from "../tools/setup.mjs";

test("setup fills an empty folder and never replaces your own files", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "studio-"));
  try {
    fs.mkdirSync(path.join(dir, "ideas"));
    fs.writeFileSync(path.join(dir, "ideas/schedule.md"), "mine");
    assert.ok(!setup(dir).includes("ideas/schedule.md"));
    assert.equal(fs.readFileSync(path.join(dir, "ideas/schedule.md"), "utf8"), "mine");
    assert.ok(fs.existsSync(path.join(dir, "ideas/backlog.md")));
    assert.deepEqual(setup(dir), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
