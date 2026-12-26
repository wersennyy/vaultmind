import assert from "node:assert/strict";
import { test } from "node:test";
import { createIndexPlan, formatSourceSize, isIndexablePath } from "../src/index-plan.ts";

test("preview counts only eligible metadata and never requests note contents", () => {
  const files = [
    { path: "Notes/A.md", stat: { size: 1024, mtime: 1 } },
    { path: "Private/B.md", stat: { size: 90000 } },
    { path: "Private/Nested/C.md", stat: { size: 90000 } },
    { path: "Private-other/D.md", stat: { size: 100 } },
    { path: ".obsidian/secret.md", stat: { size: 90000 } },
    { path: "../outside.md", stat: { size: 90000 } },
    { path: "config/hidden.md", stat: { size: 90000 } },
  ];
  const plan = createIndexPlan(files, "config", ["Private"]);
  assert.equal(plan.notes, 2);
  assert.equal(plan.excluded, 2);
  assert.equal(plan.skipped, 3);
  assert.equal(plan.bytes, 1124);
  assert.equal(plan.notes, files.filter((f) => isIndexablePath(f.path, "config", ["Private"])).length);
  assert.equal(plan.large, false);
});

test("unknown and invalid sizes do not pretend to be a complete size estimate", () => {
  const plan = createIndexPlan([{}, { size: -1 }, { size: NaN }, { size: Infinity }, { size: .5 }, { size: 0 }]
    .map((stat, i) => ({ path: `${i}.md`, stat })), ".obsidian", []);
  assert.equal(plan.notes, 6);
  assert.equal(plan.unknownSizes, 5);
  assert.equal(plan.bytes, 0);
});

test("preview signatures detect replaced files, changed metadata and exclusions", () => {
  const a = [{ path: "A.md", stat: { size: 5, mtime: 1 } }];
  const before = createIndexPlan(a, ".obsidian", []).signature;
  assert.notEqual(createIndexPlan([{ ...a[0], path: "B.md" }], ".obsidian", []).signature, before);
  assert.notEqual(createIndexPlan([{ ...a[0], stat: { size: 5, mtime: 2 } }], ".obsidian", []).signature, before);
  assert.notEqual(createIndexPlan(a, ".obsidian", ["Private"]).signature, before);
});

test("large-scope warnings have explicit thresholds and zero-note plans stay usable", () => {
  assert.equal(createIndexPlan([{ path: "A.md", stat: { size: 20 * 1024 * 1024 } }], ".obsidian", []).large, true);
  assert.equal(createIndexPlan(Array.from({ length: 1000 }, (_, i) => ({ path: `${i}.md` })), ".obsidian", []).large, true);
  assert.equal(createIndexPlan([], ".obsidian", []).notes, 0);
  assert.equal(formatSourceSize(1024), "1.0 KiB");
});
