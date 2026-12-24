import assert from "node:assert/strict";
import { test } from "node:test";
import { chunkMarkdown } from "../src/chunker.ts";

test("keeps nested heading context in indexed chunks", () => {
  const chunks = chunkMarkdown(
    "План.md",
    "# Учёба\n\nПервый раздел.\n\n## Информатика\n\nАлгоритмы.",
  );

  assert.deepEqual(chunks.map((chunk) => chunk.section), [
    "Учёба",
    "Учёба > Информатика",
  ]);
  assert.match(chunks[1].text, /План > Учёба > Информатика/);
});

test("splits long paragraphs and returns no chunks for empty notes", () => {
  const chunks = chunkMarkdown("long.md", "слово ".repeat(180), 80);

  assert.ok(chunks.length > 1);
  assert.equal(chunkMarkdown("empty.md", "").length, 0);
});
