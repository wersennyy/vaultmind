import assert from "node:assert/strict";
import { test } from "node:test";
import { distinctNotes, resultPreview } from "../src/presentation.ts";
import type { SearchResult } from "../src/ranking.ts";

test("previews omit generated metadata and simplify links without rendering HTML", () => {
  const text = "[Note > Topic]\nUse [[Other|alias]] and [a link](https://example.com).\n```bash\n# example\n```";
  assert.equal(resultPreview(text), "Use alias and a link. example");
  // The formatter returns plain text. The UI inserts it with createEl({text}), never innerHTML.
  assert.equal(resultPreview("[Note > Topic]\n<script>alert(1)</script>"), "<script>alert(1)</script>");
});

test("long previews are bounded and show an ellipsis", () => {
  const text = resultPreview("[Note > Topic]\n" + "word ".repeat(150), 80);
  assert.ok(text.length <= 81);
  assert.ok(text.endsWith("…"));
  assert.ok(!text.startsWith("[Note"));
});

test("results keep the highest-ranked passage per note with a stable limit", () => {
  const result = (path: string, score: number): SearchResult => ({
    id: `${path}-${score}`, path, score, title: "Note", section: "Topic", text: "Text",
  });
  const selected = distinctNotes([result("a.md", 1), result("a.md", .9), result("b.md", .8), result("c.md", .7)], 2);
  assert.deepEqual(selected.map(item => item.path), ["a.md", "b.md"]);
  assert.equal(selected[0].score, 1);
  assert.throws(() => distinctNotes([], 0), RangeError);
});
